cd /tmp/claude-0/s/678062605581/scratchpad/w2; for v in A B A B; do [ $v = A ] && S=$PWD/old/js || S=$PWD/stage; PX=b$v STG=$S bash bench4.sh; done > bench4.log 2>&1
STG=$PWD/old/js bash perf4.sh > p4A.log 2>&1; bash perf4.sh > p4B.log 2>&1
