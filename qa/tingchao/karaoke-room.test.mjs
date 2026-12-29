import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createKaraoke } from "../../tools/karaoke.mjs";

import { createRequire } from "node:module";
import { once } from "node:events";
const WebSocket = createRequire(new URL("../../apps/aidenos-music/package.json", import.meta.url))("ws");
const offer = "v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\na=sendonly\r\n";
const answer = offer.replace("sendonly", "recvonly");

async function setup(t) {
  let now = 0,
    valid = true;
  const origin = "https://stage.invalid",
    guestOrigin = "https://mic.invalid";
  const auth = {
    authorizeRead: (req) => ({
      ok: req.headers.cookie === "session=owner" && valid,
      sessionId: "user-1",
    }),
    authorizeWrite: (req) =>
      req.headers["x-desktop-csrf"] === "owner" && valid
        ? { ok: true, isValid: () => valid, sessionId: "user-1" }
        : { ok: false, status: 403 },
  };
  const rooms = createKaraoke({ auth, origin, guestOrigin, now: () => now });
  const server = createServer((req, res) => rooms.handle(req, res, req.headers.origin === guestOrigin));
  rooms.attach(server);
  function socket(ticket, cookie = "") {
    const ws = new WebSocket("ws://127.0.0.1:" + server.address().port + "/__desktop/karaoke/audio", {
      origin,
      headers: { Host: "stage.invalid", Cookie: cookie },
    });
    ws.once("open", () => ws.send(JSON.stringify(ticket)));
    return ws;
  }
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => {
    rooms.close();
    server.close();
    server.closeAllConnections();
  });
  async function send(from, body, csrf = "") {
    const r = await fetch("http://127.0.0.1:" + server.address().port + "/__desktop/karaoke", {
      method: "POST",
      headers: { origin: from, "content-type": "application/json", "x-desktop-csrf": csrf },
      body: JSON.stringify(body),
    });
    return { status: r.status, ...(await r.json()) };
  }
  const host = (payload) => send(origin, payload, "owner");
  const guest = (payload) => send(guestOrigin, payload);
  const { id, key, url } = await host({ action: "create" });
  assert.equal(url, guestOrigin + "/mic/#" + id);
  assert.ok(key && !url.includes(key));
  return {
    id,
    key,
    send,
    socket,
    host,
    guest,
    origin,
    guestOrigin,
    advance: (ms) => (now += ms),
    revoke: () => (valid = false),
  };
}
test("only an unlocked host can create or control rooms, guests see only their own answer", async (t) => {
  const { id, key, send, host, guest, origin, guestOrigin } = await setup(t);
  assert.equal((await send(origin, { action: "create" })).status, 403);
  assert.equal((await send("https://elsewhere.invalid", { action: "create" }, "owner")).status, 403);
  assert.notEqual((await send(guestOrigin, { action: "create" }, "owner")).status, 200);
  assert.equal(
    (await guest({ action: "join", id, name: "test", offer: offer + "m=video 9\r\n" })).status,
    400,
  );
  const a = await guest({ action: "join", id, offer, name: "A" });
  const b = await guest({ action: "join", id, offer, name: "B" });
  assert.equal((await guest({ action: "list", id, key })).status, 403);
  assert.equal((await host({ action: "list", id, key: a.key })).status, 403);
  const { users } = await host({ action: "list", id, key });
  assert.equal(users.length, 2);
  assert.equal(users[0].muted, true);
  assert.equal(users[0].key, undefined);
  assert.equal((await host({ action: "answer", id, key, uid: users[0].uid, answer })).status, 200);
  assert.equal((await guest({ action: "sync", id, key: b.key })).answer, undefined);
  assert.equal((await guest({ action: "sync", id, key: a.key, muted: false })).answer, answer);
  assert.equal((await host({ action: "list", id, key })).users[0].muted, false);
  await host({ action: "remove", id, key, uid: users[0].uid });
  assert.equal((await guest({ action: "sync", id, key: a.key })).status, 403);
  await host({ action: "end", id, key });
  assert.equal((await guest({ action: "sync", id, key: b.key })).status, 403);
});
test("six seats, guest expiry, owner heartbeat and desktop revocation", async (t) => {
  const { id, key, host, guest, advance, revoke } = await setup(t);
  const join = () => guest({ action: "join", id, name: "Singer", offer });
  for (let i = 0; i < 6; i++) assert.equal((await join()).status, 200);
  assert.equal((await join()).status, 409);
  advance(26000);
  assert.deepEqual((await host({ action: "list", id, key })).users, []);
  assert.equal((await join()).status, 200);
  advance(36000);
  assert.equal((await join()).status, 410);
  const second = await host({ action: "create" });
  revoke();
  assert.equal((await guest({ action: "join", id: second.id, name: "Singer", offer })).status, 410);
});
test("only ordered retries keep a seat, mute it and invalidate old answers", async (t) => {
  const { host, guest, id, key } = await setup(t);
  const a = await guest({ action: "join", id, offer, name: "A" });
  const seat = async () => (await host({ action: "list", id, key })).users[0];
  const uid = (await seat()).uid;
  const retry = (mode) => guest({ action: "retry", mode, id, key: a.key, offer });
  const reply = (mode) => host({ action: "answer", id, key, uid, mode, answer });
  assert.equal((await retry("relay")).status, 409);
  assert.equal((await reply("local")).status, 200);
  await guest({ action: "sync", id, key: a.key, muted: false });
  assert.equal((await retry("stun")).status, 200);
  assert.equal((await retry("stun")).status, 409);
  assert.equal((await reply("local")).status, 400);
  assert.equal(
    (await guest({ action: "sync", id, key: a.key, mode: "local", muted: false })).answer,
    undefined,
  );
  assert.equal((await seat()).muted, true);
  assert.equal((await reply("stun")).status, 200);
  assert.equal((await retry("relay")).status, 200);
  assert.equal((await reply("stun")).status, 400);
  assert.deepEqual(await seat(), { uid, name: "A", mode: "relay", muted: true });
});

test(
  "relay authenticates both roles and transfers only unmuted bounded PCM to the same seat",
  { timeout: 8000 },
  async (t) => {
    const { host, guest, id, key, socket } = await setup(t);
    const a = await guest({ action: "join", id, offer, name: "A" });
    const {
      users: [{ uid }],
    } = await host({ action: "list", id, key });
    const singer = { id, key: a.key },
      owner = { id, key, uid };
    await once(socket(singer), "close");
    for (const mode of ["stun", "relay"]) await guest({ ...singer, action: "retry", mode, offer });
    await once(socket(owner), "close");
    const other = await host({ action: "create" });
    await once(socket({ ...singer, id: other.id }), "close");
    const down = socket(owner, "session=owner"),
      up = socket(singer);
    for (const [data] of await Promise.all([once(down, "message"), once(up, "message")]))
      assert.equal(data.toString(), "ready");
    await once(socket(singer), "close");
    const ping = once(up, "message");
    down.send("p1,-1");
    assert.equal((await ping)[0].toString(), "p1,-1");
    const pong = once(down, "message");
    up.send("p1,-1");
    assert.equal((await pong)[0].toString(), "p1,-1");
    const frame = once(down, "message");
    up.send(Buffer.alloc(392, 1));
    await new Promise((resolve) => setTimeout(resolve, 50));
    await guest({ ...singer, action: "sync", muted: false, mode: "relay" });
    up.send(Buffer.alloc(392, 2));
    const [payload, binary] = await frame;
    assert.ok(binary);
    assert.deepEqual(payload, Buffer.alloc(392, 2));
    const closed = Promise.all([once(down, "close"), once(up, "close")]);
    up.send(Buffer.alloc(393));
    await closed;
    const second = socket(singer);
    await once(second, "open");
    const done = once(second, "close");
    await host({ ...owner, action: "remove" });
    await done;
  },
);
