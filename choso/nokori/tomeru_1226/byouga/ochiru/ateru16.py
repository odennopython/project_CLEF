import sys
d=sys.argv[1]
def r(f,L):
    p=d+'/'+f; s=open(p,encoding='utf8').read()
    for a,b in L:
        assert s.count(a)==1,(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
# ---- 壁：跳んだ時だけ掴む ----
r('climb.js',[
 ("  // 歩いて壁へ押し付けているか。登り始めるなら真\n  try(P, d, dt, foe) {\n",
"""  // その向きの先に、掴める壁があるか（reach：体の縁からの距離）。向きが面から外れ過ぎていれば掴まない
  kabe(P, a, reach = .75) { const p = P.pos, h1 = this.dist(p.x, p.y + .75, p.z, a, P.r + reach + .01), h2 = Math.min(...[1.45, 1.85].map(y => this.dist(p.x, p.y + y, p.z, a, P.r + reach + .35))); if (h1 >= P.r + reach || h2 >= P.r + reach + .34 || this.solid(p.x + Math.sin(a) * (h1 + .06), p.y + .75, p.z + Math.cos(a) * (h1 + .06)) === 3) return null; const f = this.face(p, p.y + 1.1, a); return Math.abs(wrap(f - a)) > .70 ? null : f; }
  tsukamu(P, f) { P.clT = 0; P.cl = { a: f, ph: 0, t: 0, dx: 0, dy: 0, m: null, leap: 0, y0: P.pos.y }; P.face = f; P.sp = 0; P.yv = 0; return true; }
  // te：0 地上、1 泳ぎ、2 跳んでいる。**地上では壁を掴まない**（オーナー、2026-12-27「壁登りの判定が緩すぎてすぐに壁登りをしてしまう」。前は、走って触れて 0.02秒で掴んでいた）。
  //   地上で勝手に越えるのは、膝の高さ（.8m まで）の段へ、ほぼ正面から押し続けた時だけ。それより高い段と壁は、跳んで掴む
  tryte(P, d, dt, foe, te) {
    if (te === 1) return this.try(P, d, dt, foe); if (!d || d.m < .55) { P.clT = 0; return false; } const p = P.pos, a = d.a;
    if (te === 2) { if (P.yv > 5.2) return false; const f = P.stm >= C.start ? this.kabe(P, a, .46) : null; if (f !== null) return this.tsukamu(P, f); const lw = this.low(P, a); if (!lw) return false; P.stm -= 2; P.cl = { a, ph: 0, t: 0, dx: 0, dy: 0, m: lw, leap: 0, y0: p.y }; P.face = a; P.sp = 0; P.yv = 0; return true; }
    const fw = ((p.x - (P.lx ?? 1e6)) * Math.sin(a) + (p.z - (P.lz ?? 0)) * Math.cos(a)) / dt; P.lx = p.x; P.lz = p.z; const lw = Math.abs(fw) < .7 && !foe ? this.low(P, a) : null; if (!lw || lw.up > .8 || Math.abs(wrap(this.face(p, p.y + .3, a) - a)) > .5) { P.clT = 0; return false; } P.clT = (P.clT ?? 0) + dt; if (P.clT < .18) return false; P.clT = 0; P.stm -= 2 + 3 * lw.up; P.cl = { a, ph: 0, t: 0, dx: 0, dy: 0, m: lw, leap: 0, y0: p.y }; P.face = a; P.sp = 0; P.yv = 0; return true;
  }
  // 歩いて壁へ押し付けているか。登り始めるなら真（水から上がる時）
  try(P, d, dt, foe) {
"""),
])
r('fumi.js',[
 ("if (f.t >= MATSU && dn > .3) { const c = o.kake?.(f.s, ux, uz); if (c) { end(); f.t = 0; P.cl = c; P.sp = 0; P.vx = P.vz = 0; P.yv = 0; P.inAir = 0; P.fy = undefined; P.slv = 0; return 1; } }",
  "if (dn > .3) f.oriru = () => { const c = o.kake?.(f.s, ux, uz); if (!c) return 0; end(); f.t = 0; P.cl = c; P.sp = 0; P.vx = P.vz = 0; P.yv = 0; P.inAir = 0; P.fy = undefined; P.slv = 0; return 1; }; /* 勝手に縁へ掴まらない。札「伝って下りる」を押した時だけ（game.js の near1） */ f.oT = .3;"),
])
g=open(d+'/game.js',encoding='utf8').read()
i=g.index("function near1") if "function near1" in g else g.index("near1 = "); print(g[i:i+260])
r('game.js',[
 ("P.c : null }; YB?.osu(k); } }","P.c : null }; if (k !== 'jump') YB?.osu(k); } }"),
 ("function act() {\n","""// 跳ぶ（オーナー、2026-12-27「ジャンプコマンドは必要ではないか」）。一つの釦で、上へ行く事を全部する：地上＝跳ぶ、空中＝帆を開く・畳む（壁が目の前なら掴む）、登り＝跳び上がる、馬＝跳ぶ
const TOBI = { v: 7.0, cost: 6, sp: 3.6 }; // 重さ22 → 高さ 1.1m、0.64秒
function tobu() {
  if (P.cl) { if (P.cl.m) return false; P.clLeap = 1; return true; } if (P.gl) { GL.close(P); A.swing?.(.4, .25); return true; } CL ??= new Climb(W); GL ??= new Glide(W, R.scene); const d = moveDir(), a = d?.a ?? P.face;
  const ho = up => { P.c = null; P.cn = ''; P.hop = 0; GL.open(P, up); A.swing?.(1.6, .6); hap('swing'); if (!S.flew) { S.flew = 1; save(); } return true; };
  if (P.swim) return false; if (P.plunge) return true;
  if (P.inAir || P.slv > 0) { if (P.hop && T - P.hopT < .14) return false; if (P.stm >= 20) { const f = CL.kabe(P, a, .55); if (f !== null) { P.hop = 0; P.inAir = 0; P.fy = undefined; P.slv = 0; hap('step'); A.step?.(0, .5); return CL.tsukamu(P, f); } } if (GL.can(P)) return ho(false); return false; }
  if (!(free() || P.c?.hit && P.t < P.c.hit[0] * .55 && !P.c.heavy || P.t >= (P.c?.esc ?? 99) || P.cn === 'fumi')) return false; if (P.stm <= 0) { deny(); return true; } if (GL.can(P) === 'up') return ho(true);
  P.c = null; P.cn = ''; P.bl = .12; P.hop = 1; P.hopT = T; P.yv = TOBI.v; P.inAir = 1; P.fy = P.pos.y; P.slv = 0; P.stm -= TOBI.cost; P.stW = Math.max(P.stW ?? 0, .35); const sp = d ? Math.max(P.sp ?? 0, TOBI.sp * d.m) : 0; if (d) P.face = d.a; P.hv = [Math.sin(a) * sp, Math.cos(a) * sp]; P.hopW = !d && CL.kabe(P, a, .55) !== null; A.step?.(1, .8); A.swing?.(.7, .25); hap('step'); dust(P.pos, 3, .35); return true;
}
// 跳んでいる間の横の速さ：踏み切った勢いを保ち、棒で少しだけ曲げられる
function sora(d, dt) { const v = P.hv ??= [0, 0], s0 = Math.hypot(v[0], v[1]), s = d ? Math.max(s0, TOBI.sp * d.m) : s0 * .985, k = damp(d ? 3.6 : .8, dt); if (d) { v[0] += (Math.sin(d.a) * s - v[0]) * k; v[1] += (Math.cos(d.a) * s - v[1]) * k; P.turn(d.a, 5, dt); } else { v[0] += -v[0] * k; v[1] += -v[1] * k; } P.sp = Math.hypot(v[0], v[1]); P.ma = P.sp > .3 ? Math.atan2(v[0], v[1]) : undefined; if (P.yv > 0 && CL?.solid(P.pos.x, P.pos.y + 1.9, P.pos.z)) P.yv = 0; return v; }
function act() {
  if (P.q?.k === 'jump' && tobu()) { P.q = null; return; } if (P.q?.k === 'jump' && (P.cl || P.gl || P.swim)) { P.q = null; return; }
"""),
 ("else if (q?.k === 'atk') P.clLeap = 1; return; }","return; }"),
 ("const gc = P.q?.k === 'roll' && !P.plunge && GL?.can(P); if (gc && (gc !== 'up' || !moveDir() && !foes.some(f => f.aggro && !f.dead && near(f, P) < 9))) { P.q = null; P.c = null; P.cn = ''; GL.open(P, gc === 'up'); A.swing?.(1.6, .6); hap('swing'); if (!S.flew) { S.flew = 1; save(); } return; }",
  "if (P.inAir && P.q?.k === 'roll') { if (P.hop || P.pos.y - W.ground(P.pos.x, P.pos.z, P.pos.y) < 2.5) { P.q.a = 0; P.q.T0 = T; } return; } /* 空中の回避は、着いた瞬間に転がる */"),
 ("tip('回避で帆を広げる　もう一度で畳む\\n攻撃で斬り下ろす', 2.8);","tip('跳ぶ釦で帆を広げる　もう一度で畳む\\n攻撃で斬り下ろす', 2.8);"),
 ("tip('登る　攻撃で跳び上がる　回避で手を離す', 4);","tip('登る　跳ぶ釦で跳び上がる　回避で手を離す', 4);"),
 ("CL.try(P, d, P.inAir ? .2 : dt, !calm)) {","CL.tryte(P, d, dt, !calm, P.hop ? 2 : P.swim ? 1 : 0)) { P.hop = 0;"),
 ("if (!P.cl && !P.gl && !lock && d && T > (P.noGrab ?? 0)","if (P.hop && (P.gl || P.swim || P.dead || P.slv > 0 || mount?.riding)) P.hop = 0; if (P.hopW && P.hop && !d) { const f = CL.kabe(P, P.face, .55); if (f !== null && P.yv < 5.2 && P.stm >= 20 && T > (P.noGrab ?? 0)) { P.hop = 0; P.inAir = 0; P.fy = undefined; CL.tsukamu(P, f); hap('step'); A.step?.(0, .5); } }\n  if (!P.cl && !P.gl && !lock && d && T > (P.noGrab ?? 0) && !(P.inAir && !P.hop)"),
 ("  if (P.cl) climbTick(dt); else if (!c ||","  if (P.cl) climbTick(dt); else if (P.hop) [vx, vz] = sora(d, dt); else if (!c ||"),
 ("if (this.air) return; if (this.pos.y - g > .5) {","if (this.air) return; if (this.hop || this.pos.y - g > .5) {"),
 ("const h = this.yv * this.yv / 44; this.yv = 0;","const h = this.yv * this.yv / 44; this.yv = 0; this.hop = 0;"),
 ("{ tobi: IN.run &&","{ tobi: P.hop || IN.run &&"),
 ("cam.kw = 0; } return c; } })) return;\n","cam.kw = 0; } return c; } })) return; if (P.hop) { P.inAir = 1; P.fy = Math.max(P.fy ?? P.pos.y, P.pos.y); return; }\n"),
 ("function fallTick(dt) {\n","function fallTick(dt) {\n  if (P.fu?.oT > 0 && (P.fu.oT -= dt) <= 0) P.fu.oriru = null;\n"),
 # 走り：入る所を手前に、抜ける所を奥に離す
 ("if (m2 > r * 1.5) IN.run = 1; else if (m2 < r * (O_('run') ? .5 : 1.2)) IN.run = 0;","if (m2 > r * 1.28) IN.run = 1; else if (m2 < r * (O_('run') ? .5 : .92)) IN.run = 0; /* 前は 75点で入り 60点で抜けた。指が少し戻るだけで走りが切れていた（走るつもりの3割） */"),
 ("5.2) + cam.gl * 1.6 + O_('dist')","6.4) + cam.gl * 1.8 + O_('dist')"),
 ("if (e.code === 'Space') { rollDn(); e.preventDefault(); }","if (e.code === 'Space') { jumpDn(); e.preventDefault(); } if (e.code === 'KeyL' || e.code === 'ControlLeft') rollDn();"),
 ("if (e.code === 'Space') rollUp();","if (e.code === 'KeyL' || e.code === 'ControlLeft') rollUp();"),
 ("rollUp = () => { IN.rh = 0; };","rollUp = () => { IN.rh = 0; }, jumpDn = () => { if (mount?.riding) { mount.jump(); return; } want('jump'); }; botan(); btn('bJu', jumpDn);"),
])
r('fumi.js',[("  if (dn > .3) f.oriru = ","  if (f.t >= MATSU && fukasa(W, f.s, ux, uz) >= 5.5) f.t = MATSU - .01; /* 落ちて傷つく高さでは、押し続けても落とさない。跳べば落ちられる */\n  if (dn > .3) f.oriru = ")])
r('game.js',[
 ("function near1() { if (","function near1() { if (P.cn === 'fumi' && P.fu?.oriru && mode === 'play' && !P.dead && P.stm > 8) return { s: '伝って下りる', f: P.fu.oriru }; if ("),
 ("document.body.classList.toggle('fight', !!lock || danger || wetAt(P.pos) > .9);","document.body.classList.toggle('fight', !!lock || danger || wetAt(P.pos) > .9); if ((MIE.n = (MIE.n + 1) % 12) === 0) { const near9 = !!lock || foes.some(f => !f.dead && !f.hid && near(f, P) < (f.aggro ? 26 : 17)); document.body.classList.toggle('teki', near9); document.body.classList.toggle('nori', !!mount?.riding); const k = P.gl || P.inAir && !P.hop || P.hop && P.pos.y - W.ground(P.pos.x, P.pos.z, P.pos.y) > 2.2 ? 1 : 0; if (k !== MIE.k) { MIE.k = k; $('bJu').querySelector?.('path')?.setAttribute('d', JU[k]); } }"),
 ("const deny = () => {","""// 釦（オーナー、2026-12-27「コマンドはもう少しシンプルに」）：親指の下に、攻撃・回避・跳ぶ・杯の四つ。馬と武器の技は同じ場所に入れ替わりで一つ（平時は馬、戦いの時は技）、注視は敵が近い時だけ
const MIE = { n: 0, k: 0 }, JU = ['M24 4.5L36.5 18.2L33.6 20.4C31 17.6 28.6 15.4 26.1 13.9C26.5 20.6 26.2 27.4 25 34.2L22.9 34.2C21.8 27.4 21.5 20.6 21.9 13.9C19.4 15.4 17 17.6 14.4 20.4L11.5 18.2ZM9.6 40.6C18.8 37.4 29.4 37.3 38.6 40.2L38 43.4C29 41 19.2 41.2 10.4 43.8Z', 'M24 8.6C33 9 40.6 14.6 46 24.4C41.6 21.4 37.6 20.6 33.8 21.8C31.4 19.6 28.4 19.4 26 21.2L25.2 34.6L30 42.4L27.6 43.4L24 37.4L20.4 43.4L18 42.4L22.8 34.6L22 21.2C19.6 19.4 16.6 19.6 14.2 21.8C10.4 20.6 6.4 21.4 2 24.4C7.4 14.6 15 9 24 8.6Z'];
function botan() {
  const b = document.createElement('button'); b.className = 'k'; b.id = 'bJu'; b.setAttribute('aria-label', '跳ぶ。空中でもう一度押すと帆を広げる'); b.innerHTML = `<svg viewBox="0 0 48 48"><path d="${JU[0]}"/></svg>`; $('bRo').after(b);
  const P9 = { bAt: [88, 28, 5, 90, 12], bJu: [66, 40, 8, 14, -14], bRo: [70, 124, 28, 40, -18], bFl: [54, 132, 40, 126, 8], bHo: [54, 118, 40, 196, 25], bSk: [56, 117, 40, 195, 25], bLo: [52, 46, 8, 198, 45] }; // 大きさ, 端から, 釦を大きくした時の足し, 下から, 同じく足し
  const s = document.createElement('style'); s.textContent = '.calm .k{opacity:.72}.idlehud .k{opacity:.50}#bJu:before{transform:rotate(250deg)}' + Object.entries(P9).map(([k, [w, x, dx, y, dy]]) => `#${k}{width:${w}px!important;height:${w}px!important;right:calc(${x}px + ${dx}px*var(--d) + var(--sr))!important;bottom:calc(${y}px + ${dy}px*var(--d) + var(--sb))!important}.mirror #${k}{right:auto!important;left:calc(${x}px + ${dx}px*var(--d) + var(--sl))!important}`).join('') + 'body.fight:not(.nori) #bHo,body:not(.fight) #bSk,body.nori #bSk,body:not(.teki) #bLo{opacity:0!important;visibility:hidden;pointer-events:none;transition:opacity .25s,visibility 0s .25s}'; document.body.append(s);
}
const deny = () => {"""),
])
r('world.js',[("if (up > d * 1.25 + .02 && g > y0 - .3 &&","if (up > d * 1.25 + .02 && g > y0 + (this.sora ? .02 : -.3) /* sora：主人公が跳んでいる間。段より高い所に居れば、越えられる */ &&")])
r('game.js',[("else { P.go(dt, vx, vz); fallTick(dt); }","else { W.sora = P.hop ? 1 : 0; P.go(dt, vx, vz); W.sora = 0; fallTick(dt); }")])
r('game.js',[("  if (P.hop && (P.gl || P.swim","  if (!S.climbed && d && !P.hop && !P.cl && !P.gl && !P.inAir && !lock && T > (P.kbT ?? 0)) { P.kbT = T + .4; if (CL.kabe(P, d.a, .22) !== null) { if ((P.kbN = (P.kbN ?? 0) + 1) >= 2 && T - (P.kbS ?? -99) > 25 && calmNow() && aki(2)) { P.kbS = T; tip('跳ぶ釦で、壁に掴まる', 2.8); } } else P.kbN = 0; }\n  if (P.hop && (P.gl || P.swim")])
import shutil,os
shutil.copy(os.path.join(os.path.dirname(os.path.abspath(__file__)),'glide_ei.js'),d+'/glide.js')
