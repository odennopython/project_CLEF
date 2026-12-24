cd /tmp/claude-0/s/678062605581/scratchpad/w2/sh; C=/home/user/project_CLEF/choso; export HEAVY_PRI=2 HEAVY_MAX=1200
while pgrep -f "^bash j16.sh" >/dev/null; do sleep 3; done
KANE=hama NOASTC=1 $C/tools/heavy.sh node $C/tools/check_murasaki.cjs /tmp/claude-0/s/678062605581/scratchpad/koukai/6f1eb07 $PWD/t/muno6f > muno6f.log 2>&1; echo OWARI > j17.done
