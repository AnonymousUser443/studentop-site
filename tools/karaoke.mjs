/** In-memory WebRTC rendezvous. Only the host sees offers, only their sender sees an answer. */
import { createRequire } from "node:module";
import { randomBytes, randomInt } from "node:crypto";
const token = () => randomBytes(24).toString("base64url");
const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const code = () => Array.from({ length: 8 }, () => alphabet[randomInt(alphabet.length)]).join("");
const validChannel = (s) =>
  typeof s === "string" &&
  s.length < 16000 &&
  /^v=0\r?\n/.test(s) &&
  s.match(/^m=/gm)?.length === 1 &&
  /^m=application \d+ UDP\/DTLS\/SCTP webrtc-datachannel\r?$/m.test(s);

export function createKaraoke({
  auth,
  origin,
  guestOrigin,
  now = Date.now,
  musicPackage = new URL("../apps/aidenos-music/package.json", import.meta.url),
}) {
  const stun = (process.env.TINGCHAO_STUN || "stun:stun.cloudflare.com:3478")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^stun:[a-z0-9.-]+:\d{1,5}$/i.test(s))
    .slice(0, 3);
  const relays = new Set();
  function release(user) {
    user.uplink?.close(4001, "Seat released");
    user.downlink?.close(4001, "Seat released");
  }
  function removeRoom(id, room) {
    rooms.delete(id);
    for (const user of room.users.values()) release(user);
  }
  const rooms = new Map(),
    limits = new Map();
  function collect() {
    for (const [id, room] of rooms) {
      if (!room.lease.isValid() || now() - room.seen > 35000 || now() > room.end) {
        removeRoom(id, room);
        continue;
      }
      for (const [key, user] of room.users) {
        if (now() - user.seen > 25000) {
          room.users.delete(key);
          release(user);
        }
      }
    }
    for (const [ip, entry] of limits) if (entry.until <= now()) limits.delete(ip);
  }
  const timer = setInterval(collect, 5000);
  timer.unref();
  async function handle(req, res, guestOnly = false) {
    if (req.url !== "/__desktop/karaoke") return false;
    const reply = (status, data) => {
      res.writeHead(status, {
        "Cache-Control": "no-store",
        "Content-Type": "application/json; charset=utf-8",
      });
      res.end(JSON.stringify(data));
      return true;
    };
    const fail = (status, error) => reply(status, { error });
    const expected = guestOnly ? guestOrigin : typeof origin === "function" ? origin(req) : origin;
    if (
      !expected ||
      req.headers.origin !== expected ||
      req.method !== "POST" ||
      !/^application\/json(?:;|$)/i.test(req.headers["content-type"] || "")
    )
      return fail(403, "请求来源无效");
    let body;
    try {
      const parts = [];
      let size = 0;
      for await (const part of req) {
        size += part.length;
        if (size > 20000) return fail(413, "请求过大");
        parts.push(part);
      }
      body = JSON.parse(Buffer.concat(parts).toString());
    } catch {
      return fail(400, "请求格式错误");
    }
    if (!body || typeof body.action !== "string") return fail(400, "缺少操作");
    collect();
    const { action, id, key } = body;
    if (action === "create" && !guestOnly) {
      const lease = auth.authorizeWrite(req);
      if (!lease.ok) return fail(lease.status, "请重新解锁桌面");
      if (
        rooms.size >= 64 ||
        [...rooms.values()].filter((r) => r.lease.sessionId === lease.sessionId).length >= 3
      )
        return fail(429, "已达开房上限，请先结束其他房间");
      let id = code();
      while (rooms.has(id)) id = code();
      const key = token();
      rooms.set(id, { lease, key, users: new Map(), seen: now(), end: now() + 4 * 3600000 });
      return reply(200, { id, key, stun, url: (guestOrigin || expected) + "/mic/#" + id });
    }
    if (action === "join") {
      const ip =
        (!guestOnly && expected.startsWith("https:") && req.headers["x-real-ip"]) ||
        req.socket.remoteAddress;
      if (!limits.has(ip)) {
        if (limits.size >= 2000) return fail(429, "请求繁忙");
        limits.set(ip, { until: now() + 60000, count: 0 });
      }
      if (++limits.get(ip).count > 30) return fail(429, "入房过于频繁，请稍后再试");
    }
    const room = rooms.get(id);
    if (!room)
      return action === "join"
        ? fail(410, "房间已结束或房间码错误")
        : fail(403, "房间已结束或麦位已释放");
    if (action === "join") {
      if (room.users.size >= 6) return fail(409, "六个麦位已满");
      if (!validChannel(body.offer) || typeof body.name !== "string" || !body.name.trim())
        return fail(400, "麦克风连接信息无效");
      const key = token();
      room.users.set(key, {
        uid: token(),
        name: body.name.trim().slice(0, 20),
        mode: "local",
        offer: body.offer,
        seen: now(),
        muted: true,
      });
      return reply(200, { key, stun });
    }
    if (!guestOnly && key === room.key) {
      const lease = auth.authorizeWrite(req);
      if (!lease.ok || lease.sessionId !== room.lease.sessionId) return fail(403, "桌面授权已失效");
      room.seen = now();
      if (action === "end") removeRoom(id, room);
      else if (action === "list") {
        return reply(200, {
          users: [...room.users.values()].map(({ uid, name, offer, answer, muted, mode }) => ({
            mode,
            uid,
            name,
            muted,
            offer: answer ? undefined : offer,
          })),
        });
      } else {
        const item = [...room.users].find(([, user]) => user.uid === body.uid);
        if (!item) return fail(404, "歌手已离开");
        if (action === "remove") {
          room.users.delete(item[0]);
          release(item[1]);
        } else if (
          action === "answer" &&
          item[1].mode !== "relay" &&
          (body.mode ?? "local") === item[1].mode &&
          validChannel(body.answer) &&
          !item[1].answer
        )
          item[1].answer = body.answer;
        else return fail(400, "操作无效");
      }
      return reply(200, {});
    }
    const user = room.users.get(key);
    if (!user) return fail(403, "房间已结束或麦位已释放");
    user.seen = now();
    if (action === "leave") {
      room.users.delete(key);
      release(user);
    } else if (action === "retry") {
      const validStage =
        (user.mode === "local" && body.mode === "stun" && validChannel(body.offer)) ||
        (user.mode === "stun" && body.mode === "relay");
      if (!validStage) return fail(409, "连接阶段无效");
      user.mode = body.mode;
      user.offer = body.mode === "stun" ? body.offer : undefined;
      user.answer = undefined;
      user.muted = true;
    } else if (action === "sync") {
      if ((body.mode ?? "local") === user.mode && typeof body.muted === "boolean")
        user.muted = body.muted;
      return reply(200, { mode: user.mode, answer: body.connected ? undefined : user.answer });
    } else return fail(403, "操作无效");
    return reply(200, {});
  }
  // The fallback uses the same public HTTPS port as signaling. Credentials go
  // in the first frame, never the URL. A socket binds to one role and one seat.
  function attach(server, guestOnly = false) {
    let WebSocketServer;
    try {
      ({ WebSocketServer } = createRequire(musicPackage)("ws"));
    } catch (error) {
      if (error.code !== "MODULE_NOT_FOUND") throw error;
      console.warn(
        "Tingchao relay unavailable. Install the music package dependencies to enable WebSocket audio.",
      );
      return;
    }
    const hub = new WebSocketServer({ noServer: true, maxPayload: 1024, perMessageDeflate: false });
    relays.add(hub);
    server.on("upgrade", (req, socket, head) => {
      const expected = guestOnly ? guestOrigin : typeof origin === "function" ? origin(req) : origin;
      if (
        req.url !== "/__desktop/karaoke/audio" ||
        !expected ||
        req.headers.origin !== expected ||
        !req.headers.host ||
        !["http://" + req.headers.host, "https://" + req.headers.host].includes(expected) ||
        hub.clients.size >= 128
      )
        return socket.destroy();
      hub.handleUpgrade(req, socket, head, (ws) => {
        ws.on("error", () => ws.terminate());
        ws.alive = true;
        ws.on("pong", () => {
          ws.alive = true;
        });
        const expiry = setTimeout(() => ws.terminate(), 5000);
        ws.once("close", () => clearTimeout(expiry));
        ws.once("message", (data, binary) => {
          clearTimeout(expiry);
          let ticket;
          try {
            ticket = JSON.parse(data.toString());
          } catch {
            return ws.terminate();
          }
          if (binary || !ticket || typeof ticket.key !== "string") return ws.terminate();
          collect();
          const room = rooms.get(ticket.id);
          if (!room) return ws.terminate();
          const host = !guestOnly && ticket.key === room.key;
          if (host) {
            const lease = auth.authorizeRead(req);
            if (!lease.ok || lease.sessionId !== room.lease.sessionId) return ws.terminate();
          }
          const user = host
            ? [...room.users.values()].find((u) => u.uid === ticket.uid)
            : room.users.get(ticket.key);
          if (!user || user.mode !== "relay") return ws.terminate();
          const role = host ? "downlink" : "uplink";
          if (user[role]) return ws.terminate();
          user[role] = ws;
          ws.once("close", () => {
            if (user[role] === ws) {
              delete user[role];
              const other = host ? user.uplink : user.downlink;
              if (other?.readyState === 1) other.close(1001, "Peer left");
            }
          });
          if (user.uplink && user.downlink) {
            user.downlink.send("ready");
            user.uplink.send("ready");
          }
          let budget = 0,
            start = now();
          ws.on("message", (frame, isBinary) => {
            if (now() - start >= 1000) {
              start = now();
              budget = 0;
            }
            if (!isBinary) {
              if (++budget > (host ? 6 : 200) || !/^p\d{1,9},-?\d{1,5}$/.test(frame.toString()))
                return ws.terminate();
              const peer = host ? user.uplink : user.downlink;
              if (peer?.readyState === 1 && peer.bufferedAmount < 1568) peer.send(frame.toString());
              return;
            }
            if (
              host ||
              frame.length !== 392 ||
              ++budget > 200 ||
              !room.lease.isValid() ||
              rooms.get(ticket.id) !== room ||
              room.users.get(ticket.key) !== user ||
              user.uplink !== ws
            )
              return ws.terminate();
            const target = user.downlink;
            if (!user.muted && target?.readyState === 1 && target.bufferedAmount < 4 * 392)
              target.send(frame, { binary: true });
          });
        });
      });
    });
    const heartbeat = setInterval(() => {
      for (const ws of hub.clients)
        if (ws.readyState === 1) {
          if (!ws.alive) {
            ws.terminate();
            continue;
          }
          ws.alive = false;
          ws.ping();
        }
    }, 20000);
    heartbeat.unref();
    hub.once("close", () => clearInterval(heartbeat));
  }
  return {
    handle,
    attach,
    close() {
      for (const hub of relays) {
        for (const ws of hub.clients) ws.terminate();
        hub.close();
      }
      relays.clear();
      clearInterval(timer);
      rooms.clear();
      limits.clear();
    },
  };
}
