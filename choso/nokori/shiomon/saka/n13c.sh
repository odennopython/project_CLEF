. /home/user/project_CLEF/choso/tools/guard.sh; set -eo pipefail; S=/tmp/claude-0/s/678062605581/scratchpad/tomo; cd $S; R=/home/user/project_CLEF/choso; O=$S/watasu_13d; guard cp $S/V42
while read -r m f g; do cp $R/$f V42/$f; done < $O/moto.txt; cp $R/game/js/*.js V42/game/js/; cp $R/game/js/mech/*.js V42/game/js/mech/; cp $R/game/index.html V42/game/; cp $R/tools/*.py $R/tools/*.mjs $R/tools/*.sh V42/tools/
bash $O/ireru.sh $S/V42 2>&1 | tail -4; python3 yuki/js_yuki.py V42/game/js
