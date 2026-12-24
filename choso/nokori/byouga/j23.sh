cd /tmp/claude-0/s/678062605581/scratchpad/w2/sh; C=/home/user/project_CLEF/choso; H=$C/tools/heavy.sh; export HEAVY_PRI=2 HEAVY_MAX=1500; Q=/tmp/claude-0/s/678062605581/scratchpad/koukai/2b25efe; O=$PWD/k15; M=$C/tools/check_murasaki.cjs
$H node ../../au29/maku8.cjs $O > k15_wa1.log 2>&1; $H node ../../au29/maku8.cjs $Q > q15_wa1.log 2>&1
KANE=hama $H node $M $O $PWD/t/mu15 > mu15_hama.log 2>&1
$H node $C/tools/mem3.cjs $O $Q > k15_mem.log 2>&1
$H node ../../au29/maku8.cjs $Q > q15_wa2.log 2>&1; $H node ../../au29/maku8.cjs $O > k15_wa2.log 2>&1
SEC=40 OMOSA= $H node men2.cjs $PWD/h15/game 30 oto_b_n_shipyard h15 > m2_h15.log 2>&1
KANE=1-3 $H node $M $O $PWD/t/mu15 > mu15_13.log 2>&1
$H xvfb-run -a /usr/bin/python3.12 $C/tools/check_webkit.py $O 75 8653 > k15_webkit.log 2>&1
$H node $C/tools/check_atoyomi.cjs $O > k15_ato.log 2>&1
$H node chikaku.cjs $PWD/k15 kuro_bell_kama,shima_2,oto_b_w5 > chikaku.log 2>&1
KANE=hama NOASTC=1 $H node $M $PWD/k8 $PWD/t/muno8 > muno8.log 2>&1; echo OWARI > j23.done
