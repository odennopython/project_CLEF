#!/bin/bash
# 渡し銭の六つ・遠間の根もとの直し を当てる：bash ateru.sh <choso の道>
O=$(cd "$(dirname "$0")"; pwd); C=$(cd "$1" && pwd) || exit 1; [ -f "$C/game/js/game.js" ] || { echo "choso の道でない：$1"; exit 1; }
[ -e "$C/game/js/watashi.js" ] && { echo "もう当たっている（game/js/watashi.js が在る）。何も書いていない"; exit 1; }
(cd "$C" && sha1sum -c "$O/moto.sha" 2>/dev/null | grep -v ': OK$' | sed 's/: .*/：元（c7fb9ce）から変わっている。文が合うかで確かめる/')
python3 "$O/kasane.py" "$C" --tameshi || { echo "何も書いていない"; exit 1; }
python3 "$O/kasane.py" "$C" || exit 1; cp "$O/watashi.js" "$C/game/js/"; cp "$O"/tools/* "$C/tools/"
bash "$C/tools/check_js.sh" "$C/game" && echo "当てた $C。次に：node tools/check_watashi.mjs。push の前に service worker の一覧を更新する"
