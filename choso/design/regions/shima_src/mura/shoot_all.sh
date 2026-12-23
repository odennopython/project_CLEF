#!/bin/bash
# 全部の画を、一回60秒以内に分けて撮る。撮れていない番号から続ける。 OUT=出力の頭 ./shoot_all.sh [views の名]
cd "$(dirname "$0")"; V=${1:-all}; N=$(node -p "require('./views_$V.json').length"); f=0
for ((t=0;t<N*3;t++)); do i=0; while [ $i -lt $N ] && [ -f "$OUT${V}_$(printf %02d $i).jpg" ]; do i=$((i+1)); done; [ $i -ge $N ] && break
  VIEWS=$V FROM=$i SECS=36 HEAVY_MAX=60 ../../../../tools/heavy.sh ./shoot.sh 2>&1 | grep -v "GPU\|^ \|^$"; done; echo "全部済 $i/$N"
