#!/bin/bash
# 軽い検査の専用の道：画面（Chromium・WebGL）・Blender・画像の焼きを使わない node / python だけ。同時に2つ、1回120秒、記憶は1.5GBまで
# 使い方：tools/light.sh コマンド…
ulimit -v 12000000; for n in $(seq 1 600); do for s in 1 2; do exec 8>/tmp/choso_light_$s.lock; if flock -n 8; then nice -n 8 timeout 120 "$@" 8>&-; exit $?; fi; done; sleep 1; done; echo "軽い道の順番待ちが10分を超えた" >&2; exit 75
