cd /tmp/claude-0/s/678062605581/scratchpad/omoi; K=($(grep -oE "^  hs_[a-z]+" js_t/heishu.js | tr -d ' ')); G=($(grep -oE "^  gm_[a-z]+" js_t/heishu.js | tr -d ' ')); j(){ local IFS=,; echo "$*"; }
r(){ timeout 400 node narabi.cjs ot2 x -1070,1600 $1 kansa/$2.jpg; }
r $(j ${K[@]:0:6}) n1; r $(j ${K[@]:6:6}) n2; r $(j ${K[@]:12:6}) n3; r $(j ${G[@]:0:4}) n4; r $(j ${G[@]:4:4}) n5; echo OWARI
