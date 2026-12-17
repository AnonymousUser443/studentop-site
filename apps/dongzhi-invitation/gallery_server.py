"""Local rehearsal and loopback API. Never forward the moderator listener."""
import argparse
import hashlib
import io
import json
import mimetypes
import re
import secrets
import sqlite3
import threading
import time
from collections import deque
from datetime import datetime, timezone, timedelta
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent
API = '/api/dongzhi/'
CST = timezone(timedelta(hours=8))
LIMIT = 3 * 1024 * 1024
IMAGE = re.compile(r'/api/dongzhi/([a-f0-9]{24})')
lock = threading.Lock()
requests = deque()
decode = threading.BoundedSemaphore(2)


def gate_mode(db):
    mode = db.execute('SELECT policy FROM gate').fetchone()[0]
    if mode != 'auto':
        return mode
    date = datetime.now(CST).date().isoformat()
    return 'live' if '2026-12-17' <= date <= '2026-12-19' else 'closed'


def accepting(db):
    return gate_mode(db) != 'closed'


def metadata(raw, size, default):
    value = unquote(raw, errors='strict').strip()
    if len(value) > size or any(not ch.isprintable() for ch in value):
        raise ValueError()
    return value or default


def sanitized(raw):
    # Decode and re-encode even when a client bypasses the browser compressor.
    with Image.open(io.BytesIO(raw), formats=['JPEG']) as im:
        if max(im.size) > 4096 or im.width * im.height > 8000000:
            raise ValueError()
        rgb = ImageOps.exif_transpose(im).convert('RGB')
        rgb.thumbnail((1600, 1600))
        clean = io.BytesIO()
        rgb.save(clean, 'JPEG', quality=88)
        return clean.getvalue()


class Handler(BaseHTTPRequestHandler):
    def setup(self):
        super().setup()
        self.connection.settimeout(15)

    def log_message(self, *args):
        pass

    def reply(self, data, status=200, mime='application/json'):
        if mime == 'application/json':
            data = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Cross-Origin-Resource-Policy', 'same-origin')
        self.send_header('X-Frame-Options', 'DENY')
        self.end_headers()
        self.wfile.write(data)

    def fail(self, status, msg='请求未完成'):
        self.reply({'message': msg}, status)

    def allowed(self):
        local = '127.0.0.1:' + str(self.server.server_port)
        if self.server.admin and self.headers.get('Host') != local:
            return False
        if self.command == 'POST':
            origins = {'http://' + local}
            if not self.server.admin:
                origins.add('https://studentop.cn:14355')
            return self.headers.get('Origin') in origins
        return True

    def do_GET(self):
        if not self.allowed():
            return self.fail(403)
        path = urlsplit(self.path).path
        admin = self.server.admin
        if admin and path == '/':
            return self.reply((ROOT / 'review.html').read_bytes(), mime='text/html; charset=utf-8')
        if not admin and self.server.preview:
            name = 'index.html' if path in ('/', '/dongzhi/') else path.removeprefix('/dongzhi/')
            if name in self.server.preview:
                mime = mimetypes.guess_type(name)[0] or 'application/octet-stream'
                return self.reply((ROOT / name).read_bytes(), mime=mime)
        with sqlite3.connect(self.server.db) as db:
            db.row_factory = sqlite3.Row
            condition = '' if admin else ' WHERE visible=1'
            if path == API:
                rows = db.execute('SELECT id,title,author,visible FROM works' + condition + ' ORDER BY visible ASC, stamp DESC')
                result = {'open': accepting(db), 'live': gate_mode(db) == 'live', 'works': [dict(r) for r in rows]}
                if admin:
                    result['mode'] = db.execute('SELECT policy FROM gate').fetchone()[0]
                return self.reply(result)
            match = IMAGE.fullmatch(path)
            if match:
                row = db.execute('SELECT jpeg FROM works WHERE id=? AND (visible=1 OR ?)', (match[1], admin)).fetchone()
                if row:
                    return self.reply(row[0], mime='image/jpeg')
        self.fail(404)

    def do_POST(self):
        if not self.allowed():
            return self.fail(403)
        with sqlite3.connect(self.server.db) as db:
            if self.server.admin:
                return self.review(db)
            if self.path != API or not accepting(db):
                return self.fail(403, '当前未开放投稿。')
            if self.headers.get('X-Consent') != 'yes' or self.headers.get_content_type() != 'image/jpeg':
                return self.fail(400, '请确认作品展示授权。')
            size = self.headers.get('Content-Length', '')
            if not size.isdigit() or len(size) > 8 or not 0 < int(size) <= LIMIT:
                return self.fail(413, '照片过大，请换一张照片。')
            with lock:
                now = time.monotonic()
                while requests and requests[0] < now - 60:
                    requests.popleft()
                if len(requests) >= 120:
                    return self.fail(429, '投稿较多，请稍后重试。')
                requests.append(now)
            try:
                title = metadata(self.headers.get('X-Title', ''), 24, '冬日手作')
                author = metadata(self.headers.get('X-Author', ''), 12, '佚名')
                with decode:
                    data = sanitized(self.rfile.read(int(size)))
            except (ValueError, OSError, SyntaxError, Image.DecompressionBombError):
                return self.fail(400, '照片或文字无法读取，请检查后重试。')
            digest = hashlib.sha256(data).hexdigest()
            db.execute('BEGIN IMMEDIATE')
            if not accepting(db):
                return self.fail(403, '投稿已关闭。')
            previous = db.execute('SELECT id,visible FROM works WHERE digest=?', (digest,)).fetchone()
            if previous:
                return self.reply({'id': previous[0], 'visible': bool(previous[1]), 'duplicate': True})
            if db.execute('SELECT count(*) FROM works').fetchone()[0] >= 300:
                return self.fail(429, '作品展已满，请联系现场工作人员。')
            # Consent to public display is required in both live and moderated modes.
            visible = int(gate_mode(db) == 'live' and self.headers.get('X-Live') == 'yes')
            ident = secrets.token_hex(12)
            db.execute('INSERT INTO works VALUES(?,?,?,?,?,?,?)',
                       (ident, title, author, visible, time.time(), digest, data))
            db.commit()
            return self.reply({'id': ident, 'visible': bool(visible)}, 201)

    def review(self, db):
        if self.headers.get('X-Review') != 'yes':
            return self.fail(403)
        match = re.fullmatch('/(approve|hide|discard)/([a-f0-9]{24})', self.path)
        gate = re.fullmatch('/gate/(auto|open|live|closed)', self.path)
        if gate:
            db.execute('UPDATE gate SET policy=?', (gate[1],))
        elif match:
            op, ident = match.groups()
            if op == 'discard':
                db.execute('DELETE FROM works WHERE id=?', (ident,))
            else:
                db.execute('UPDATE works SET visible=?,stamp=? WHERE id=?', (op == 'approve', time.time(), ident))
        else:
            return self.fail(404)
        db.commit()
        self.reply({'ok': True})


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--db', type=Path)
    parser.add_argument('--port', type=int, default=8919)
    parser.add_argument('--admin-port', type=int, default=8920)
    parser.add_argument('--preview', action='store_true')
    args = parser.parse_args()
    if args.db is None:
        args.db = Path.home() / '.dongzhi2026' / 'gallery.sqlite'
    args.db.parent.mkdir(exist_ok=True, parents=True, mode=0o700)
    with sqlite3.connect(args.db) as db:
        db.execute('CREATE TABLE IF NOT EXISTS gate(policy TEXT)')
        db.execute("INSERT INTO gate SELECT 'auto' WHERE NOT EXISTS (SELECT 1 FROM gate)")
        db.execute('CREATE TABLE IF NOT EXISTS works(id TEXT PRIMARY KEY,title TEXT,author TEXT,visible INTEGER,stamp REAL,digest TEXT UNIQUE,jpeg BLOB)')
    preview = set()
    if args.preview:
        import subprocess
        manifest = 'import {files,resources} from "./public.mjs";console.log(JSON.stringify([...files,...resources.map(x=>"assets/"+x)]))'
        preview = set(json.loads(subprocess.check_output(['node', '--input-type=module', '-e', manifest], cwd=ROOT)))
    def server(port, admin):
        http = ThreadingHTTPServer(('127.0.0.1', port), Handler)
        http.admin, http.db, http.preview = admin, args.db, preview
        return http
    public, private = server(args.port, False), server(args.admin_port, True)
    threading.Thread(target=private.serve_forever, daemon=True).start()
    print(f'API http://127.0.0.1:{args.port}{API} | Review http://127.0.0.1:{args.admin_port}/', flush=True)
    public.serve_forever()


if __name__ == '__main__':
    main()
