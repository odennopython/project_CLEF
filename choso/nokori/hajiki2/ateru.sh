#!/bin/bash
# 打たれた音・止めの重さ・弾かれの火花・足の跳びを当てる：bash ateru.sh <choso の道>
O=$(cd "$(dirname "$0")"; pwd); C=$(cd "$1" && pwd) || exit 1; [ -f "$C/game/js/kara.js" ] || { echo "choso の道でない：$1"; exit 1; }
grep -q "const uchi =" "$C/game/js/game.js" && { echo "もう当たっている。何も書いていない"; exit 1; }
grep -q "const USUI" "$C/game/js/kara.js" || { echo "先に一つ目（弾かれ。3afa206）が要る。何も書いていない"; exit 1; }
(cd "$C" && sha1sum -c "$O/moto.sha" 2>/dev/null | grep -v ': OK$' | sed 's/: .*/：元（5efe569）から変わっている。文が合うかで確かめる/')
python3 "$O/kasane.py" "$C" --tameshi "${@:2}" || { echo "何も書いていない"; exit 1; }
python3 "$O/kasane.py" "$C" "${@:2}" || exit 1; cp "$O"/tools/* "$C/tools/"
bash "$C/tools/check_js.sh" "$C/game" && echo "当てた $C。次に：node tools/check_hajiki.mjs。push の前に service worker の一覧を更新する"
