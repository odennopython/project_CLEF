#!/bin/bash
# r36/o：壊れ（始まり・村・石段の角・縄屋根の鐘）→ 品の光 → 新しい画面 → 乳母 → 瓶と石の札（優先2）。以後 浜 → 通し → 干潟 → 父（優先1）
cd /home/user/project_CLEF/choso; S=/tmp/claude-0/s/678062605581/scratchpad/shinsa; K=/tmp/claude-0/s/678062605581/scratchpad
q(){ n=$1; m=$2; shift 2; for i in 1 2 3 4; do HEAVY_PRI=${PR:-1} HEAVY_MAX=$m tools/heavy.sh node "$@" > $S/$n.log 2>&1; e=$?; if grep -q "起動\|^版\|失敗" $S/$n.log; then echo "== $e $(date +%T)" >> $S/$n.log; break; fi; done; }
PR=2; T=tools/review
J="$T/jikki.cjs"
q ko/r36_2 2400 $J $K/r36/o $S/ko/r36_2 --shu 壊 --bun 2 --niho --deguchi --secs 2100 --saki '#-1143.2:1941.2:-2.65:54,oto_b_m3,#-1151:2120:3.14:2'
q ko/r36_1 1600 $J $K/r36/o $S/ko/r36_1 --shu 壊 --bun 1 --niho --deguchi --secs 1300 --saki なし
q ko/pub_2 1600 $J $K/koukai/9b6cccd $S/ko/pub_2 --shu 壊 --bun 2 --niho --deguchi --secs 1300 --saki なし
q sina 800 $T/hikari_shina.cjs $K/r36/o $S/sina
q gamen 900 $T/gamen.cjs $K/r36/o $S/gamen
q hori_e 800 $T/hori_e.cjs $K/r36/o $S/hori_e
q seichou 900 $T/seichou.cjs $K/r36/o $S/seichou
PR=1
q hama 1500 $T/hama10.cjs $K/r36/o $S/hama3
q toshi 1700 $T/michiyuki.cjs $K/r36/o $S/toshi --secs 1500
q hoshi 300 $S/hoshi.cjs $S/k25o
q chichi 500 $T/karte.cjs $S/k25/game $S/chichi --fight --only ⑥戦東 --jikki --secs 400
