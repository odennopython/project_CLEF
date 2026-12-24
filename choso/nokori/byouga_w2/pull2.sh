# 本編の変更を stage へ取り込む
cd /tmp/claude-0/s/678062605581/scratchpad/w2; C=/home/user/project_CLEF/choso/game
for f in base/*.js; do b=$(basename $f); cmp -s $f $C/js/$b && continue; git merge-file -p stage/$b $f $C/js/$b > m.js || { echo "ぶつかった $b"; exit 1; }; cp m.js stage/$b; cp $C/js/$b $f; echo "取り込み $b"; done
