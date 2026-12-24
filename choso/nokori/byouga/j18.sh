cd /tmp/claude-0/s/678062605581/scratchpad/w2/sh; C=/home/user/project_CLEF/choso; H=$C/tools/heavy.sh; export HEAVY_PRI=2 HEAVY_MAX=1500; Q=/tmp/claude-0/s/678062605581/scratchpad/koukai/2b25efe; O=$PWD/k11; M=$C/tools/check_murasaki.cjs
while pgrep -f "^node .*check_murasaki.cjs" >/dev/null; do sleep 3; done
KANE=6-9 $H node $M $O $PWD/t/mu11 > mu11_69.log 2>&1
$H node $C/tools/mem3.cjs $O $Q > k11_mem.log 2>&1
$H node ../../au29/maku8.cjs $O > k11_wa.log 2>&1; $H node ../../au29/maku8.cjs $Q > q11_wa.log 2>&1
SEC=40 MADE=1 OMOSA=moto $H node men2.cjs $PWD/h11/game 30 x h11 > m2_h11.log 2>&1
$H node $C/tools/check_atoyomi.cjs $O > k11_ato.log 2>&1;  $H xvfb-run -a /usr/bin/python3.12 $C/tools/check_webkit.py $O 75 8653 > k11_webkit.log 2>&1
KANE=hama $H node $M $O $PWD/t/mu11 > mu11_hama.log 2>&1
KANE=hama NOASTC=1 $H node $M /tmp/claude-0/s/678062605581/scratchpad/koukai/6f1eb07 $PWD/t/muno6f > muno6f.log 2>&1; echo OWARI > j18.done
