cd /tmp/claude-0/s/678062605581/scratchpad/w2/sh; H=/home/user/project_CLEF/choso/tools/heavy.sh; export HEAVY_PRI=2 HEAVY_MAX=1200
while pgrep -f "^bash j3.sh" >/dev/null; do sleep 3; done
$H node yori.cjs $PWD/h2/game mae > y_mae.log 2>&1; $H node yori.cjs $PWD/d2/game ato > y_ato.log 2>&1; echo OWARI > j4.done
