S=/tmp/claude-0/s/678062605581/scratchpad/tomo; cd /home/user/project_CLEF/choso; unset HEAVY_PRI; export HEAVY_MAX=600
tools/heavy.sh node $S/teiboku/toru.cjs $S/T21/game $S/teiboku/ato $S/teiboku/v.json - $S/teiboku/js/flora.js > $S/teiboku/log_ato.txt 2>&1
tools/heavy.sh node $S/teiboku/toru.cjs $S/T21/game $S/teiboku/mae $S/teiboku/v.json - $S/teiboku/flora_mae.js > $S/teiboku/log_mae.txt 2>&1
