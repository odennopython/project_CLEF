cd /home/user/project_CLEF/choso
export HEAVY_PRI=1
HEAVY_MAX=290 tools/heavy.sh node tools/review/karte.cjs /tmp/claude-0/s/678062605581/scratchpad/shinsa/bin0/choso/game /tmp/claude-0/s/678062605581/scratchpad/shinsa/g0 >> /tmp/claude-0/s/678062605581/scratchpad/shinsa/g0.log 2>&1
HEAVY_MAX=290 tools/heavy.sh node tools/check_stage.cjs /tmp/claude-0/s/678062605581/scratchpad/shinsa/bin0/choso/game --part near --out /tmp/claude-0/s/678062605581/scratchpad/shinsa/m0 >> /tmp/claude-0/s/678062605581/scratchpad/shinsa/near.log 2>&1
HEAVY_MAX=200 tools/heavy.sh node tools/review/karte.cjs /tmp/claude-0/s/678062605581/scratchpad/shinsa/bin0/choso/game /tmp/claude-0/s/678062605581/scratchpad/shinsa/g0 --seq >> /tmp/claude-0/s/678062605581/scratchpad/shinsa/g0.log 2>&1
HEAVY_MAX=290 tools/heavy.sh node tools/review/karte.cjs /tmp/claude-0/s/678062605581/scratchpad/shinsa/bin0/choso/game /tmp/claude-0/s/678062605581/scratchpad/shinsa/g0 >> /tmp/claude-0/s/678062605581/scratchpad/shinsa/g0.log 2>&1
