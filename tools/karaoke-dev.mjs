/** Optional guest-only LAN port. Never expose the desktop runner or the music SDK. */
import https from "node:https";
import { isIPv4 } from "node:net";
import { X509Certificate } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createKaraoke } from "./karaoke.mjs";

function tls(ip) {
  const { TINGCHAO_CERT, TINGCHAO_KEY } = process.env;
  if (TINGCHAO_CERT || TINGCHAO_KEY) {
    if (!TINGCHAO_CERT || !TINGCHAO_KEY) throw Error("Provide both TINGCHAO_CERT and TINGCHAO_KEY.");
    return { cert: readFileSync(TINGCHAO_CERT), key: readFileSync(TINGCHAO_KEY) };
  }
  // A temporary leaf for local testing only. Never install a CA or write a key.
  const pem = execFileSync(
    "openssl",
    [
      "req",
      "-config",
      "-",
      "-x509",
      "-newkey",
      "ec",
      "-pkeyopt",
      "ec_paramgen_curve:P-256",
      "-nodes",
      "-keyout",
      "-",
      "-out",
      "-",
      "-days",
      "1",
      "-subj",
      "/CN=" + ip,
      "-addext",
      "subjectAltName=IP:" + ip,
      "-addext",
      "basicConstraints=critical,CA:FALSE",
    ],
    { windowsHide: true, input: "[req]\ndistinguished_name=dn\n[dn]\n", encoding: "utf8" },
  );
  return { cert: pem.slice(pem.indexOf("-----BEGIN CERTIFICATE")), key: pem };
}

export async function startKaraokeDev({ auth, origin, site, ip = process.env.TINGCHAO_LAN_IP }) {
  if (!ip) return createKaraoke({ auth, origin });
  if (!isIPv4(ip) || !/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip))
    throw Error("TINGCHAO_LAN_IP must be one private interface IPv4 address.");
  const guestOrigin = "https://" + ip + ":9443";
  const files = new Map(
    [
      ["/mic/", ["text/html", "mic/index.html"]],
      ["/assets/js/tingchao-uplink.js", ["text/javascript", "assets/js/tingchao-uplink.js"]],
      ["/assets/js/tingchao-mic.js", ["text/javascript", "assets/js/tingchao-mic.js"]],
      ["/assets/css/tingchao-mic.css", ["text/css", "assets/css/tingchao-mic.css"]],
    ].map(([url, [type, name]]) => [url, [type, readFileSync(path.join(site, name))]]),
  );
  // A built fixture points to immutable release paths, unlike the source tree.
  const release = files
    .get("/mic/")[1]
    .toString()
    .match(/\/assets\/releases\/[a-f0-9]{24}\//)?.[0];
  if (release)
    for (const name of [
      "/assets/js/tingchao-uplink.js",
      "/assets/js/tingchao-mic.js",
      "/assets/css/tingchao-mic.css",
    ])
      files.set(name.replace("/assets/", release), files.get(name));
  const options = tls(ip);
  const certificate = new X509Certificate(options.cert);
  if (!certificate.checkIP(ip)) throw Error("Certificate does not cover TINGCHAO_LAN_IP.");
  const rooms = createKaraoke({ auth, origin, guestOrigin });
  const server = https.createServer(options, async (req, res) => {
    try {
      if ("https://" + req.headers.host !== guestOrigin) return res.writeHead(403).end();
      if (await rooms.handle(req, res, true)) return;
      const file = files.get(req.url);
      if (req.method !== "GET" || !file) return res.writeHead(404).end();
      res.writeHead(200, {
        "Content-Type": file[0] + "; charset=utf-8",
        "Cache-Control": "no-store",
        "Permissions-Policy": "microphone=(self), camera=(), geolocation=()",
        "Content-Security-Policy": `default-src 'self'; connect-src 'self' wss://${req.headers.host}; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'`,
      });
      res.end(file[1]);
    } catch {
      res.destroy();
    }
  });
  rooms.attach(server, true);
  server.requestTimeout = 15000;
  try {
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen({ host: ip, port: 9443, exclusive: true }, resolve);
    });
  } catch (e) {
    rooms.close();
    throw e;
  }
  console.log(
    "Tingchao microphone only",
    guestOrigin + "/mic/",
    "TLS SHA256",
    certificate.fingerprint256,
  );
  return {
    handle: rooms.handle,
    attach: rooms.attach,
    close() {
      rooms.close();
      server.close();
      server.closeAllConnections();
    },
  };
}
