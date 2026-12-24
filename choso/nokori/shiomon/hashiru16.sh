cd /tmp/claude-0/s/678062605581/scratchpad/tomo;export PY=/tmp/claude-0/s/678062605581/scratchpad/ven/bin/python;set -e
if [ "$1" = yaku ]; then $PY T16/tools/half_tex.py|tail -1;$PY T16/tools/eco.py --root $PWD/T16 | tail -1;(cd T16&&bash tools/load_pack.sh $PWD/game)|tail -2;fi
mkdir -p shiomon/ga;node shiomon/toru2.cjs $PWD/T16/game shiomon/ga/$2 shiomon/$3 $4
