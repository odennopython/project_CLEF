#!/bin/bash
# 軽い検査の専用の道：画面（Chromium・WebGL）・Blender・画像の焼きを使わない node / python だけ。同時に2つ、1回120秒、記憶は1.5GBまでを目安に（番地の上限は 24GB。12GB では node が途中で落ちる事があった）
# 使い方：tools/light.sh コマンド…　先に並んだ順（札は /tmp/choso_lq）。LIGHT_PRI=1 は便の公開前の検査だけ（ディレクター）：先頭に入る
ulimit -v 24000000; Q=/tmp/choso_lq; mkdir -p $Q; T=$Q/${LIGHT_PRI:+0}$(date +%s%N)_$$; : > $T; trap 'rm -f $T' EXIT; for n in $(seq 1 900); do for f in $Q/*; do kill -0 ${f##*_} 2>/dev/null || rm -f $f; done; if ls $Q | head -2 | grep -q "_$$\$"; then for s in 1 2; do exec 8>/tmp/choso_light_$s.lock; if flock -n 8; then rm -f $T; nice -n 8 timeout 120 "$@" 8>&-; exit $?; fi; done; fi; sleep 1 8>&-; done; echo "軽い道の順番待ちが長すぎた" >&2; exit 75
