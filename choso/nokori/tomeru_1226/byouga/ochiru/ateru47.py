# 地図を、手描きの古地図に替える（docs/62）
import sys,shutil
D=sys.argv[1]
def R(f,L):
    p=D+'/'+f; s=open(p,encoding='utf8').read()
    for q in L:
        a,b=q[0],q[1]; n=q[2] if len(q)>2 else 1
        assert s.count(a)==n,(f,a[:90],s.count(a)); s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
shutil.copy('/tmp/claude-0/s/678062605581/scratchpad/omoi/jimen/map.js',D+'/map.js')
R('game.js',[("import { openMap, meibo } from './map.js';","import { openMap, meibo, junbi } from './map.js';"),
("if (mode === 'play') { KG?.tick(dt, T);","if (mode === 'play') { if (T > 12 && !KB9) { KB9 = 1; junbi(); } KG?.tick(dt, T);"),
("let KB = null;","let KB9 = 0, KB = null;")])
# 前の版で落ちた端末が、軽い画のまま始まり続けていた。数え直す。戻るのも、10分を三度 → 一度で一段
import re
for f in ('engine.js','game.js'):
    p=D+'/'+f; s=open(p,encoding='utf8').read(); assert 'choso.fell2' in s; s=s.replace('choso.fell2','choso.fell3'); open(p,'w',encoding='utf8').write(s)
R('game.js',[("if (n >= 3) { ls('choso.fell3'","if (n >= 1) { ls('choso.fell3'")])
