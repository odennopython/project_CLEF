#!/bin/bash
# 基準の絵・検査用の絵・密度の案の比較を全部撮り直す。 bash tools/run_all.sh [作業用の出力先]
set -e
cd "$(dirname "$0")/.."
W=${1:-/tmp/lab_work}; mkdir -p "$W/m" "$W/dens"
node tools/shoot.js --out shots                                   # 基準の絵 1280×720
node tools/shoot.js --out shots --tag m --size 844x390@2          # スマホ横（画素比2）
cp shots/[01]*.png "$W/m/"
node tools/shoot.js --out "$W/m" --tag aux --q dbg                # 検査用（日向・距離・発光）
node tools/shoot.js --out "$W/m" --tag np --q nopost              # フィルター落とし（T12）
node tools/shoot.js --out "$W/m" --tag noaa --q "msaa=0&fxaa=0" --shots 1,7
for v in "flat:flat=1&b=0&c=0" "A:b=0&c=0" "B:a=0&c=0" "C:flat=1&b=0&c=1" "ABC:"; do
  node tools/shoot.js --out "$W/dens" --tag "${v%%:*}" --q "${v#*:}" --shots 1,3,5,8
done
python3 tools/measure.py "$W/m" | tee "$W/m/metrics.txt"
cp "$W/m/metrics.json" shots/metrics.json; cp "$W/m/metrics.txt" shots/metrics.txt
python3 tools/sheet.py "$W" shots
