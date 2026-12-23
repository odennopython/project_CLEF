#!/bin/bash
cd "$(dirname "$0")"; . /home/user/project_CLEF/choso/tools/guard.sh || exit 1; guard cp "$(cd ..; pwd)/snap/game" "$(cd ..; pwd)/snap/design"; PY=../../ven/bin/python; $PY boxes.py ../snap && (cd ../snap && ../../ven/bin/python tools/pack_kit.py | tail -1) && $PY patch_copy.py ../snap && node walk_kuchi.cjs ../snap 5 > wk4.log 2>&1
node climbtest.cjs ../snap > ct.log 2>&1
