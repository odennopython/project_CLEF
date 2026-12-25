#!/bin/bash
# 当たりの応え（docs/40 §9）：bash ateru.sh <choso の道>
O=$(cd "$(dirname "$0")"; pwd); C=$(cd "$1" && pwd) || exit 1; [ -f "$C/game/js/kara.js" ] || { echo "使い方：bash ateru.sh <choso の道>"; exit 1; }
(cd "$C" && sha1sum -c "$O/moto.sha" 2>/dev/null | grep -v ': OK$' | sed 's/: .*/：元から変わっている。文が合うかで確かめる/')
python3 "$O/kasane.py" "$C" --tameshi && python3 "$O/kasane.py" "$C" || exit 1; cp "$O"/kensa/*.mjs "$C/tools/"
bash "$C/tools/check_js.sh" "$C/game" && echo "当てた。次に：check_atari・check_fight・check_hajiki・check_laid。push の前に service worker の一覧を更新する"
