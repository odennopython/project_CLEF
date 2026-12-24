cd /tmp/claude-0/s/678062605581/scratchpad/w2/sh; C=/home/user/project_CLEF/choso; H=$C/tools/heavy.sh; export HEAVY_PRI=2 HEAVY_MAX=900; Q=/tmp/claude-0/s/678062605581/scratchpad/koukai/b3b8777; O=$PWD/k4
while pgrep -f "^bash j6.sh" >/dev/null; do sleep 2; done
for i in 1 2 3; do $H node $C/tools/mem3.cjs $O $Q > k4_mem$i.log 2>&1; [ $i = 1 ] && $H xvfb-run -a /usr/bin/python3.12 $C/tools/check_webkit.py $O 120 8651 > k4_webkit.log 2>&1; $H node ../../au29/maku8.cjs $O > k4_wa$i.log 2>&1; $H node ../../au29/maku8.cjs $Q > q_wa$i.log 2>&1; done
$H node $C/tools/check_atoyomi.cjs $O > k4_ato.log 2>&1; echo OWARI > j7.done
