S=/tmp/claude-0/s/678062605581/scratchpad/tomo; cd /home/user/project_CLEF/choso; export HEAVY_PRI=1 HEAVY_MAX=900; H=tools/heavy.sh; T="node $S/shiomon/toru3.cjs $S/V42/game"
echo 'set -eo pipefail; bash $1/watasu_13d/ireru.sh $1/V42 2>&1 | tail -6; python3 $1/yuki/js_yuki.py $1/V42/game/js' > $S/saka/i13.sh
HEAVY_PRI=2 HEAVY_MAX=1500 $H bash $S/saka/i13.sh $S > $S/saka/i13.txt 2>&1 || exit 1
for k in 1 2; do $H $T $S/tsuta/ga/at4 $S/tsuta/v_mae.json $k > $S/tsuta/k6_$k.txt 2>&1; done
$H $T $S/yuki/ga/a $S/yuki/v.json 2 > $S/yuki/k6a2.txt 2>&1
$H $T $S/yuki/ga/a $S/yuki/v.json 4 > $S/yuki/k6a.txt 2>&1
$H node $S/shiomon/toru3.cjs $PWD/game $S/yuki/ga/m $S/yuki/v.json 4 > $S/yuki/k6m.txt 2>&1
