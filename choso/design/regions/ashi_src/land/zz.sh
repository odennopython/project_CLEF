#!/bin/bash
cd "$(dirname "$0")"; rm -f wk3.log ct.log; HEAVY_MAX=900 /home/user/project_CLEF/choso/tools/heavy.sh ./pack.sh > pack.log 2>&1; HEAVY_MAX=300 /home/user/project_CLEF/choso/tools/heavy.sh bash -c "node walk_kuchi.cjs ../snap > wk3.log 2>&1; node climbtest.cjs ../snap > ct.log 2>&1"; cat wk3.log ct.log | cut -c1-220
