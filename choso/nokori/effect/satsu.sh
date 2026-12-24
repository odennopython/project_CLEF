# 前後を続けて撮る。satsu.sh <場面,…>
cd /tmp/claude-0/s/678062605581/scratchpad/kemuri; export HEAVY_PRI=1 HEAVY_MAX=620; H=/home/user/project_CLEF/choso/tools/heavy.sh
bash $H node jikki_efe.cjs t4/game ga/ato 560 "$1" >> ato.log 2>&1; bash $H node jikki_efe.cjs t5/game ga/mae 560 "$1" >> mae.log 2>&1
