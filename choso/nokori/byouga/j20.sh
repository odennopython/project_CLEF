cd /tmp/claude-0/s/678062605581/scratchpad/w2/sh; export HEAVY_PRI=2 HEAVY_MAX=1200
while pgrep -f "^bash j18.sh" >/dev/null; do sleep 3; done
/home/user/project_CLEF/choso/tools/heavy.sh node dai.cjs 5 $PWD/k11 /tmp/claude-0/s/678062605581/scratchpad/koukai/2b25efe > dai.log 2>&1; echo OWARI > j20.done
