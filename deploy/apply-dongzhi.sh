#!/usr/bin/env bash
# Owner-initiated maintenance of the gallery companion. Static files use deploy-site.sh.
set -euo pipefail
version=${1:?release timestamp required}
[[ "$version" =~ ^[0-9]{8}T[0-9]{6}Z$ ]]
base=/opt/projects/dongzhi-gallery
rel="$base/releases/$version"
conf=/etc/nginx/snippets/win11-home-app.conf
inc=/etc/nginx/snippets/win11-home-dongzhi.conf
unit=/etc/systemd/system/dongzhi-gallery.service
archive=/tmp/dongzhi-$version.tar.gz
exec 9>/run/lock/dongzhi-gallery.lock
flock -n 9
test ! -e "$rel"
python3 -c 'from PIL import Image,ImageOps; import sqlite3'
mkdir -p "$rel"
tar -xzf "$archive" -C "$rel" --no-same-owner
chmod -R u=rwX,go=rX "$rel"
test -s "$rel/score/marks.js"
test -s "$rel/score/lights.mp3"
old=$(readlink -f "$base/current" || true)
backup="$base/rollback/$version"
install -d -m700 "$backup"
cp -p "$conf" "$backup/app"
if test -f "$inc"; then cp -p "$inc" "$backup/inc"; fi
if test -f "$unit"; then cp -p "$unit" "$backup/unit"; fi
swap() { ln -s "$1" "$base/next-$version"; mv -Tf "$base/next-$version" "$base/current"; }
rollback(){
 trap - ERR
 set +e
 cp -p "$backup/app" "$conf"
 if test -f "$backup/inc"; then cp -p "$backup/inc" "$inc"; else rm -f "$inc"; fi
 if test -f "$backup/unit"; then cp -p "$backup/unit" "$unit"; else systemctl disable --now dongzhi-gallery; rm -f "$unit"; fi
 systemctl daemon-reload
 if test -f "$backup/unit" && test -d "$old" && test "$old" != "$base/current"; then swap "$old"; systemctl restart dongzhi-gallery; fi
 nginx -t && systemctl reload nginx
 echo "Companion rollback, backup $backup" >&2
 exit 1
}
trap rollback ERR
install -m644 "$rel/win11-home-dongzhi.conf" "$inc"
if ! grep -q 'include /etc/nginx/snippets/win11-home-dongzhi' "$conf"; then
 grep -q 'include /etc/nginx/snippets/win11-home-projects.conf;' "$conf"
 sed -i '/^include .*win11-home-projects.conf;/a include /etc/nginx/snippets/win11-home-dongzhi*.conf;' "$conf"
fi
nginx -t
install -m644 "$rel/dongzhi-gallery.service" "$unit"
swap "$rel"
systemctl daemon-reload
systemctl enable dongzhi-gallery
systemctl restart dongzhi-gallery
sleep 1
curl --retry 5 --retry-connrefused --retry-delay 1 -fsS http://127.0.0.1:8919/api/dongzhi/ >/dev/null
curl -fsS http://127.0.0.1:8920/ >/dev/null
systemctl reload nginx
sleep 1
check(){ curl -fsS --resolve studentop.cn:443:127.0.0.1 -H 'Host: studentop.cn:14355' "https://studentop.cn/$1"; }
check api/dongzhi/ | python3 -c 'import sys,json; obj=json.load(sys.stdin);assert isinstance(obj["works"],list);print("live:",obj["live"])'
check dongzhi/score/marks.js | grep 'window.dongzhiScore=' >/dev/null
check dongzhi/score/lights.mp3 >/dev/null
trap - ERR
rm -f "$archive"
echo "Companion release: $rel Previous: $old Backup: $backup"
