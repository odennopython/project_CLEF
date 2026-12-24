#!/bin/bash
# 本編のいまの版（③と②は入っている）に、④（ateru5）だけを重ねた写しを kai4 に作る
cd /tmp/claude-0/s/678062605581/scratchpad/gamen; G=/home/user/project_CLEF/choso/game; rm -rf kai4; mkdir -p kai4/js; python3 ateru5.py $G --write --out=$PWD/kai4 && for f in game gear map; do cp kai4/js/$f.js _g.mjs; node --check _g.mjs && echo よし $f; done; rm -f _g.mjs
