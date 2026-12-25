#!/bin/bash
# 住人の体当たり（docs/40 §8-3）：bash ateru.sh <choso の道>
O=$(cd "$(dirname "$0")"; pwd); C=$(cd "$1" && pwd) || exit 1; [ -f "$C/game/js/kara.js" ] || { echo "使い方：bash ateru.sh <choso の道>"; exit 1; }
python3 "$O/kasane.py" "$C" || exit 1; cp "$O"/check_taiatari.mjs "$C/tools/"; bash "$C/tools/check_js.sh" "$C/game" && echo "当てた。次に：check_taiatari・check_fight resident。push の前に service worker の一覧を更新する"
