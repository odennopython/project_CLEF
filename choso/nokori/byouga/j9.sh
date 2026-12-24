cd /tmp/claude-0/s/678062605581/scratchpad/w2/sh; H=/home/user/project_CLEF/choso/tools/heavy.sh; export HEAVY_PRI=2 HEAVY_MAX=500
while pgrep -f "^bash j8.sh" >/dev/null; do sleep 3; done
$H node ato_akari.cjs $PWD/b5/game mae > ak_mae.log 2>&1; $H node ato_akari.cjs $PWD/a5/game ato > ak_ato.log 2>&1; $H node yori.cjs $PWD/h2/game mae > y_mae.log 2>&1; $H node yori.cjs $PWD/d2/game ato > y_ato.log 2>&1; echo OWARI > j9.done
