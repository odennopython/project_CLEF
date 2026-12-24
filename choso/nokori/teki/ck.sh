#!/bin/bash
cd /home/user/project_CLEF/choso; for c in "$@"; do echo "== $c"; timeout 140 node tools/check_$c.mjs 2>&1 | grep -vE '^(├|┌|└)' | cut -c1-220 | tail -${N:-45}; done
