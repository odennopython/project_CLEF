# 計算を速く（答えは変えない）。見通しの線
import sys,os
D=sys.argv[1]; Q=os.path.dirname(os.path.abspath(__file__))
p=D+'/world.js'; s=open(p,encoding='utf8').read(); a=open(Q+'/ray_mae.txt',encoding='utf8').read(); assert s.count(a)==1
s=s.replace(a,open(Q+'/ray_ima.txt',encoding='utf8').read()+'\n' if not open(Q+'/ray_ima.txt',encoding='utf8').read().endswith('\n') else open(Q+'/ray_ima.txt',encoding='utf8').read()); open(p,'w',encoding='utf8').write(s)
G=D+'/game.js'; g=open(G,encoding='utf8').read()
def r(a,b,n=1):
    global g
    assert g.count(a)==n,(g.count(a),a[:90]); g=g.replace(a,b)
# 拠点 5,600 所の総なめを、近くの所だけに（60m 動くごとに選び直す。答えは同じ）
r("function sitesTick(force) {\n  for (const s of W.sites) {","""const CK = { x: 1e9, z: 0, n: -1, w: null, L: [], I: [] }; // 近くの所。起きる 150m・品 130m に、選び直すまでの 60m を足して余らせる
function chika() { const S9 = W.sites; if (CK.w !== S9 || CK.n !== S9.length || Math.hypot(P.pos.x - CK.x, P.pos.z - CK.z) > 60) { CK.w = S9; CK.n = S9.length; CK.x = P.pos.x; CK.z = P.pos.z; CK.L = []; CK.I = []; for (const s of S9) { const d = Math.hypot(CK.x - s.x, CK.z - s.z); if (d - (s.r ?? 40) < 215) CK.L.push(s); if (d < 195) CK.I.push(s); } } return CK; }
function sitesTick(force) {
  if (live.size) for (const id of [...live.keys()]) { const s = sid9(id); if (s && Math.hypot(P.pos.x - s.x, P.pos.z - s.z) - (s.r ?? 40) > 200) sleepSite(id); }
  for (const s of chika().L) {""")
r("near2.push([d, s]); else if (on && d > 200) sleepSite(s.id); }","near2.push([d, s]); }")
r("const CK = { x: 1e9","const SID = new Map(), sid9 = id => { if (SID.w !== W.sites || SID.n !== W.sites.length) { SID.clear(); SID.w = W.sites; SID.n = W.sites.length; for (const s of W.sites) SID.set(s.id, s); } return SID.get(id); };\nconst CK = { x: 1e9")
r("function itemsTick() { for (const s of W.sites) {","function itemsTick() { for (const k of [...items]) if (k.s9 && Math.hypot(P.pos.x - k.s9.x, P.pos.z - k.s9.z) > 160) { EXT.gear?.hide(k); R.scene.remove(k.o); items.splice(items.indexOf(k), 1); } for (const s of chika().I) { if (!s.items?.length) continue;")
r("const n = { d: it, o }; items.push(n);","const n = { d: it, o, s9: s }; items.push(n);")
# 遅い端末で一コマを二つに割って進める時、視点・景色・画面の文字は後の半分で一度だけ（前は二度作っていた）
r("function step(dt) {\n  T += dt; const rd = dt;","let han = 0, rk9 = 0; // han 1：割った前の半分。2：後の半分\nfunction step(dt) {\n  T += dt; const rd = dt;")
r("KZ.step(rd); camera(Math.max(dt, .004)); W.update(P.pos, R.cam, dt, T);","KZ.step(rd); if (han === 1) rk9 = dt; else { const d9 = han ? dt + rk9 : dt; camera(Math.max(d9, .004)); W.update(P.pos, R.cam, d9, T); }")
L=g.split('\n'); i=next(k for k,l in enumerate(L) if l.startswith("  const nb = mijikaku(near1())")); j=next(k for k,l in enumerate(L) if k>i and l.startswith("  if (mode === 'play') { makeOne(); WS?.tick(dt)")); assert j-i==9,(i,j)
for k in range(i,j): L[k]=L[k].replace('+ rd;','+ rg9;')
L[i:j]=["  if (han !== 1) { const rg9 = han ? rd + rk9 : rd;"]+L[i:j]+["  }"]; g='\n'.join(L)
r("else if (dt > .05) { step(dt / 2); step(dt / 2); } else step(dt);","else if (dt > .05) { han = 1; step(dt / 2); han = 2; step(dt / 2); han = 0; } else step(dt);")
open(G,'w',encoding='utf8').write(g)
# 仕掛けの所の総なめも、近くだけ
M=D+'/mech.js'; m=open(M,encoding='utf8').read()
a="export function awake(all) { sky(); const p = ctx.P.pos; for (const r of recs) {"; assert m.count(a)==1
m=m.replace(a,"const CK = { x: 1e9, z: 0, n: -1, r0: null, L: [] };\nexport function awake(all) { sky(); const p = ctx.P.pos; if (CK.n !== recs.length || CK.r0 !== recs[0] || Math.hypot(p.x - CK.x, p.z - CK.z) > 30) { CK.n = recs.length; CK.r0 = recs[0]; CK.x = p.x; CK.z = p.z; CK.L = recs.filter(r => r.on || Math.hypot(p.x - r.s.x, p.z - r.s.z) < r.R + 35); } for (const r of CK.L) {")
open(M,'w',encoding='utf8').write(m)
