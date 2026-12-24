cd /tmp/claude-0/s/678062605581/scratchpad/w2; echo START; [ -n "$PRE" ] && bash $PRE.sh; [ -n "$PACK" ] && bash pack.sh && tail -n 5 pack.log
for t in $TASKS; do echo "== $t"; bash $t.sh; done; echo DONE
