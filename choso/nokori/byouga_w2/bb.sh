cd /tmp/claude-0/s/678062605581/scratchpad/w2; C=/home/user/project_CLEF/choso; PY=/tmp/claude-0/s/678062605581/scratchpad/ven/bin/python
$PY $C/tools/pack_kit.py --out $PWD/wc | tail -1; $PY $C/tools/pack_world.py --rect -1300,1750,-1030,2060 --out $PWD/wc 2>&1 | grep "貼る\|崖の候補\|rror\|細かい地面 "
