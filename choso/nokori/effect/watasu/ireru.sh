#!/bin/bash
# effect の便を本編へ入れる： BIN=1 bash ireru.sh /home/user/project_CLEF/choso/game
#   BIN=1（先の便）：弾き・崩し・血・土煙・残響・品・小さな水しぶき（arms・engine・game・kizu・kemuri の5本と assets/fx）
#   BIN 無し（全部）：上に加えて、導きの風・火・主の灯・靄・主の水の輪（char・flora・guide・life・lords・shirushi・world）と仕掛けの噴煙（mech/base・mech/burst）
# どれかの元の文が合わなければ、何も書かずに止まる。もう入れた本編へ二度は入れられない（import が二つになる前に止まる）
set -e
G=$(readlink -f "${1:?game の場所}"); H=/tmp/claude-0/s/678062605581/scratchpad/kemuri; [ -e "$G/js/kemuri.js" ] && { echo "もう入っています"; exit 1; }
T=$(mktemp -d); python3 $H/mk_f.py $T $G/js > /dev/null; [ "$BIN" = 1 ] || { python3 $H/mk_s.py $T $G/js > /dev/null; python3 $H/mk_o.py $T $G/js; }
mkdir -p $G/assets/fx; cp $H/fx/{kemuri,honoo,tsuchi,shibuki}.webp $G/assets/fx/; cp -r $T/. $G/js/; (cd $T; find . -name '*.js' | sort | tr '\n' ' '); echo; echo 入れました; rm -rf $T
