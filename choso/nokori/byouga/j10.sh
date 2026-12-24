cd /tmp/claude-0/s/678062605581/scratchpad/w2/sh; C=/home/user/project_CLEF/choso; H=$C/tools/heavy.sh; export HEAVY_PRI=2 HEAVY_MAX=700; Q=/tmp/claude-0/s/678062605581/scratchpad/koukai/11a2b29; O=$PWD/k8
for i in 1 2; do $H node tatsu.cjs shimo_hogura shimo_taki,sake_hikari $O $Q > ta$i.log 2>&1; done
SEC=40 MADE=1 OMOSA=moto $H node men2.cjs $PWD/h8/game 30 x h8 > m2_h8.log 2>&1
$H node $C/tools/check_atoyomi.cjs $O > k8_ato.log 2>&1;  $H xvfb-run -a /usr/bin/python3.12 $C/tools/check_webkit.py $O 75 8652 > k8_webkit.log 2>&1
$H node $C/tools/mem3.cjs $O $Q > k8_mem.log 2>&1; echo OWARI > j10.done
