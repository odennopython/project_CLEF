#!/bin/bash
# 見殺しの神だけを、作り替える前の体へ戻す（docs/98）。ほかの主・殻から出る人・式・動きは触らない。元へ：git checkout -- した所を戻すだけ
set -e; cd "$(dirname "$0")/../.."; A=shisan/assets/kami; M=bb74cf38~1
for f in yo/tk_kami w/kouhai9 w/te_hira w/te_kobushi w/te_yubi; do git checkout $M -- $A/$f.bin $A/$f.json; done
python3 - <<'P'
import subprocess
def ed(p,L):
    s=open(p).read()
    for a,b in L: assert s.count(a)==1,(p,s.count(a),a[:60]); s=s.replace(a,b)
    open(p,'w').write(s)
o=subprocess.run(['git','show','bb74cf38~1:./js/tenkuu/kami_nushi.js'],capture_output=True,text=True,check=True).stdout
i=o.index('{ const h9 = f.body.b.head, y9 = f.atY'); e='/* 立った段は、頭を大きく肩へ沈める。首のくびれが見えると人形に見える */'; k=o[i:o.index(e)+len(e)]
ed('js/tenkuu/kami_nushi.js',[("(f.body.yuU = ASI0, kiru)(f, 'tk_kami'","kiru(f, 'tk_kami'"),("if (q.n) f.body.wp(q.n, q.p);  f.rin.rotation.z += dt * .035;","if (q.n) f.body.wp(q.n, q.p); "+k+" f.rin.rotation.z += dt * .035;")])
ed('js/tenkuu/kami_mono.js',[("yo('tk_kami', { p: [.66, .60, .50, 0]","yo('tk_kami', { p: ISHI")])
P
echo 神は前の体
