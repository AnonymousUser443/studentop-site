// npm install --prefix .tmp/ktv-test --no-save playwright-core
import { createRequire } from "node:module";
const { chromium } = createRequire(new URL("../../.tmp/ktv-test/entry.cjs", import.meta.url))(
  "playwright-core",
);
import { startFixture } from "./fixture.mjs";
import assert from "node:assert/strict";
import path from "node:path";
// No external STUN traffic in the deterministic fault-injection test.
process.env.TINGCHAO_STUN ||= "stun:127.0.0.1:3478";
const f = await startFixture(process.env.BUILT ? { siteRoot: path.resolve(".tmp/ktv-dist") } : {});
const browser = await chromium.launch({
  channel: "msedge",
  headless: true,
  args: [
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
    "--no-proxy-server",
    "--disable-background-timer-throttling",
    "--mute-audio",
  ],
});
const errors = [];
async function open(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, ignoreHTTPSErrors: true });
  const p = await ctx.newPage();
  p.setDefaultTimeout(35000);
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log("ERROR", e.message);
  });
  p.on("response", (r) => {
    if (r.ok() || new URL(r.url()).pathname !== "/__desktop/karaoke") return;
    const action = r.request().postDataJSON()?.action;
    // Expired seats reject the final sync or leave after the host closes them.
    if (r.status() === 403 && ["sync", "leave", "end"].includes(action)) {
      console.log("Released seat rejected", action);
    } else errors.push(action + " returned " + r.status());
  });
  p.on("console", (m) => {
    if (m.type() === "error") console.log("console", m.text().slice(0, 180));
  });
  return p;
}
const p = await open(1440, 950);
const click = async (name) => p.getByRole("button", { name, exact: true }).first().click();
const shot = async (name) =>
  p.locator("[data-tingchao-root]").screenshot({ path: ".tmp/ktv-test/" + name + ".png" });
try {
  await p.addInitScript(() => {
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (dest, ...args) {
      if (dest === this.context.destination && this instanceof GainNode) {
        window.qaAnalyser = this.context.createAnalyser();
        connect.call(this, qaAnalyser);
      }
      return connect.call(this, dest, ...args);
    };
    window.qaSignal = () => {
      const a = new Float32Array(2048);
      qaAnalyser.getFloatTimeDomainData(a);
      return a.some((v) => Math.abs(v) > 0.0005);
    };
  });
  await p.goto(f.origin, { waitUntil: "domcontentloaded" });
  await p.locator("#gateLogin").click({ timeout: 35000 });
  await p.fill("#gateAnswer", f.answer);
  await p.click("#gateSubmit");
  await p.waitForFunction(() => !Win.isLocked());
  await p.evaluate(() => {
    WM.launch("tingchao");
  });
  await click("从一首歌开始");
  await p.waitForFunction(() => AidenMusic.getSnapshot().status === "playing");
  await shot("home");
  await click("打开 K 歌房");
  await p.waitForTimeout(750);
  await shot("lobby");
  await click("创建 K 歌房");
  await p.waitForSelector('section[aria-label="听潮 K 歌房"] strong:visible');
  const id = await p.locator('section[aria-label="听潮 K 歌房"] strong:visible').textContent();
  const origin = process.env.TINGCHAO_LAN_IP ? "https://" + process.env.TINGCHAO_LAN_IP + ":9443" : f.origin;
  console.log("Room created");
  if (process.env.TINGCHAO_LAN_IP) {
    await click("放大入房二维码");
    await click("关闭二维码");
  }
  const singers = await Promise.all(
    ["小满", "小禾"].map(async (name, i) => {
      const g = await open(390, 820);
      await g.addInitScript(() => {
        window.qaAttempts = [];
        window.RTCPeerConnection = class extends RTCPeerConnection {
          constructor(config) {
            super(config);
            qaAttempts.push(config.iceServers.length);
            window.qaDisconnect = () => {
              Object.defineProperty(this, "connectionState", { value: "failed" });
              this.dispatchEvent(new Event("connectionstatechange"));
            };
          }
        };
      });
      await g.goto(origin + "/mic/#" + id);
      await g.fill("#name", name);
      if (!i) await g.screenshot({ path: ".tmp/ktv-test/phone.png" });
      await g.click("#enter");
      await g.waitForFunction(() => !document.querySelector("#mic").disabled);
      assert.equal(await g.getAttribute("#mic", "aria-pressed"), "false");
      await g.click("#mic");
      if (!i) await g.screenshot({ path: ".tmp/ktv-test/live.png" });
      return g;
    }),
  );
  await p.waitForFunction(() =>
    document.querySelector('section[aria-label="听潮 K 歌房"]').innerText.includes("2 / 6"),
  );
  await p.waitForTimeout(2500);
  await shot("host");
  await p.waitForFunction(() =>
    [...document.querySelectorAll("[data-route]")].some(
      (el) => el.getAttribute("aria-label").includes("往返") && !el.getAttribute("aria-label").includes("—"),
    ),
  );
  console.log(
    "Direct channels",
    await p.locator("[data-route]").evaluateAll((nodes) => nodes.map((n) => n.dataset.tip)),
  );
  // Drop selected direct PCM packets before they reach SCTP. Verify the
  // backup makes it all the way through the actual host audio worklet.
  const injectedLink = p
    .locator("[data-quiet]")
    .filter({ has: p.getByRole("button", { name: "静音 小满", exact: true }) })
    .locator("[data-route]");
  const repairs = async () => Number((await injectedLink.getAttribute("data-tip")).match(/修复 (\d+)/)[1]);
  const before = await repairs();
  await singers[0].evaluate(() => {
    const send = RTCDataChannel.prototype.send;
    window.qaDropped = 0;
    let count = 0;
    RTCDataChannel.prototype.send = function (data) {
      // A prime interval avoids always sampling the same position in a
      // 10/20 ms capture burst. Include packets with a shed backup, too.
      if ((data.byteLength === 392 || data.byteLength === 776) && ++count % 23 === 0) {
        qaDropped++;
        return;
      }
      return send.call(this, data);
    };
    window.qaRestore = () => {
      RTCDataChannel.prototype.send = send;
    };
  });
  await p.waitForTimeout(2200);
  const dropped = await singers[0].evaluate(() => {
    qaRestore();
    return qaDropped;
  });
  assert.ok(dropped > 0);
  await p.waitForTimeout(1400);
  assert.ok((await repairs()) > before);
  console.log(
    "Direct redundancy after injected loss",
    dropped,
    await p.locator("[data-route]").evaluateAll((nodes) => nodes.map((n) => n.dataset.tip)),
  );
  await shot("desk");
  assert.ok(
    await p
      .locator("[data-route]")
      .first()
      .evaluate((el) => getComputedStyle(el.querySelector("svg + span")).opacity === "0"),
  );
  await singers[0].screenshot({ path: ".tmp/ktv-test/mobile-desk.png" });
  assert.equal(await p.locator('section[aria-label="听潮 K 歌房"] [aria-pressed="true"]').count(), 1);
  await p.waitForFunction(() =>
    [...document.querySelectorAll('[class*="_meter_"]>div')].some(
      (x) => parseFloat(x.style.transform.slice(7)) > 0.05,
    ),
  );
  await p.waitForFunction(() => window.qaSignal());
  await p.waitForSelector('button[aria-label="测量扩声延迟 小满"][aria-disabled="false"]');
  await click("测量扩声延迟 小满");
  await p.getByText("未检测到测试音", { exact: true }).waitFor();
  await click("静音 小满");
  await click("恢复 小满");
  await click("全部静音");
  await p.waitForTimeout(300);
  assert.equal(await p.evaluate(() => qaSignal()), false);
  await click("恢复人声");
  await p.waitForFunction(() => window.qaSignal());
  await click("去点歌");
  await click("返回 K 歌房");
  await p.locator('section[aria-label="听潮 K 歌房"] button[aria-label="下一首"]').click();
  await p.waitForFunction(() => AidenMusic.getSnapshot().currentIndex === 1);
  await p.waitForFunction(() => window.qaSignal());
  await click("全屏");
  await p.waitForTimeout(500);
  await click("退出全屏");
  // Lose both local connections mid-song. One recovers on the STUN-enabled
  // attempt. The other loses that connection too, forcing the WSS fallback.
  await click("静音 小禾");
  for (const g of singers) assert.deepEqual(await g.evaluate(() => qaAttempts), [0]);
  await Promise.all(
    singers.map(async (g) => {
      await g.evaluate(() => qaDisconnect());
      await g.waitForFunction(() => qaAttempts.length === 2 && !document.querySelector("#mic").disabled);
      assert.equal(await g.getAttribute("#mic", "aria-pressed"), "false");
      assert.ok(await g.evaluate(() => qaAttempts[1] > 0));
    }),
  );
  console.log("STUN-enabled renegotiation passed");
  const [direct, relay] = singers;
  await direct.click("#mic");
  await relay.click("#mic");
  await relay.evaluate(() => qaDisconnect());
  await relay.waitForFunction(
    () =>
      document.querySelector("#route").textContent === "服务器中转" &&
      !document.querySelector("#mic").disabled,
  );
  assert.equal(await relay.getAttribute("#mic", "aria-pressed"), "false");
  await p.locator('[data-route="relay"]').waitFor();
  await p.getByText("麦位 · 2 / 6", { exact: true }).waitFor();
  await p.waitForFunction(() => qaSignal());
  await relay.click("#mic");
  await click("静音 小满");
  await p.waitForTimeout(500);
  assert.equal(await p.evaluate(() => qaSignal()), false);
  await click("恢复 小禾");
  await p.waitForFunction(() => qaSignal());
  await p.mouse.move(35, 45);
  await p.waitForTimeout(4600);
  await shot("mixed");
  const link = p.locator('[data-route="relay"]');
  assert.equal(await link.locator("small").count(), 1);
  await link.hover();
  await p.waitForTimeout(900);
  assert.equal(await link.evaluate((el) => getComputedStyle(el, "::after").opacity), "1");
  await shot("hover");
  console.log(
    "Mixed channels",
    await p.locator("[data-route]").evaluateAll((nodes) => nodes.map((n) => n.dataset.tip)),
  );
  await relay.click("#mic");
  await p.waitForTimeout(500);
  assert.equal(await p.evaluate(() => qaSignal()), false);
  await relay.click("#mic");
  await p.waitForFunction(() => qaSignal());
  await click("全部静音");
  await p.waitForTimeout(300);
  assert.equal(await p.evaluate(() => qaSignal()), false);
  await click("恢复人声");
  await p.waitForFunction(() => qaSignal());
  console.log("Mixed routes, isolated relay audio and mute passed");
  await click("移除 小禾");
  await singers[1].waitForFunction(() => !document.querySelector("#join").hidden);
  // A new phone gets no viable candidates on either attempt. Do not
  // synthesize a connection-state event here. Exercise the real timeouts.
  const isolated = await open(390, 820);
  await isolated.addInitScript(() => {
    const original = window.fetch;
    const strip = (sdp) => sdp.replace(/^a=candidate:.*\r?\n/gm, "");
    window.qaModes = [];
    window.fetch = async (url, init) => {
      if (url !== "/__desktop/karaoke") return original(url, init);
      const body = JSON.parse(init.body);
      if (body.action === "join" || body.action === "retry") qaModes.push(body.mode ?? "local");
      if (body.offer) body.offer = strip(body.offer);
      const res = await original(url, { ...init, body: JSON.stringify(body) });
      if (body.action !== "sync" || !res.ok) return res;
      const json = await res.json();
      if (json.answer) json.answer = strip(json.answer);
      return Response.json(json);
    };
  });
  await isolated.goto(origin + "/mic/#" + id);
  await isolated.fill("#name", "小雨");
  await isolated.click("#enter");
  await isolated.waitForFunction(() => document.querySelector("#route").textContent === "服务器中转");
  assert.deepEqual(await isolated.evaluate(() => qaModes), ["local", "stun", "relay"]);
  assert.equal(await isolated.getAttribute("#mic", "aria-pressed"), "false");
  await isolated.click("#mic");
  await p.waitForFunction(() => qaSignal());
  console.log("No viable ICE candidates, automatic relay passed");
  if (process.env.SIX_MICS) {
    await click("恢复 小满");
    await Promise.all(
      ["小雪", "小夏", "小秋", "小冬"].map(async (name) => {
        const guest = await open(390, 820);
        await guest.goto(origin + "/mic/#" + id);
        await guest.fill("#name", name);
        await guest.click("#enter");
        await guest.waitForFunction(() => !document.querySelector("#mic").disabled);
        await guest.click("#mic");
      }),
    );
    await p.getByText("麦位 · 6 / 6", { exact: true }).waitFor();
    await p.waitForFunction(() => document.querySelectorAll('[data-quiet="false"]').length === 6);
    await p.waitForTimeout(4800);
    await shot("six");
    const readings = () => p.locator("[data-route]").evaluateAll((nodes) => nodes.map((n) => n.dataset.tip));
    const initial = await readings();
    await p.waitForTimeout(3200);
    const final = await readings();
    console.log("Six active inputs", final);
    assert.equal(final.length, 6);
    const drops = (tip) => Number(tip.match(/丢弃 (\d+)/)[1]);
    for (const [i, tip] of final.entries()) {
      assert.ok(Number(tip.match(/缓冲峰值 (\d+)/)[1]) > 0, tip);
      assert.ok(drops(tip) - drops(initial[i]) < 100, tip);
    }
    await p.waitForFunction(() => qaSignal());
    await click("全部静音");
    await p.waitForTimeout(300);
    assert.equal(await p.evaluate(() => qaSignal()), false);
  }
  await click("结束房间");
  await isolated.waitForFunction(() => !document.querySelector("#join").hidden);
  await singers[0].waitForFunction(() => !document.querySelector("#join").hidden);
  await click("创建 K 歌房");
  const code = p.locator('section[aria-label="听潮 K 歌房"] strong:visible');
  await code.waitFor();
  await direct.fill("#code", await code.textContent());
  await direct.click("#enter");
  await direct.waitForFunction(() => !document.querySelector("#mic").disabled);
  await direct.click("#mic");
  await p.waitForFunction(() => qaSignal());
  await p.evaluate(() => DesktopGate.lock());
  await p.waitForFunction(() => Win.isLocked() && qaAnalyser.context.state === "closed");
  await direct.waitForFunction(() => !document.querySelector("#join").hidden);
  assert.equal(await p.evaluate(() => AidenMusic.getSnapshot().status), "playing");
  console.log("Desktop lock closed voice while music kept playing");
  assert.deepEqual(errors, []);
  console.log("PASS");
} catch (e) {
  console.log(e.message, (await p.locator("body").innerText()).slice(-670));
  for (const [i, ctx] of browser.contexts().entries()) {
    const page = ctx.pages()[0];
    if (i) console.log(await page.locator("body").innerText());
    await page.screenshot({ path: ".tmp/ktv-test/fail" + i + ".png" });
  }
  process.exitCode = 1;
} finally {
  await browser.close();
  await f.close();
}
