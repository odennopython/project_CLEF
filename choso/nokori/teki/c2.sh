#!/bin/bash
D=/tmp/claude-0/s/678062605581/scratchpad/foes; cd /home/user/project_CLEF/choso; for c in fight motion water; do node tools/check_$c.mjs 2>&1 | grep -vE '^(├|┌|└)' | cut -c1-230 > $D/c_$c.log; done
