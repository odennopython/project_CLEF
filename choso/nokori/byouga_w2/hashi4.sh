cd /tmp/claude-0/s/678062605581/scratchpad/w2; C=/home/user/project_CLEF/choso; H=$C/tools/heavy.sh; export HEAVY_PRI=2 HEAVY_MAX=2400; Q=/tmp/claude-0/s/678062605581/scratchpad/koukai/6944477; O=$PWD/nk5_kou
SEC=20 KILL=1 $H node toji.cjs $O > toji5.log 2>&1
$H node $C/tools/mem3.cjs $O $Q $O $Q $O $Q > nk_mem5.log 2>&1
$H node $C/tools/check_norikae.cjs $Q $O > nk_nori.log 2>&1; echo "終 $?" >> nk_nori.log
$H node $C/tools/check_atoyomi.cjs $O > nk_ato.log 2>&1; echo "終 $?" >> nk_ato.log
echo OWARI > hashi4.done
