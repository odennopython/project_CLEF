#!/bin/bash
# 重い処理（Blender・Playwright・音の合成・地形生成・監査）は必ずこれで包む：tools/heavy.sh コマンド…（画面を使わない軽い検査は tools/light.sh）
# 枠1・2＝普通の列（先着順、空きメモリ5GB以上）。枠3＝HEAVY_PRI=1 専用（便の焼き・便の審査・許しを得た統合の確認だけ）。優先は普通の列を止めない。
# HEAVY_PRI=2 は便の焼きとその試験だけ（村の班とディレクター）：優先の中でも先頭に入り、空いていれば枠1・2も使う
# ★札の頭の 0 の数は変えない（優先1を 00 で始まる名にすると、自分の番が永久に来ず、後ろの優先2も全部止まる。2026-12-25 に20分止めた）。優先を上げたい時は、止めて入れ直す
# 待っている札の番号を変えて前へ出してよい（始まる時に、自分の番号 _PID の札を全部外す）
# 優先2が待つ間は、普通の仕事は新しく始まらない（公開前の点検を追い越さないため）
# 普通の仕事も優先2も待っていない時は、優先1が枠1・2も使う
# 枠3は優先1が待っていれば優先1の物（優先2は枠1・2へ）。優先2が続いても、優先1は枠3で一件ずつ進む
# 大きな焼きは HEAVY_NEED=7 のように要る GB を付ける：待つ間は普通の仕事が新しく始まらず、空き次第すぐ始まる（優先と一緒に使う）
# 1回の上限は HEAVY_MAX 秒（既定300、最長600。優先の時だけ最長なし）。待ちは60分まで
Q=/tmp/choso_q; mkdir -p $Q; X=${HEAVY_PRI:+0}; [ "$HEAVY_PRI" = 2 ] && X=00; T=$Q/$X$(date +%s%N)_$$; : > $T; [ -n "$HEAVY_NEED" ] && [ -n "$HEAVY_PRI" ] && : > /tmp/choso_need_$$; trap 'rm -f $T /tmp/choso_need_$$' EXIT
# 普通の列の先頭。この道具の実体が替わる前から待つ仕事は数えない（それらは順番が来ない）。だからこの道具を直す時は mv で置き替えず、必ず `cat 新しい版 > tools/heavy.sh` で中身だけを書く
first(){ for f in $(ls $Q | grep -v '^0'); do p=${f##*_}; case "$(readlink /proc/$p/fd/255 2>/dev/null)" in *"(deleted)"|"") ;; *) echo $p; return;; esac; done; }
M=${HEAVY_MAX:-300}; [ -n "$HEAVY_PRI" ] || { [ "$M" -gt 600 ] && M=600; }
for n in $(seq 1 3600); do
  for f in $Q/*; do kill -0 ${f##*_} 2>/dev/null || rm -f $f; done; for f in /tmp/choso_need_*; do [ -e "$f" ] && { kill -0 ${f##*_} 2>/dev/null || rm -f $f; }; done
  A=$(awk '/MemAvailable/{print $2}' /proc/meminfo); ok=; S=
  if [ -n "$HEAVY_PRI" ]; then W=${HEAVY_NEED:-4}; ls $Q | grep "^$X" | grep -v "^${X}0*$" | { [ "$X" = 0 ] && grep -v '^00' || cat; } | head -1 | grep -q "_$$\$" && [ $A -gt $((W*1000000)) ] && { ok=1; S=3; [ "$X" = 0 ] && ! ls $Q | grep -q '^00' && ! ls $Q | grep -qv '^0' && S="3 1 2"; [ "$HEAVY_PRI" = 2 ] && { S="1 2 3"; ls $Q | grep -q '^01' && S="1 2"; }; }
  elif ! ls /tmp/choso_need_* >/dev/null 2>&1 && ! ls $Q | grep -q '^00'; then [ $A -gt 5000000 ] && [ "$(first)" = "$$" ] && { ok=1; S="1 2"; }; fi
  if [ -n "$ok" ]; then for s in $S; do exec 9>/tmp/choso_heavy_$s.lock; if flock -n 9; then rm -f $T $Q/*_$$ /tmp/choso_need_$$; nice -n 5 timeout $M "$@" 9>&-; exit $?; fi; done; fi
  sleep 1 9>&-
done
echo "順番待ちが60分を超えた" >&2; exit 75
