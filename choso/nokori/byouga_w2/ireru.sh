# 使い方：bash ireru.sh engine world … ：その名だけを本編へ（消す操作はしない）
set -e; W=/tmp/claude-0/s/678062605581/scratchpad/w2; C=/home/user/project_CLEF/choso/game; cd $W; bash pull2.sh; node glcheck.mjs | grep -q "すべて合格" || { echo GLSL不合格; exit 1; }
S=$(date +%H%M%S); T=$W/tame_$S/game; mkdir -p "$T"; cp -r $C/js "$T/js"; for b in "$@"; do cp stage/$b.js "$T/js/$b.js"; done; bash /home/user/project_CLEF/choso/tools/check_js.sh "$T"
D=$W/before_$S; mkdir -p "$D/rigs"; for b in "$@"; do cmp -s base/$b.js $C/js/$b.js || { echo "行き違い $b"; exit 1; }; done; for b in "$@"; do cp $C/js/$b.js "$D/$b.js"; cp stage/$b.js $C/js/$b.js; cp stage/$b.js base/$b.js; done; cd $C/js; for b in "$@"; do md5sum $b.js; done
