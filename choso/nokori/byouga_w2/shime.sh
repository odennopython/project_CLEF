cd /tmp/claude-0/s/678062605581/scratchpad/w2; K=$1
HEAVY_PRI=2 HEAVY_MAX=600 /home/user/project_CLEF/choso/tools/heavy.sh node mem2.cjs /home/user/project_CLEF/choso/game /tmp/claude-0/s/678062605581/scratchpad/w2/$K/game /home/user/project_CLEF/choso/game /tmp/claude-0/s/678062605581/scratchpad/w2/$K/game > s_mem_$K.log 2>&1
HEAVY_PRI=2 HEAVY_MAX=700 /home/user/project_CLEF/choso/tools/heavy.sh bash kyu.sh $K > s_kyu_$K.log 2>&1
HEAVY_PRI=2 HEAVY_MAX=600 /home/user/project_CLEF/choso/tools/heavy.sh bash hon.sh $K 2 > s_2_$K.log 2>&1
HEAVY_PRI=2 HEAVY_MAX=600 /home/user/project_CLEF/choso/tools/heavy.sh bash hon.sh $K 3 > s_3_$K.log 2>&1
