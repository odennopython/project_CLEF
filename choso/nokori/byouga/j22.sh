cd /tmp/claude-0/s/678062605581/scratchpad/w2/sh; C=/home/user/project_CLEF/choso; H=$C/tools/heavy.sh; export HEAVY_PRI=2 HEAVY_MAX=1500; Q=/tmp/claude-0/s/678062605581/scratchpad/koukai/2b25efe; O=$PWD/k14; M=$C/tools/check_murasaki.cjs
$H node dai.cjs 5 $O $Q > dai.log 2>&1
$H node ../../au29/maku8.cjs $Q > q14_wa1.log 2>&1; $H node ../../au29/maku8.cjs $O > k14_wa1.log 2>&1
$H node ../../au29/maku8.cjs $O > k14_wa2.log 2>&1; $H node ../../au29/maku8.cjs $Q > q14_wa2.log 2>&1
SEC=40 OMOSA= $H node men2.cjs $PWD/h14/game 30 oto_b_n_shipyard h14 > m2_h14.log 2>&1
$H node $C/tools/mem3.cjs $O $Q > k14_mem.log 2>&1
$H xvfb-run -a /usr/bin/python3.12 $C/tools/check_webkit.py $O 75 8653 > k14_webkit.log 2>&1
KANE=hama $H node $M $O $PWD/t/mu14 > mu14_hama.log 2>&1
KANE=1-3 $H node $M $O $PWD/t/mu14 > mu14_13.log 2>&1
$H node $C/tools/check_atoyomi.cjs $O > k14_ato.log 2>&1
KANE=4 $H node $M $Q $PWD/t/muq > muq_4.log 2>&1
KANE=hama NOASTC=1 $H node $M /tmp/claude-0/s/678062605581/scratchpad/koukai/6f1eb07 $PWD/t/muno6f > muno6f.log 2>&1; echo OWARI > j22.done
