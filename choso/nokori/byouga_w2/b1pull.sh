cd /tmp/claude-0/s/678062605581/scratchpad/w2; L=/home/user/project_CLEF/choso/game/js
for b in world engine; do cmp -s b1base/$b.js $L/$b.js && continue; git merge-file -p b1/$b.js b1base/$b.js $L/$b.js > b1/m.js || { echo "ぶつかった b1 $b"; exit 1; }; cp b1/m.js b1/$b.js; cp $L/$b.js b1base/$b.js; echo "b1 取り込み $b"; done
