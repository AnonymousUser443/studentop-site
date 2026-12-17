#!/usr/bin/env bash
# Run in Git Bash from repository root with the authorized score directory as $1.
set -euo pipefail
host="${PI_HOST:-biteraiden-pi}"
music="${1:?path to rendered music}"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
ver=$(date -u +%Y%m%dT%H%M%SZ)
mkdir "$tmp/score"
node -e 'const fs=require("node:fs"),p=require("node:path"),[src,out]=process.argv.slice(1);
const marks=JSON.parse(fs.readFileSync(p.join(src,"marks.json"),"utf8"));
for(const k of Object.keys(marks)){
 if(!/^[a-z]+$/.test(k))throw Error("Bad track name")
 if(k!=="letter")fs.copyFileSync(p.join(src,k+".mp3"),p.join(out,k+".mp3"))
}
fs.writeFileSync(p.join(out,"marks.js"),"window.dongzhiScore="+JSON.stringify(marks)+";")' "$music" "$tmp/score"
cp apps/dongzhi-invitation/{gallery_server.py,review.html} deploy/nginx/win11-home-dongzhi.conf deploy/systemd/dongzhi-gallery.service "$tmp"
tar czf "$tmp.tar.gz" -C "$tmp" .
mv "$tmp.tar.gz" "$tmp/package.tar.gz"
scp -q "$tmp/package.tar.gz" "$host:/tmp/dongzhi-$ver.tar.gz"
ssh -o BatchMode=yes "$host" "sudo -n bash -s -- $ver" < deploy/apply-dongzhi.sh