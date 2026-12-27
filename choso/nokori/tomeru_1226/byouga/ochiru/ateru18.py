# r42j 二：釦を三つに・自動の注視・走り・敵の途切れを埋める。 python3 ateru18.py <js>
import sys
d=sys.argv[1]
def r(fn,L):
    p=d+'/'+fn; s=open(p,encoding='utf8').read()
    for a,b in L:
        if s.count(a)!=1: print('×',fn,s.count(a),a[:100]); continue
        s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
# ---- 2 釦 ----
r('game.js',[
 ("body.fight:not(.nori) #bHo,body:not(.fight) #bSk,body.nori #bSk,body:not(.teki) #bLo{opacity:0!important;","body.zen.fight:not(.nori) #bHo,body.zen:not(.fight) #bSk,body.zen.nori #bSk,body.zen:not(.teki) #bLo,body:not(.zen) #bHo,body:not(.zen) #bSk,body:not(.zen) #bLo,body:not(.zen) #bGe,body:not(.zen):not(.kizu) #bFl{opacity:0!important;"),
 ("// 釦（オーナー、2026-12-27「コマンドはもう少しシンプルに」）：親指の下に、攻撃・回避・跳ぶ・杯の四つ。馬と武器の技は同じ場所に入れ替わりで一つ（平時は馬、戦いの時は技）、注視は敵が近い時だけ","// 釦（オーナー、2026-12-27「コマンドは少なければ少ない方がいいです」）：いつも出るのは、斬る・避ける・跳ぶの三つ。杯は傷ついている時だけ。\n//   武器の技＝溜め切って離す。注視＝自分で付く（miru）。馬＝走り続けると札が出る、避けるで降りる。武具＝鐘のもと。設定「釦の数：全部」（body.zen）で、前の並びに戻る"),
 ("document.body.classList.toggle('nori', !!mount?.riding);","document.body.classList.toggle('nori', !!mount?.riding); document.body.classList.toggle('zen', !!O_('kan')); document.body.classList.toggle('kizu', P.flask > 0 && P.hp < maxHp() * .94 || P.cn === 'drink' || !!P.heal);"),
 ("if (P.t > .16) { swing('hs', 1 + k * .75);","if (P.t > .16) { if (k >= 1 && !O_('kan') && !tatsu(S, 'tame') /* 溜めの構えは、溜め斬りを選んだ者 */ && EXT.arms?.wazaOK?.()) { const c9 = P.c, n9 = P.cn; P.c = null; P.cn = ''; P.hold = 0; if (EXT.arms.skill()) { S.osh && (S.osh.waza = 9); return; } P.c = c9; P.cn = n9; } swing('hs', 1 + k * .75);"),
 ("else if (q.k === 'roll') { if (mount.jump()) P.q = null; }","else if (q.k === 'roll') { P.q = null; callHorse(); } /* 避ける＝離れる：馬からは降りる。跳ぶのは跳ぶ釦 */"),
])
r('arms.js',[("export function skill() {","export const wazaOK = () => { const s = DATA.skill[P().skillOf]; return !!s && P().stm > 0 && st.mana >= s.cost * (1 + stat('manacost')); }; // 溜め切った時に、技が出せるか\nexport function skill() {")])
# 馬：走り続けると札が出る
r('game.js',[("  for (const g of W.gates ?? []) if (!g.done && q(g.x, g.z, 3.2)) return useGate(g);","  for (const g of W.gates ?? []) if (!g.done && q(g.x, g.z, 3.2)) return useGate(g);\n  if (!O_('kan') && T < (P.umaT ?? 0)) return { s: '馬を呼ぶ', f: () => { P.umaT = 0; P.umaN = T + 20; callHorse(); } };"),
])
import shutil,os
H=os.path.dirname(os.path.abspath(__file__)); shutil.copy(H+'/sasurai.js',d+'/sasurai.js')
r('game.js',[
 ("import { step as goStep } from './anim/move.js';","import { step as goStep } from './anim/move.js';\nimport { sasurai, SZ, kumi } from './sasurai.js';"),
 ("['grace', '指の猶予',","['kan', '釦の数', [0, '少ない'], [1, '全部']], ['grace', '指の猶予',"),
 ("g('指', ['btn', 'mirror', 'vis', 'run',","g('指', ['kan', 'btn', 'mirror', 'vis', 'run',"),
 ("function wake(s, now) { const L = [];","function wake(s, now) { kumi(s, W, DAN > 1); const L = [];"),
 # 走り：戦いの外では、棒を倒し切れば走る。息も使わない
 ("if (m2 > r * 1.28) IN.run = 1; else if (m2 < r * (O_('run') ? .5 : .92)) IN.run = 0;","{ const tt = !!P.tt; if (m2 > r * (tt ? 1.28 : .97)) IN.run = 1; else if (m2 < r * (O_('run') ? .5 : tt ? .92 : .70)) IN.run = 0; } /* 戦いの外では、倒し切るだけで走る（別に押し込ませない） */"),
 ("if (run) { P.stm -= 11 * dt * (EXT.gear?.k('runcost') ?? 1); P.stW = .35; if (P.stm <= 0) IN.run = 0; }","if (run && P.tt) { P.stm -= 11 * dt * (EXT.gear?.k('runcost') ?? 1); P.stW = .35; if (P.stm <= 0) IN.run = 0; } /* 息を使うのは、戦いの間だけ */"),
 ("if (danger || P.hp < maxHp() - .5","P.tt = danger; umaSatsu(dt); if (danger || P.hp < maxHp() - .5"),
 # 注視と視点
 ("lock = o.dead && O_('auto') ?","lock = o.dead && O_('auto') && O_('kan') ?"),
 ("if (b) { lock = b; A.tone(860, 850, .05, .03); vib(6); } IN.fx = 0; IN.ft = T; }","if (b) { lock = b; A.tone(860, 850, .05, .03); vib(6); } else if (!O_('kan')) { lock = null; cam.man = T; } IN.fx = 0; IN.ft = T; } if (!lock) return camera(dt); /* 自分で見回せば、注視は外れる */"),
 ("else if (d && T - (cam.man ?? -9) > 1.1 && IN.my > -.3) cam.yaw = wrap(cam.yaw + clamp(wrap(P.face - cam.yaw), -1, 1) * damp(.75 * Math.abs(IN.mx) * O_('follow'), dt)); }","else if (miru(dt)) { } else if (d && T - (cam.man ?? -9) > (P.tt ? 1.1 : .8) && IN.my > -.3) cam.yaw = wrap(cam.yaw + clamp(wrap(P.face - cam.yaw), -1, 1) * damp((P.tt ? .75 : IN.run ? 1.5 : .9) * Math.abs(IN.mx) * O_('follow'), dt)); }"),
 ("function camera(dt) {","""// 戦いの視点（釦の数：少ない）：主には自分で注視が付く。ほかの敵には注視せず、襲って来る一番近い相手が画の端へ出た分だけ、ゆっくり目を向ける。指で見回している間は何もしない
function miru(dt) {
  if (O_('kan') || P.cl || P.gl || !(O_('follow') > 0)) return 0; if (boss && !boss.dead && !P.dead && !cam.show && T - (cam.man ?? -9) > 1.3 && near(P, boss) < 26 && inSight(boss)) { lock = boss; cam.wv = 0; return 1; }
  if (T - (cam.mt ?? -9) > .2) { cam.mt = T; let b = null, bs = 11; for (const f of foes) { if (f.dead || f.hid || !f.aggro || f === boss) continue; const s = near(P, f) - (f === cam.mf ? 1.5 : 0); if (s < bs && Math.abs(f.pos.y - P.pos.y) < 4 && mieru(f)) bs = s, b = f; } cam.mf = b; }
  const f = cam.mf, d8 = moveDir(), e = f && !f.dead ? wrap(angTo(P, f) - cam.yaw) : 0, ok = f && !f.dead && T - (cam.man ?? -9) > .7 && !(IN.run && d8) && P.c !== M.roll && (!d8 || Math.abs(e) < 1.6) /* 走って離れる間・転がる間は回さない（棒の向きが変わってしまう） */, w = ok ? Math.sign(e) * Math.min(d8 ? 1.1 : 1.9, Math.max(0, Math.abs(e) - .52) * 2) : 0; cam.mv = (cam.mv ?? 0) + (w - (cam.mv ?? 0)) * damp(7, dt); cam.yaw = wrap(cam.yaw + cam.mv * dt); return f && !f.dead ? 1 : 0;
}
// 馬の札：何も居ない所を走り続けると出る
function umaSatsu(dt) { P.hs8 = !P.tt && (P.sp ?? 0) > 5 && !P.gl && !P.cl && !mount?.riding ? (P.hs8 ?? 0) + dt : 0; if (P.hs8 > 2.6 && T > (P.umaN ?? 0) && S.horse && mount && !arena && mode === 'play' && yane()) { P.umaT = T + 5; P.umaN = T + 24; } if (P.tt) P.umaT = 0; }
const yane = () => W.ray(new V3(P.pos.x, P.pos.y + 2.2, P.pos.z), new V3(P.pos.x, P.pos.y + 14, P.pos.z), .1) > .97; // 頭の上が空か
// さすらい（sasurai.js）が使う口
const SC = { live, oku: (...a) => place(...a), nemuru: id => sleepSite(id), get P() { return P; }, get W() { return W; }, get T() { return T; }, get foes() { return foes; }, get cam() { return cam; }, mieru: f => onScreen(f) && inSight(f),
  aru: k => { const E = EXT.foes?.[k]?.make ? EXT.foes[k] : null; if (!E) return !!MK[k]; if (E.ready && !E.ready()) return false; return true; },
  yoi: () => DAN < 2 && mode === 'play' && !boss && !arena && !P.dead && !P.gl && !P.cl && !P.swim && !W.call && T > 40 && !(cam.intro > 0) && !HN?.on && !W.bells.some(b => Math.hypot(b.x - P.pos.x, b.z - P.pos.z) < 26) && yane(),
  kakure: (x, y, z) => { const c = R.cam.position, v = new V3(x, y + 1.3, z); if (W.ray(c, v, .02) < .95 && W.ray(c, v.clone().setY(y + 1.8), .02) < .97) return true; const q = v.project(R.cam); return q.z > 1 || Math.abs(q.x) > 1.12; } };
function camera(dt) {"""),
 ("  if (mode === 'play') YB?.step(rd);","  if (mode === 'play') YB?.step(rd); try { sasurai(dt, SC); } catch (e) { if (!SZ.ng) { SZ.ng = 1; console.error('さすらい', e); } }"),
 ("P.umaN = T + 20; callHorse(); }","P.umaN = T + 20; callHorse(); if (((S.osh ??= {}).uma ?? 0) < 2) { S.osh.uma = (S.osh.uma ?? 0) + 1; after(1.6, () => tip('避ける釦で、馬から降りる', 2.4)); } }"),
 ("if (k >= 1 && !P.fl.f) { P.fl.f = 1;","if (k >= 1 && !P.fl.f) { P.fl.f = 1; if (!O_('kan') && ((S.osh ??= {}).waza ?? 0) < 2 && EXT.arms?.wazaOK?.()) { S.osh.waza = (S.osh.waza ?? 0) + 1; tip('溜め切って離すと、武器の技', 2.2); }"),
])
r('anim/move.js',[("PIV = { brake: .20, face: .38, len: .56,","PIV = { brake: .14, face: .30, len: .46,")])
r('climb.js',[("up: 1.02, side: .86, down: 1.35, cost: 5.0","up: 1.25, side: 1.0, down: 1.6, cost: 6.0"),("if (P.clT < .18) return false; P.clT = 0; P.stm -= 2","if (P.clT < ((P.sp ?? 0) > 3.4 ? .07 : .16)) return false; P.clT = 0; P.stm -= 2")])
r('anim/glide.js',[("rx: .10 + pitch * .20","rx: .17 + pitch * .20")])
r('glide.js',[("上は外套の深紅、裏は骨色の裏地","上は外套の裏地の骨色、下は表の深紅（外套を裏返して張る）")])
r('game.js',[("if (P.kb && c === M.hurt || c === M.down) {","if (P.kb !== undefined && (c === M.hurt || c === M.down)) { /* 向きの無いまま倒れると、位置が NaN になっていた */"),
 ("if (P.gl || P.inAir && !P.hop || P.hop","if (P.gl || P.inAir && !P.hop || P.hop") if False else ("const TOBI = { v: 7.0,","const TOBI = { v: 7.0,")])
# 遠くで気づいていない敵は、間引いて動かす（26m より先は2コマに1度、64m より先は4コマに1度）
r('game.js',[("suberi(f, fd, W, T); f.ext ? f.ext.ai(f, fd, ctx) : f.boss ? bossAI(f, fd) : soldier(f, fd);","suberi(f, fd, W, T); { const q8 = !f.aggro && !f.boss && !f.c && fd > 0 ? near(f, P) : 0, n8 = q8 > 70 ? 4 : q8 > 26 ? 2 : 1; f.ma8 = (f.ma8 ?? 0) + fd; f.mn8 = (f.mn8 ?? (Math.random() * 4 | 0)) + 1; /* 遠くで気づいていない敵は間引く。溜めた時間はまとめて渡すので、速さは変わらない */ if (n8 === 1 || f.mn8 % n8 === 0) { const d8 = n8 === 1 ? fd : Math.min(.1, f.ma8); f.ma8 = 0; f.ext ? f.ext.ai(f, d8, ctx) : f.boss ? bossAI(f, d8) : soldier(f, d8); } }")])
r('game.js',[("f.onFall = h => ochita(f, h); foes.push(f); L.push(f);","f.onFall = h => ochita(f, h); foes.push(f); L.push(f); { const o = f.body?.root; if (o?.isObject3D && !Object.hasOwn(o, 'updateMatrixWorld')) { const u = o.updateMatrixWorld; o.updateMatrixWorld = function (z) { if (this.visible || z) u.call(this, z); }; } } /* 描かない体の骨は、行列を計算しない */")])
