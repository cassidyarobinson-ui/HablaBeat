#!/usr/bin/env bash
# Build the static export for the Capacitor iOS wrap.
# Server-only routes are moved aside for the build then restored.

set -e

cd "$(dirname "$0")/.."

# Routes that can't be statically exported (server APIs, dynamic share targets, etc.)
EXCLUDE_PATHS=(
  "app/page.tsx"   # marketing landing page; replaced by the game below
  "app/api"
  "app/challenge/[id]"
)

BACKUP_ROOT=".mobile-build-backup"

restore() {
  if [ -d "$BACKUP_ROOT" ]; then
    while IFS= read -r line; do
      ORIG_PATH="$line"
      BACKUP_PATH="$BACKUP_ROOT/$ORIG_PATH"
      if [ -e "$BACKUP_PATH" ]; then
        rm -rf "$ORIG_PATH"
        mkdir -p "$(dirname "$ORIG_PATH")"
        mv "$BACKUP_PATH" "$ORIG_PATH"
        echo "[build-ios] Restored $ORIG_PATH"
      fi
    done < "$BACKUP_ROOT/.manifest"
    rm -rf "$BACKUP_ROOT"
  fi
}

trap restore EXIT

mkdir -p "$BACKUP_ROOT"
: > "$BACKUP_ROOT/.manifest"

for ORIG in "${EXCLUDE_PATHS[@]}"; do
  if [ -e "$ORIG" ]; then
    BACKUP_PATH="$BACKUP_ROOT/$ORIG"
    mkdir -p "$(dirname "$BACKUP_PATH")"
    mv "$ORIG" "$BACKUP_PATH"
    echo "$ORIG" >> "$BACKUP_ROOT/.manifest"
    echo "[build-ios] Moved $ORIG aside"
  fi
done

# The app opens straight into the game, so the game becomes the index page.
cp app/play/page.tsx app/page.tsx

node scripts/song-manifest.mjs

echo "[build-ios] Running Next.js static export…"
CAPACITOR_BUILD=true next build

# Keep the app small: only the starter songs ship inside it. Other songs download
# on first tap, videos stream, and website-only files stay on the website.
echo "[build-ios] Trimming files the app doesn't need…"
STARTERS=" $(node -p 'require("./lib/songs/manifest.json").bundled.join(" ")') "
for F in out/audio/song-*.m4a; do
  N="${F##*song-}"; N="${N%.m4a}"
  [[ "$STARTERS" == *" $N "* ]] || rm -f "$F"
done
rm -rf out/videos out/coin-preview.html out/placeholder* out/images/trophy.jpg out/images/trophy.png out/images/super-bunny.gif \
  out/images/super-bunny.png out/images/super-bunny-*.{gif,png,webp,jpg} \
  out/images/luna-dog.png out/images/serape-bg.jpg out/images/americas-map.* out/images/americas-real-map.png
if [ -d out/landing ]; then find out/landing -type f ! -name logo.webp ! -name me-bunny.svg -delete; fi

# Real file sizes: disk blocks would count hundreds of small word clips double, differently on each computer
SIZE_MB=$(node -e 'const f=require("fs"),p=require("path");const s=d=>f.readdirSync(d,{withFileTypes:true}).reduce((n,e)=>n+(e.isDirectory()?s(p.join(d,e.name)):f.statSync(p.join(d,e.name)).size),0);console.log(Math.ceil(s("out")/1048576))')
echo "[build-ios] Web files: ${SIZE_MB} MB"
if [ "$SIZE_MB" -gt "${MAX_APP_MB:-30}" ]; then
  echo "[build-ios] Stopped: that is over the ${MAX_APP_MB:-30} MB limit. Something large slipped in:" >&2
  find out -type f -size +1M -exec du -h {} + | sort -rh | head >&2
  exit 1
fi

perl -pi -e 's#<head>#<head><script src="/check.js"></script>#' out/index.html
echo "[build-ios] Syncing to iOS project…"
npx cap sync ios

echo "[build-ios] Done."
