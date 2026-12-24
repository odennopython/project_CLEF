cd /tmp/claude-0/s/678062605581/scratchpad/w2/sh; C=/home/user/project_CLEF/choso; export HEAVY_PRI=2 HEAVY_MAX=900
while pgrep -f "^bash j18.sh" >/dev/null; do sleep 3; done
KANE=4 $C/tools/heavy.sh node $C/tools/check_murasaki.cjs /tmp/claude-0/s/678062605581/scratchpad/koukai/2b25efe $PWD/t/muq > muq_4.log 2>&1; echo OWARI > j19.done
