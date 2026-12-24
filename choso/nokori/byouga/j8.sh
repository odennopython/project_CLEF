cd /tmp/claude-0/s/678062605581/scratchpad/w2/sh; C=/home/user/project_CLEF/choso; H=$C/tools/heavy.sh; export HEAVY_PRI=2 HEAVY_MAX=900; Q=/tmp/claude-0/s/678062605581/scratchpad/koukai/b3b8777; O=$PWD/k5
for i in 1 2 3; do $H node ../../au29/maku8.cjs $O > k5_wa$i.log 2>&1; $H node ../../au29/maku8.cjs $Q > q5_wa$i.log 2>&1; $H node $C/tools/mem3.cjs $Q > q5_mem$i.log 2>&1;  $H node $C/tools/mem3.cjs $O > k5_mem$i.log 2>&1; done
SEC=20 OMOSA= $H node men2.cjs $PWD/h5/game 30 oto_b_n_shipyard h5 > m2_h5.log 2>&1
$H node $C/tools/check_atoyomi.cjs $O > k5_ato.log 2>&1;  $H xvfb-run -a /usr/bin/python3.12 $C/tools/check_webkit.py $O 90 8652 > k5_webkit.log 2>&1; echo OWARI > j8.done
