cd /tmp/claude-0/s/678062605581/scratchpad/w2/sh; H=/home/user/project_CLEF/choso/tools/heavy.sh; export HEAVY_PRI=2 HEAVY_MAX=900
while pgrep -f "^bash j23.sh" >/dev/null; do sleep 3; done
$H node yori.cjs $PWD/h16/game mae3 > y_mae3.log 2>&1; $H node yori.cjs $PWD/d16/game ato3 > y_ato3.log 2>&1; echo OWARI > j24.done
