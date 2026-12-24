#!/bin/bash
# effect の次の束を、先の便（3bf874b）が入った本編へ： bash ireru2.sh /home/user/project_CLEF/choso/game
# どれかの元の文が合わなければ、js は何も書かずに止まる
set -e
G=$(readlink -f "${1:?game の場所}"); H=/tmp/claude-0/s/678062605581/scratchpad/kemuri; [ -e "$G/js/kemuri.js" ] || { echo "先の便がまだ入っていません"; exit 1; }; grep -q "uGa.value; a.set" $G/js/guide.js && { echo "もう入っています"; exit 1; }
T=$(mktemp -d); python3 $H/mk2.py $T $G/js; cp -r $T/. $G/js/; (cd $T; find . -name '*.js' | sort | tr '\n' ' '); echo; echo 入れました; rm -rf $T
