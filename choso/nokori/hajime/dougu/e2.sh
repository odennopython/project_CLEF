A=/tmp/claude-0/s/678062605581/scratchpad/ato
for i in shimo_fleet kuro_tatara ashi_miya; do HEAVY_PRI=1 HEAVY_MAX=600 /home/user/project_CLEF/choso/tools/heavy.sh node $A/utsu.cjs $A/game $A/e2 $i >> $A/e2.log 2>&1; done; echo OWARI >> $A/e2.log
