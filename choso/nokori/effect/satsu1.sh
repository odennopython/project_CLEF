# satsu1.sh <ato|mae> <場面,…>
cd /tmp/claude-0/s/678062605581/scratchpad/kemuri; g=t4; [ $1 = mae ] && g=t5; [ $1 = zen ] && g=t7; env ${PRI9:+HEAVY_PRI=1} HEAVY_MAX=${3:-600} bash /home/user/project_CLEF/choso/tools/heavy.sh node jikki_efe.cjs $g/game ga/$1 $((${3:-600}-80)) "$2" >> $1.log 2>&1
