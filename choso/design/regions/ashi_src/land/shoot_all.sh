#!/bin/bash
# 一回60秒以内に分けて、撮れていない番号から続ける。 shoot_all.sh a|m
cd "$(dirname "$0")"; S=../snap; O=${OUT:-/tmp/claude-0/s/678062605581/scratchpad/ashi/shot/}; mkdir -p $O; N=$(node -p "require('./views_$1.json').length")
for t in $(seq 1 14); do n=$(ls $O$1_*.jpg 2>/dev/null | wc -l); [ $n -ge $N ] && break; HEAVY_MAX=90 /home/user/project_CLEF/choso/tools/heavy.sh node shoot.cjs $S $O$1 views_$1.json 0 50 2>&1 | grep -v GPU; done; echo "$1 済 $(ls $O$1_*.jpg | wc -l)/$N"
