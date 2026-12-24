cd /tmp/claude-0/s/678062605581/scratchpad/w2; H=/home/user/project_CLEF/choso/tools/heavy.sh; export HEAVY_PRI=2 HEAVY_MAX=1500
while pgrep -f "bash hashi.sh" >/dev/null; do sleep 3; done; $H node erabu.cjs $PWD/nk4_kou > erabu_moto.log 2>&1; $H node mushi2.cjs $PWD/fn3t/game > mushi2.log 2>&1; $H node erabu.cjs $PWD/fn3_kou > erabu_ato.log 2>&1; echo OWARI > hashi2.done
