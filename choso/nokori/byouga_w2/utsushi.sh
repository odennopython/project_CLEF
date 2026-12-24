# 公開中の本編の js に stage を重ねた、新しい写しを作る（消さない。毎回まだ無い名を渡す）：bash utsushi.sh 新しい名
set -e; N=${1:?新しい名}; W=/tmp/claude-0/s/678062605581/scratchpad/w2; C=/home/user/project_CLEF/choso/game; D=$W/$N/game
[ -e "$W/$N" ] && { echo "もうある：$N"; exit 1; }; mkdir -p "$D"; cp -r $C/js "$D/js"
cd $W/stage; find . -name '*.js' | while read f; do cmp -s $f ../base/$f || cp $f "$D/js/$f"; done
for f in assets index.html vendor manifest.webmanifest; do ln -s $C/$f "$D/$f"; done
cd "$D/js"; find . -name '*.js' | while read f; do cmp -s $C/js/$f $f || echo -n "$f "; done; echo
