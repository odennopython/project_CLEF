#!/bin/bash
# 重い処理（Blender・Playwright・音の合成・地形生成・監査）は必ずこれで包む：tools/heavy.sh コマンド…
# 全班合わせて同時に3つまで。先着順。空くまで待つ（最長20分）。1回の上限は HEAVY_MAX 秒（既定300）。
Q=/tmp/choso_q; mkdir -p $Q; T=$Q/$(date +%s%N)_$$; : > $T; trap 'rm -f $T' EXIT
for n in $(seq 1 1200); do
  for f in $Q/*; do kill -0 ${f##*_} 2>/dev/null || rm -f $f; done
  if ls $Q | head -3 | grep -q "_$$\$"; then for s in 1 2 3; do exec 9>/tmp/choso_heavy_$s.lock; if flock -n 9; then rm -f $T; nice -n 5 timeout ${HEAVY_MAX:-300} "$@" 9>&-; exit $?; fi; done; fi
  sleep 1 9>&-
done
echo "順番待ちが20分を超えた" >&2; exit 75
