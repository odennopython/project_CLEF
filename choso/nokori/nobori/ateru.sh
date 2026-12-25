#!/bin/bash
# 壁を掴む決まり（docs/33 §19）：bash ateru.sh <choso の道>
O=$(cd "$(dirname "$0")"; pwd); C=$(cd "$1" && pwd) || exit 1; [ -f "$C/game/js/kara.js" ] || { echo "使い方：bash ateru.sh <choso の道>"; exit 1; }
python3 "$O/kasane.py" "$C" || exit 1; cp "$O"/kensa/*.mjs "$C/tools/"; bash "$C/tools/check_js.sh" "$C/game" && echo "当てた。次に：haka_kabe・check_climb_kit・check_climb_world・check_fuchi。push の前に service worker の一覧を更新する"
