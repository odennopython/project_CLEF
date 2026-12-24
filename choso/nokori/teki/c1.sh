#!/bin/bash
D=/tmp/claude-0/s/678062605581/scratchpad/foes; cd /home/user/project_CLEF/choso; rm -f $D/c_*.log
for c in high moves jobs chichi haha; do node tools/check_$c.mjs 2>&1 | grep -vE '^(├|┌|└)' | cut -c1-230 > $D/c_$c.log; done
