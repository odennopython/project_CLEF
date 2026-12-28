# 守る釦とジャストガード。武器の技（必殺技）は無くす（docs/59）
import sys; D=sys.argv[1]
def R(f,L):
    s=open(D+'/'+f,encoding='utf8').read()
    for a,b,*n in L: assert s.count(a)==(n[0] if n else 1),(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(D+'/'+f,'w',encoding='utf8').write(s)
R('uke.js',[
("P.uw = T - (P.ukT ?? -9) < .95 && !P.ukOk ? HAJIKU / 2 : HAJIKU;","const t9 = T - (P.ukT ?? -9); P.uw = P.ukOk || t9 > .95 ? HAJIKU : t9 < .40 ? .03 : HAJIKU / 2; /* 連打では弾けない */"),
("export const HAJIKU = .18,","export const HAJIKU = .22,"),
("hold: 0, len: .92, walk: 0,","hold: 0, len: .92, walk: .45,"),
("track: .30, cost: 6, uke: 1 }","track: .30, cost: 3, uke: 1 }"),
("if (!k) return null;\n  if (k === 2 && c.uke && P.t <= P.uw) {","/* ジャストガード：掴みと、輪・落ちる物のほかは、どんな刃も矢も弾ける。受け切れない大技でも、間が合えば弾く */ if (c.uke && P.t <= P.uw && !(sc && (sc.grab || (h === sc.hit2 ? sc.dir2 : sc.dir) === 'b')) && (src || !big)) { P.ukOk = 1; return { k: 'haji', dm: 0, stm: -10 }; } if (!k) return null;\n  if (k === 2 && c.uke && P.t <= P.uw) {"),
])
R('game.js',[
# 釦
("$('bRo').after(b);\n","$('bRo').after(b); { const g = document.createElement('button'); g.className = 'k'; g.id = 'bGu'; g.setAttribute('aria-label', '守る。当たる直前に押すとジャストガード'); g.innerHTML = '<svg viewBox=\"0 0 48 48\"><path d=\"M24 5.2C28.6 8.3 33.7 10 39.6 10.3C40.3 22.8 36.2 34.6 24 43.2C11.8 34.6 7.700 22.800 8.400 10.300C14.300 10 19.400 8.300 24 5.200ZM24 9.300C20.200 11.600 16.200 13 11.900 13.500C12 23.300 15.400 32 24 38.700Z\"/></svg>'; b.after(g); }\n"),
("bLo: [52, 46, 8, 198, 45] };","bGu: [64, 40, 8, 187, 40], bLo: [52, 46, 8, 258, 60] };"),
("'.calm .k{opacity:.72}","'#bSk{display:none!important}#bGu:before{transform:rotate(110deg)}#bGu.ima:after{content:\"\";position:absolute;inset:-9px;border-radius:50%;border:2px solid #f3d58a;animation:guIma .38s ease-out both}@keyframes guIma{0%{opacity:1;transform:scale(1.22)}100%{opacity:0;transform:scale(.96)}}.calm .k{opacity:.72}"),
("btn('bJu', jumpDn);","btn('bJu', jumpDn); btn('bGu', () => { IN.gu = 1; IN.guN = 1; want('guard'); }, () => { IN.gu = 0; });"),
("if (e.code === 'KeyJ') heavyKey(1);","if (e.code === 'KeyJ') heavyKey(1); if (e.code === 'KeyK') { IN.gu = 1; IN.guN = 1; want('guard'); }"),
("ks[e.code] = 0; key();","ks[e.code] = 0; key(); if (e.code === 'KeyK') IN.gu = 0;"),
("const machi = q => ","const machi = q => q.k === 'guard' ? (IN.gu ? 1.2 : .2) : "),
# その場の回避は、後ろへ下がるだけ
("if (!d && P.cn === 'uke' && !free()) return; P.q = null; P.mk = 1; if (!d && O_('uke') === 0 && wetAt(P.pos) < .9 && !tatsu(S, 'nagare')) { kamae(P, T);","P.q = null; P.mk = 1; if (false) { kamae(P, T);"),
("  if (k ? !(P.tao0 > .25) ||","  if (k ? true || !(P.tao0 > .25) ||"),
("  if (!free() && !(q.k === 'atk' && P.c === M.roll && P.t >= .44)) return;","""  if (q.k === 'guard') { // 守る：動きの途中でも、避けられる所からは守れる。押し直した時だけ、弾ける間が開く
    if (P.inAir || P.swim || mount?.riding) { P.q = null; return; } if (!(free() || P.t >= nige(P) || (P.c?.hit && P.t < P.c.hit[0] * .55 && !P.c.heavy) || P.cn === 'uke' || P.cn === 'ukehit' || P.cn === 'haji' && P.t > .12)) return; P.q = null; if (P.stm <= 0) { deny(); return; } if (tatsu(S, 'nagare')) { if (IN.guN) { IN.guN = 0; P.play('back'); P.stm -= P.c.cost; P.stW = .55; } return; } /* 流しの型：防御の代わりに跳び退く */
    if (IN.guN) { kamae(P, T); IN.guN = 0; } else P.uw = 0; const t = lock ?? foes.filter(f => !f.dead && !f.hid && f.aggro && near(P, f) < 9).sort((a, b) => near(P, a) - near(P, b))[0]; if (t) P.face = angTo(P, t); else if (d) P.face = d.a; P.aim = t ?? null; P.mk = 1; P.play('uke'); if (P.uw) P.stm -= P.c.cost; P.stW = Math.max(P.stW ?? 0, .3); A.swing?.(.35, .3); return; }
  if (!free() && !(q.k === 'atk' && (P.c === M.roll && P.t >= .44 || P.cn === 'uke' && P.t > .10))) return;"""),
("  if (P.hold && !IN.atk) P.hold = false;","""  // 押している間は構えを保つ。離せば解く。受けた後・弾いた後も、押したままなら構えへ戻る
  if (P.cn === 'uke') { if (IN.gu && P.t > .42) { P.t = .42; P.stW = Math.max(P.stW ?? 0, .12); if (P.aim?.dead) P.aim = null; if (P.aim) P.turn(angTo(P, P.aim), 9, dt); else if (moveDir()) P.turn(moveDir().a, 5, dt); } else if (!IN.gu && P.t > .24 && P.t < .68) P.t = .68; } else if (IN.gu && !P.q && !P.dead && (P.cn === 'ukehit' && P.t > .22 || P.cn === 'haji' && P.t > .30 || !P.c) && !P.inAir && !P.cl && !P.gl && !P.swim && P.stm > 0 && !IN.atk) { P.q = { k: 'guard', t: T, a: 0, T0: T }; act(); if (P.cn === 'uke') P.t = .10; }
  if (P.hold && !IN.atk) P.hold = false;"""),
# 溜め切っても、技は出ない（重い一撃だけ）
("if (k >= 1 && !O_('kan') && !tatsu(S, 'tame')","if (false && !tatsu(S, 'tame')"),
("if (!O_('kan') && ((S.osh ??= {}).waza ?? 0) < 2 && EXT.arms?.wazaOK?.()) { S.osh.waza = (S.osh.waza ?? 0) + 1; tip('最大まで溜めて攻撃　武器の技', 2.2); }",""),
("src.poise -= src.pz * .6;","src.poise -= src.pz * (src.boss ? .34 : .6);"),
# 教える
("tip('静止して回避　防御\\n直前で防御　弾き', 5)","tip('盾のボタン長押し　防御\\n当たる直前に押す　ジャストガード', 5)"),
("wt(f) < .24 && ukeru(f.c) === 2);","wt(f) < .24 && !f.c?.grab && f.c?.dir !== 'b');"),
("const b = $('bRo'); b.classList.remove('ima');","const b = $('bGu') ?? $('bRo'); b.classList.remove('ima');"),
("'run', 'uke', 'grace']","'run', 'grace']"),
])
R('arms.js',[("if (!e.repeat && e.code === 'KeyK') skill();","")])
R('gear.js',[
(" const q4 = el('h4', '', Y, '技'); el('small', '', q4, `消費 ${s.cost}`); const p4 = el('p', 'n', Y); el('b', '', p4, s.name); el('span', '', p4, s.answer);",""),
("if (!S.tipSk && ","if (false && !S.tipSk && "),
])
