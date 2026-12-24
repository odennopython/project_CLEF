# 渡る：新しく立ち上げて3か所、を3回
cd /tmp/claude-0/s/678062605581/scratchpad/w2; export NODE_PATH=/opt/node22/lib/node_modules; for i in 1 2 3; do echo "== $i"; JUN=1 timeout 280 node hairu_na4.cjs $PWD/$1/game $PWD/kyu_$1 | grep -v 中身; done; echo 終わり
