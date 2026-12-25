set -eo pipefail; bash $1/watasu_13d/ireru.sh $1/V42 2>&1 | tail -6; python3 $1/yuki/js_yuki.py $1/V42/game/js
