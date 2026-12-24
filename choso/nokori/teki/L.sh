#!/bin/bash
# L.sh 名… ：軽い道で検査を並べて回し、要点だけ出す
cd /home/user/project_CLEF/choso; D=/tmp/claude-0/s/678062605581/scratchpad/foes; for c in "$@"; do (tools/light.sh node tools/check_$c.mjs 2>&1 | grep -vE '^(├|┌|└)' | cut -c1-230 > $D/c_$c.log) & done; wait; for c in "$@"; do echo "== $c"; grep "違反\|合格\|Error\|at .*js:" $D/c_$c.log | head -${N:-14}; done
