# 組んで、撮影の部屋を開き直す：bash kumi.sh x,z
cd /tmp/claude-0/s/678062605581/scratchpad/omoi; pkill -f sv9c.cjs; rm -f sv9.txt tsu.txt; bash tsukuru.sh > tsu.txt 2>&1; tail -1 tsu.txt; python3 nana_ireru.py hm > /dev/null; exec node sv9c.cjs ot ${1:-1412,-640} > sv9.txt 2>&1
