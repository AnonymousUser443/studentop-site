#!/usr/bin/env bash
# Publish the standalone deck using the owner's existing StudentOP nginx host.
set -Eeuo pipefail
cd "$(git rev-parse --show-toplevel)"

host="${PI_HOST:-biteraiden-pi}"
source_dir=apps/riyun-defense/dist
config=deploy/nginx/win11-home-riyun-defense.conf
commit="$(git rev-parse --short=12 HEAD)"
release="$(date -u +%Y%m%dT%H%M%SZ)-$commit"
local_stage="$(mktemp -d)"
remote_stage=
ssh_options=(-o BatchMode=yes -o ConnectTimeout=10)
cleanup() {
  if [[ -n "$remote_stage" ]]; then
    ssh "${ssh_options[@]}" "$host" "sudo -n rm -rf -- '$remote_stage'" || true
  fi
  rm -rf -- "$local_stage"
}
trap cleanup EXIT

[[ -f "$source_dir/index.html" && -f "$source_dir/deck-cache.js" && -f "$source_dir/media/ten-sights.mp4" && -f "$source_dir/media/studio-sync.mp4" ]]
[[ -z "$(find "$source_dir" ! -type f ! -type d -print -quit)" ]]
entry="$(grep -Eo 'src="\./assets/index-[A-Za-z0-9_-]+\.js"' "$source_dir/index.html" | cut -d'"' -f2)"
[[ -n "$entry" && -s "$source_dir/$entry" ]]
tar -czf "$local_stage/deck.tar.gz" -C "$source_dir" index.html deck-cache.js assets fonts media emblems
archive_hash="$(sha256sum "$local_stage/deck.tar.gz" | cut -d' ' -f1)"
config_hash="$(sha256sum "$config" | cut -d' ' -f1)"

if [[ "${1:-}" == '--check' ]]; then
  printf 'Verified deck package: %s (%s)\n' "$release" "$archive_hash"
  exit 0
fi

staging="$(ssh "${ssh_options[@]}" "$host" 'mktemp -d /var/tmp/riyun-defense.XXXXXXXX')"
[[ "$staging" =~ ^/var/tmp/riyun-defense\.[a-zA-Z0-9]{8}$ ]]
remote_stage="$staging"
scp "${ssh_options[@]}" -q "$local_stage/deck.tar.gz" "$config" "$host:$remote_stage/"

ssh "${ssh_options[@]}" "$host" "sudo -n bash -s -- '$remote_stage' '$release' '$archive_hash' '$config_hash' '${entry#./}'" <<'REMOTE'
set -Eeuo pipefail
stage=$1 release=$2 archive_hash=$3 config_hash=$4 entry=$5
root=/opt/projects/riyun-defense
target="$root/releases/$release"
projects=/etc/nginx/snippets/win11-home-projects.conf
name=win11-home-riyun-defense.conf
snippet="/etc/nginx/snippets/$name"
include="include $snippet;"

exec 9>/run/lock/aiden-desktop-release.lock
flock -n 9
printf '%s  %s\n%s  %s\n' "$archive_hash" "$stage/deck.tar.gz" "$config_hash" "$stage/$name" | sha256sum -c -

previous="$(readlink "$root/current" || true)"
activated=0
nginx_changed=0
rollback() {
  local status=$?
  if (( status )); then
    if (( activated )); then
      if [[ -n "$previous" ]]; then
        ln -sfn "$previous" "$root/.current.rollback"
        mv -Tf "$root/.current.rollback" "$root/current"
      else
        rm -f -- "$root/current"
      fi
    fi
    if (( nginx_changed )); then
      cp -p "$stage/projects.before" "$projects"
      if [[ -f "$stage/snippet.before" ]]; then
        cp -p "$stage/snippet.before" "$snippet"
      else
        rm -f -- "$snippet"
      fi
    fi
    if (( activated || nginx_changed )); then
      nginx -t && systemctl reload nginx
      echo "Deck activation failed, restored: ${previous:-no previous deck release}" >&2
    fi
  fi
  return "$status"
}
trap rollback EXIT

install -d -m 755 "$root/releases" "$root/shared-assets"
mkdir -m 755 "$target"
tar -xzf "$stage/deck.tar.gz" -C "$target" --no-same-owner --no-same-permissions
find "$target" -type d -exec chmod 755 {} +
find "$target" -type f -exec chmod 644 {} +
cp -an "$target/assets/." "$root/shared-assets/"

if ! cmp -s "$stage/$name" "$snippet" || ! grep -Fxq "$include" "$projects"; then
  cp -p "$projects" "$stage/projects.before"
  if [[ -f "$snippet" ]]; then cp -p "$snippet" "$stage/snippet.before"; fi
  nginx_changed=1
  install -m 644 "$stage/$name" "$snippet.new"
  mv -Tf "$snippet.new" "$snippet"
  if ! grep -Fxq "$include" "$projects"; then
    printf '\n%s\n' "$include" >> "$projects"
  fi
fi
nginx -t
ln -s "$target" "$root/.current-$release"
mv -Tf "$root/.current-$release" "$root/current"
activated=1
systemctl reload nginx

http=(curl -fsS --max-time 12 --retry 2 --resolve studentop.cn:443:127.0.0.1)
url=https://studentop.cn/riyun-defense
# A reload returns before all workers adopt the new route. Wait for the exact
# release even if an old worker still returns HTTP 200 from the site fallback.
for attempt in {1..10}; do
  if "${http[@]}" "$url/" -o "$stage/served.html" && cmp -s "$stage/served.html" "$target/index.html"; then
    break
  fi
  sleep 1
done
cmp "$stage/served.html" "$target/index.html"
"${http[@]}" "$url/$entry" -o "$stage/served.js"
cmp "$stage/served.js" "$target/$entry"
"${http[@]}" -r 0-63 "$url/media/ten-sights.mp4" -o "$stage/served.range"
[[ "$(wc -c < "$stage/served.range")" == 64 ]]
printf 'Deck activated: %s (previous: %s)\n' "$target" "${previous:-none}"
REMOTE
