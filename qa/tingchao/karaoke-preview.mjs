/** Time-limited preview of the real AidenOS UI on isolated, synthetic account data. */
import { startFixture } from "./fixture.mjs";
const ip = process.argv[2];
if (ip) process.env.TINGCHAO_LAN_IP = ip;
const preview = await startFixture({ port: process.env.TINGCHAO_LAN_IP ? 28920 : 28919 });
console.log("听潮 K 歌房试玩（模拟曲库）", preview.origin);
console.log("测试桌面答案", preview.answer);
console.log("按 Ctrl+C 关闭，最长运行两小时。");
let closing = false;
async function close() {
  if (closing) return;
  closing = true;
  clearTimeout(timer);
  await preview.close();
}
const timer = setTimeout(close, 2 * 60 * 60 * 1000);
process.once("SIGINT", close);
process.once("SIGTERM", close);
