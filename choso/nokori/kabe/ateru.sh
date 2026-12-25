#!/bin/bash
# 壁ぎわで固まる敵7種の直しと、目から1.5mまでの物を網目で残さず丸ごと抜く直し：bash ateru.sh <choso の道>
O=$(cd "$(dirname "$0")"; pwd); C=$(cd "$1" && pwd) || exit 1; [ -f "$C/game/js/kara.js" ] || { echo "choso の道でない：$1"; exit 1; }
grep -q "n0 = COMBOS\[k\].reduce" "$C/game/js/lords.js" && { echo "もう当たっている。何も書いていない"; exit 1; }
(cd "$C" && sha1sum -c "$O/moto.sha" 2>/dev/null | grep -v ': OK$' | sed 's/: .*/：元（5f784a7）から変わっている。文が合うかで確かめる/')
python3 "$O/kasane.py" "$C" --tameshi || { echo "何も書いていない"; exit 1; }
python3 "$O/kasane.py" "$C" || exit 1; cp "$O"/tools/* "$C/tools/"
bash "$C/tools/check_js.sh" "$C/game" && echo "当てた $C。次に：node tools/check_kabe.mjs（全種類で約40分）と node tools/check_me.mjs。push の前に service worker の一覧を更新する"
