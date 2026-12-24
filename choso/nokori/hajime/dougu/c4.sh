A=/tmp/claude-0/s/678062605581/scratchpad/ato; K=$A/kou2/choso; V=/home/user/project_CLEF/choso/tools/heavy.sh
HEAVY_PRI=1 HEAVY_MAX=1200 $V node $K/tools/check_ato.cjs $K/game > $A/c4.log 2>&1; echo OWARI >> $A/c4.log
for i in shimo_fleet shio_lighthouse kuro_tatara sake_tei ashi_miya oto_naien shima_cathedral; do HEAVY_PRI=1 HEAVY_MAX=600 $V node $A/utsu2.cjs $K/game $A/e4 $i >> $A/c5.log 2>&1; done; echo OWARI >> $A/c5.log
