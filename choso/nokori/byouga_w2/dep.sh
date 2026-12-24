# 本番の版と突き合わせて入れる
cd /tmp/claude-0/s/678062605581/scratchpad/w2; C=/home/user/project_CLEF/choso
for f in base/*.js; do b=$(basename $f); if ! cmp -s $f $C/game/js/$b; then git merge-file -p stage/$b $f $C/game/js/$b > m.js || { echo "ぶつかった $b"; exit 1; }; cp m.js stage/$b; cp $C/game/js/$b $f; echo "取り込み $b"; fi; done
[ "$1" = pull ] && exit 0
node glcheck.mjs | tail -2 | grep -q 合格$ || { node glcheck.mjs | tail -5; }; cp stage/*.js lint/; npx --no-install eslint -c eslint.config.mjs lint 2>&1 | grep -B3 " error "
node glcheck.mjs | grep -q "すべて合格" || exit 1
for n in crowd.js rock.js; do [ -f base/$n ] || { cp stage/$n $C/game/js/$n; cp stage/$n base/$n; echo "新しく入れた $n"; }; done
for b in $(ls base); do cmp -s stage/$b $C/game/js/$b || { cp stage/$b $C/game/js/$b; cp stage/$b base/$b; echo "入れた $b"; }; done
