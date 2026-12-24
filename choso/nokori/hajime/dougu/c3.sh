A=/tmp/claude-0/s/678062605581/scratchpad/ato
for i in $1; do HEAVY_PRI=1 HEAVY_MAX=600 /home/user/project_CLEF/choso/tools/heavy.sh node $A/utsu2.cjs $A/game $A/e3 $i >> $A/c3.log 2>&1; done; echo OWARI >> $A/c3.log
