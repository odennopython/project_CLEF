# 本番の game に stage を重ねた写し gcopy を作る（中身は繋ぎ、js だけ写す）
cd /tmp/claude-0/s/678062605581/scratchpad/w2; G=/home/user/project_CLEF/choso/game; D=$PWD/${GC:-gc2}; mkdir -p $D; find $D -mindepth 1 -maxdepth 1 -type l -delete; for f in $G/*; do b=$(basename $f); [ $b = js ] || ln -s $f $D/$b; done; mkdir -p $D/js; cp -r $G/js/. $D/js/; cp stage/*.js $D/js/; ls $D | tr '\n' ' '
