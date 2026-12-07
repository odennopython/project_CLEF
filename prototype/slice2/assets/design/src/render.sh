#!/bin/bash
# render.sh：assets/design/*.svg を Chrome で PNG に焼く（大きさは SVG の width/height）
cd "$(dirname "$0")/.."
for f in 94_*.svg; do
  W=$(grep -o 'width="[0-9]*"' "$f" | head -1 | grep -o '[0-9]*'); H=$(grep -o 'height="[0-9]*"' "$f" | head -1 | grep -o '[0-9]*')
  timeout 120 google-chrome --headless=new --no-sandbox --disable-gpu --hide-scrollbars --window-size=$W,$H --screenshot="${f%.svg}.png" "file://$PWD/$f" >/dev/null 2>&1
  echo "$f -> ${f%.svg}.png ($W x $H)"
done
