#!/bin/bash
S=/tmp/claude-0/s/678062605581/scratchpad/shinsa; cd /home/user/project_CLEF/choso
( flock 8; head -1 $S/jobs > $S/cur.$$; sed -i 1d $S/jobs ) 8>$S/jobs.lock
c=$(cat $S/cur.$$); rm -f $S/cur.$$; [ -n "$c" ] || exit 0; echo "$(date +%T) $c" >> $S/run.log; eval "$c" >> $S/run.log 2>&1; echo "$(date +%T) 終$?" >> $S/run.log
