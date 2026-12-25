# V42 を本物の今の姿へ戻してから、村の束を入れる
. /home/user/project_CLEF/choso/tools/guard.sh; set -eo pipefail; cd /tmp/claude-0/s/678062605581/scratchpad/tomo; R=/home/user/project_CLEF/choso; guard cp $PWD/V42; cp $R/game/js/*.js V42/game/js/; cp $R/game/js/mech/*.js V42/game/js/mech/; cp $R/game/index.html V42/game/ 2>/dev/null || true; cp $R/tools/fine.py V42/tools/; cp -r $R/design/. V42/design/
while read -r m f; do cp $R/$f V42/$f; done < watasu_mura/moto.txt; while read -r m f g; do cp $R/$f V42/$f; done < watasu_13d/moto.txt; cp $R/game/js/flora.js V42/game/js/
bash watasu_mura/ireru.sh $PWD/V42 2>&1 | tail -9
