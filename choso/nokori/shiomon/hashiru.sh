cd /tmp/claude-0/s/678062605581/scratchpad/tomo;export PY=/tmp/claude-0/s/678062605581/scratchpad/ven/bin/python;set -e
if [ "$1" = yaku ]; then $PY T15/tools/eco.py --root $PWD/T15 | tail -1;(cd T15&&bash tools/load_pack.sh $PWD/game)|tail -2;cp /home/user/project_CLEF/choso/game/assets/env.json T15/game/assets/env.json;(cd T15&&node tools/load_fuda.mjs game --kaku)|tail -1;fi
mkdir -p shiomon/ga;node shiomon/toru.cjs $PWD/T15/game shiomon/ga/$2 shiomon/views.json $3
