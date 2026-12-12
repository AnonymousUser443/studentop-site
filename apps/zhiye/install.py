"""Install a staged Zhiye release on the studentop Pi."""
from pathlib import Path
from subprocess import run
from shutil import copytree, copyfile
import os
import time
import fcntl

def call(*args):
    run(args, check=True)

def put(path, data):
    temp = path.with_suffix('.zhiye-new')
    temp.write_bytes(data)
    temp.chmod(0o644)
    temp.replace(path)

root = Path('/opt/projects/zhiye')
root.mkdir(exist_ok=True)
lock = (root / 'install.lock').open('a')
fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
node = '/opt/node24/bin/node'
call(node, '--input-type=module', '-e', 'import "node:sqlite"')
projects = Path('/etc/nginx/snippets/win11-home-projects.conf')
unit = Path('/etc/systemd/system/zhiye.service')
limits = Path('/etc/nginx/conf.d/zhiye-rate.conf')
old = {p: p.read_bytes() if p.exists() else None for p in (projects, unit, limits)}
config = old[projects].decode()
marker = '# zhiye sketch inbox'
if marker not in config:
    if '/zhiye/' in config:
        raise RuntimeError('Existing /zhiye/ configuration needs review')
    config += """
# zhiye sketch inbox
location = /zhiye { return 308 /zhiye/; }
location = /zhiye/api/ideas {
    client_max_body_size 11m;
    limit_req zone=zhiye_post burst=4 nodelay;
    proxy_pass http://127.0.0.1:4179/api/ideas;
}
location ^~ /zhiye/ {
    limit_except GET { deny all; }
    proxy_pass http://127.0.0.1:4179/;
}
"""
release = root / str(time.time_ns())
release.mkdir(mode=0o755)
copytree('public', release / 'public')
for name in ('server.js','db.js','report.js','package.json'):
    copyfile(name, release / name)
service = f"""[Unit]
Description=Zhiye sticker idea inbox
After=network.target
[Service]
DynamicUser=yes
StateDirectory=zhiye
StateDirectoryMode=0700
Environment=ZHIYE_DATA=/var/lib/zhiye
WorkingDirectory={release}
ExecStart={node} server.js
Restart=on-failure
NoNewPrivileges=yes
ProtectSystem=strict
PrivateTmp=yes
[Install]
WantedBy=multi-user.target
"""
try:
    put(unit, service.encode())
    put(limits, b'limit_req_zone $binary_remote_addr zone=zhiye_post:10m rate=6r/m;\n')
    put(projects, config.encode())
    call('nginx','-t')
    call('systemctl','daemon-reload')
    call('systemctl','restart','zhiye')
    call('curl','-fsS','--retry','5','--retry-connrefused','-o','/dev/null','http://127.0.0.1:4179/draw.js')
    call('systemctl','is-active','zhiye')
    call('systemctl','reload','nginx')
    time.sleep(1)
    call('curl','-fsS','--resolve','studentop.cn:443:127.0.0.1','-o','/dev/null','https://studentop.cn/zhiye/draw.js')
    call('systemctl','enable','zhiye')
except Exception:
    run(['systemctl','stop','zhiye'])
    for path, data in old.items():
        if data is None:
            path.unlink(missing_ok=True)
        else:
            put(path,data)
    call('systemctl','daemon-reload')
    if old[unit]:
        call('systemctl','start','zhiye')
    call('nginx','-t')
    call('systemctl','reload','nginx')
    raise
print('Installed', release)
