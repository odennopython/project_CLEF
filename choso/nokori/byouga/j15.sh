cd /tmp/claude-0/s/678062605581/scratchpad/w2/sh; C=/home/user/project_CLEF/choso; H=$C/tools/heavy.sh; export HEAVY_PRI=2 HEAVY_MAX=1500; Q=/tmp/claude-0/s/678062605581/scratchpad/koukai/11a2b29; O=$PWD/k10
while pgrep -f "^bash j14.sh" >/dev/null; do sleep 3; done
NOASTC=1 $H node $C/tools/check_murasaki.cjs $O $PWD/t/muno > muno.log 2>&1
SEC=40 MADE=1 OMOSA=moto $H node men2.cjs $PWD/h10/game 30 x h10 > m2_h10.log 2>&1
$H node $C/tools/mem3.cjs $O $Q > k10_mem.log 2>&1
$H node ../../au29/maku8.cjs $O > k10_wa.log 2>&1; $H node ../../au29/maku8.cjs $Q > q10_wa.log 2>&1
$H node $C/tools/check_atoyomi.cjs $O > k10_ato.log 2>&1;  $H xvfb-run -a /usr/bin/python3.12 $C/tools/check_webkit.py $O 75 8653 > k10_webkit.log 2>&1; echo OWARI > j15.done
