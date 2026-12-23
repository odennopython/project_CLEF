#!/bin/bash
# 重い処理（Blender・Playwright・音の合成・地形生成）は必ずこれで包む：tools/heavy.sh コマンド…
# 全班合わせて同時に2つまで。空くまで待つ。
for n in $(seq 1 600); do for s in 1 2; do exec 9>/tmp/choso_heavy_$s.lock; if flock -n 9; then nice -n 5 timeout ${HEAVY_MAX:-300} "$@"; exit $?; fi; done; sleep 1; done
echo "順番待ちが10分を超えた" >&2; exit 75
