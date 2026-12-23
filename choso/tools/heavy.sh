#!/bin/bash
# HEAVY_PRI=1 は統合の確認だけに使う（ディレクター専用。列の先頭に入り、専用の3つ目の枠も使う）
# 重い処理（Blender・Playwright・音の合成・地形生成・監査）は必ずこれで包む：tools/heavy.sh コマンド…
# 全班合わせて同時に2つまで、空きメモリ8GB以上の時だけ。先着順。空くまで待つ（最長20分）。1回の上限は HEAVY_MAX 秒（既定300）。
Q=/tmp/choso_q; mkdir -p $Q; T=$Q/${HEAVY_PRI:+0}$(date +%s%N)_$$; : > $T; trap 'rm -f $T' EXIT
for n in $(seq 1 1200); do
  for f in $Q/*; do kill -0 ${f##*_} 2>/dev/null || rm -f $f; done
  if [ $(awk '/MemAvailable/{print $2}' /proc/meminfo) -gt $([ -n "$HEAVY_PRI" ] && echo 3500000 || echo 8000000) ] && { [ -n "$HEAVY_PRI" ] || ls $Q | head -2 | grep -q "_$$\$"; }; then for s in 1 2 ${HEAVY_PRI:+3}; do exec 9>/tmp/choso_heavy_$s.lock; if flock -n 9; then rm -f $T; nice -n 5 timeout ${HEAVY_MAX:-300} "$@" 9>&-; exit $?; fi; done; fi
  sleep 1 9>&-
done
echo "順番待ちが20分を超えた" >&2; exit 75
