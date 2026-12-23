#!/bin/bash
# HEAVY_PRI=1 は、統合の確認・便の焼き（村の班）・便ごとの審査の撮影（QA 班、合計15分まで）だけに使う。列の先頭に入り、専用の枠3も使う
# 重い処理（Blender・Playwright・音の合成・地形生成・監査）は必ずこれで包む：tools/heavy.sh コマンド…
# 全班合わせて同時に2つ（空きメモリ8GB以上）。空きが 7GB より多く、負荷が 4 より低ければ3つ目も動く。先着順。空くまで待つ（最長60分）。
# 1回の上限は HEAVY_MAX 秒（既定300、最長600。長い仕事は分ける。HEAVY_PRI の時だけ最長なし）
Q=/tmp/choso_q; mkdir -p $Q; T=$Q/${HEAVY_PRI:+0}$(date +%s%N)_$$; : > $T; trap 'rm -f $T' EXIT
M=${HEAVY_MAX:-300}; [ -n "$HEAVY_PRI" ] || { [ "$M" -gt 600 ] && M=600; }
for n in $(seq 1 3600); do
  for f in $Q/*; do kill -0 ${f##*_} 2>/dev/null || rm -f $f; done
  A=$(awk '/MemAvailable/{print $2}' /proc/meminfo); L=$(cut -d. -f1 /proc/loadavg); S="1 2"; ok=
  if [ -n "$HEAVY_PRI" ]; then S="1 2 3"; [ $A -gt 3500000 ] && ok=1; else
    [ $A -gt 8000000 ] && ls $Q | head -2 | grep -q "_$$\$" && ok=1
    [ $A -gt 7000000 ] && [ $L -lt 4 ] && ls $Q | head -1 | grep -q "_$$\$" && { ok=1; S="1 2 4"; }
  fi
  if [ -n "$ok" ]; then for s in $S; do exec 9>/tmp/choso_heavy_$s.lock; if flock -n 9; then rm -f $T; nice -n 5 timeout $M "$@" 9>&-; exit $?; fi; done; fi
  sleep 1 9>&-
done
echo "順番待ちが60分を超えた" >&2; exit 75
