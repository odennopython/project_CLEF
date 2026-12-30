#!/bin/bash
# 下の陸の物の高さを測り直して js/tenkuu/shita_y.js へ書く：shita_taka.sh <hiraku で開いた口>
set -e; H=$(dirname $(readlink -f "$0")); D=$H/../..; T=$(mktemp -d); cp $D/js/tenkuu/{shita,shita_y,kazu}.js $T/; echo '{"type":"module"}' > $T/package.json
A=$(node --input-type=module -e "import {TOKORO} from '$T/shita.js'; console.log(JSON.stringify(TOKORO.map(([,x,z,M])=>[x,z,M.map(m=>[m[1],m[2],Math.max(.6,m[5]??.5)])])))")
node $H/yaru.cjs $H/shita_taka.js $1 "$A" | python3 -I -c "
import sys,json
t=sys.stdin.read().strip()
if t[0]=='\"': t=json.loads(t)
json.loads(t); open('$D/js/tenkuu/shita_y.js','w').write('// 下の陸の物の足もとの高さ（shita.js の TOKORO と同じ並び）。katachi/tenkuu/shita_taka.sh が測って書く\nexport const SHITA_Y = '+t+';\n')"
