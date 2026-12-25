S=/tmp/claude-0/s/678062605581/scratchpad/tomo; cd /home/user/project_CLEF/choso; export HEAVY_PRI=1 HEAVY_MAX=600; H=tools/heavy.sh; T="node $S/shiomon/toru3.cjs $S/V42/game"
HEAVY_PRI=2 $H bash $S/saka/tameshi.sh > $S/saka/tameshi.txt 2>&1 || exit 1
for k in 7 8; do $H $T $S/saka/ga/at3 $S/saka/v.json $k > $S/saka/k6_$k.txt 2>&1; done
$H node $S/shiomon/toru3.cjs $PWD/game $S/saka/ga/ima $S/saka/v.json 8 > $S/saka/k6_m8.txt 2>&1
