#!/bin/bash
# 剣の三段（docs/40-omosa.md）を当てる：bash ateru.sh <choso の道> <kou|otsu>
O=$(cd "$(dirname "$0")"; pwd); C=$(cd "$1" && pwd) || exit 1; K=${2:-kou}; [ -f "$C/game/js/kara.js" ] && [ -f "$O/taba_$K.json" ] || { echo "使い方：bash ateru.sh <choso の道> <kou|otsu>"; exit 1; }
grep -q "mae: M.l1" "$C/game/js/moves.js" && { echo "もう当たっている。何も書いていない"; exit 1; }
[ "$K" = otsu ] && H=".32 .29 .42" || H=".27 .24 .40"
(cd "$C" && sha1sum -c "$O/moto.sha" 2>/dev/null | grep -v ': OK$' | sed 's/: .*/：元から変わっている。文が合うかで確かめる/')
python3 "$O/kasane.py" "$C" $H --tameshi || { echo "何も書いていない"; exit 1; }
python3 "$O/kasane.py" "$C" $H && python3 "$O/sashikomu.py" "$C" "$O/taba_$K.json" || exit 1; cp "$O"/motion/*.py "$C/tools/motion/"; cp "$O"/kensa/*.mjs "$C/tools/"
bash "$C/tools/check_js.sh" "$C/game" && echo "当てた $C（$K）。次に：check_moves・check_fight・check_hajiki。push の前に service worker の一覧を更新する"
