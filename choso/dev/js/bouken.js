// 待っていてくれない目的（docs/79）：袋かつぎ・狼煙・火送り。どれも「行けばそこに在る」では済まない
//  袋かつぎ　宝の袋を背負った者が、気づくと逃げる。息が切れた所で追いつける。見失えば、袋ごと消える
//  狼煙　　　落とした砦の薪に火を入れると、煙が遠くから見える。そばで回復薬が満ちる。その代わり、敵が消しに来る
//  火送り　　灯を一つずつ継いで走る。前の火が消える前に、次へ着く。最後の灯に品が在る。一度通せば、灯は消えない
import { THREE, G } from './engine.js';
import { Shape, mat } from './mech/base.js';
import { basho } from './hako.js';
import { HI } from './bouken_oku.js';
const { sin: S, cos: C, hypot: H, min, max, abs, PI, random } = Math, rnd = (a, b) => a + random() * (b - a), V3 = THREE.Vector3, wrap = a => Math.atan2(S(a), C(a)), ex = (k, dt) => 1 - Math.exp(-k * dt);
export const HEI = { shio: ['hs_shiokaki', 'hs_karamochi', 'hs_moriuchi'], ashi: ['hs_ashigakure', 'hs_mizusao', 'hs_minomusha'], oto: ['hs_konoe', 'hs_souken', 'hs_hatamochi'], kuro: ['hs_roban', 'hs_haimaki', 'hs_yakigama'], sake: ['hs_kagite', 'hs_kagefumi', 'hs_ishikatsugi'], shimo: ['hs_yukikaki', 'hs_tsuraraya', 'hs_hyouzuchi'] }; HEI.shima = HEI.shio;
const NIGE = { hayai: 6.3, osoi: 3.2, iki: 3.0, yasu: 2.2 }, TOU = 2.4, KEMURI = 10;
export const toride = s => s.kind === 'camp' && (s.foes?.filter(f => !f.who && !/^boss/.test(f.k)).length ?? 0) >= 4; // 薪の積んである砦
const hako = {}, kata = (k, f) => hako[k] ??= (() => { const g = new Shape(); f(g); return g.done(); })();
const wa = (r, y, n = 14) => Array.from({ length: n + 1 }, (_, i) => [S(i / n * PI * 2) * r, y, C(i / n * PI * 2) * r]);
// 流れ：一点から歩いて届く升を広げ、どの升からも、その一点へ着く道を持つ。一コマに少しずつ進める
class Nagare {
  constructor(W, o, R = 50, c = 1.25) { this.W = W; this.o = o; this.c = c; const n = this.n = Math.ceil(R / c); this.w = n * 2 + 1; this.D = new Uint16Array(this.w * this.w).fill(65535); this.B = new Int32Array(this.w * this.w).fill(-1); this.Y = new Float32Array(this.w * this.w); const i0 = n * this.w + n; this.D[i0] = 0; this.Y[i0] = o.y; this.q = [i0]; this.h = 0; this.v = new V3(); this.owari = 0; }
  xz(i) { return [this.o.x + (i % this.w - this.n) * this.c, this.o.z + ((i / this.w | 0) - this.n) * this.c]; }
  i(x, z) { const a = Math.round((x - this.o.x) / this.c) + this.n, b = Math.round((z - this.o.z) / this.c) + this.n; return a < 0 || b < 0 || a >= this.w || b >= this.w ? -1 : b * this.w + a; }
  susumu(k) { const { W, w, D, B, Y, q, v, c } = this; for (; k > 0 && this.h < q.length; k--) { const i = q[this.h++], x = i % w, [X, Z] = this.xz(i), y = Y[i]; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (x + dx < 0 || x + dx >= w) continue; const j = i + dx + dz * w; if (j < 0 || j >= D.length || D[j] !== 65535) continue; v.set(X, y, Z); W.move(v, dx * c * .5, dz * c * .5, .42); W.move(v, dx * c * .5, dz * c * .5, .42); if (abs(v.x - X - dx * c) + abs(v.z - Z - dz * c) > .3) continue; const h = W.ground(v.x, v.z, y + .9); if (abs(h - y) > .95 || h < W.waterLevel(v.x, v.z) + .1) continue; D[j] = D[i] + 1; B[j] = i; Y[j] = h; q.push(j); } } if (this.h >= q.length) this.owari = 1; }
  /** ここから先へ三升進んだ所。流れの外なら null */
  saki(x, z) { let i = this.i(x, z); if (i < 0) return null; if (this.D[i] === 65535) { let b = 65535, k = -1; for (const d of [1, -1, this.w, -this.w, this.w + 1, this.w - 1, -this.w - 1, 1 - this.w]) if ((this.D[i + d] ?? 65535) < b) { b = this.D[i + d]; k = i + d; } if (k < 0) return null; return this.xz(k); } for (let n = 0; n < 2 && this.B[i] >= 0; n++) i = this.B[i]; return this.xz(i); }
  /** 道のりで近い順に、a〜b m の升 */
  aida(a, b) { return this.q.filter(i => this.D[i] * this.c >= a && this.D[i] * this.c <= b); }
}
export class Bouken {
  constructor(c) {
    this.c = c; const Sv = c.S; Sv.noro ??= {}; Sv.hi ??= {}; Sv.osh ??= {}; this.t = 0; this.fk = { t: rnd(150, 260), f: null }; this.g = new Map(); this.rt = null; this.r = null; this.sm = 0; this._kemuri(); this._hashira();
  }
  // ---- 形と光
  _tate(kind, x, z, y, a = 0) {
    const g = new THREE.Group(), put = (k, m, f) => { const q = new THREE.Mesh(kata(k, f), mat(m)); q.castShadow = q.receiveShadow = true; g.add(q); return q; }; g.position.set(x, y, z); g.rotation.y = a;
    if (kind === 'tou') { put('tou_i', 'stone', s => { s.rock(.42, 0, .04, 0, 2, .5); s.tube([[0, .1, 0], [.01, .7, 0], [0, 1.12, 0]], .16, 8, 0, .12); s.tube([[0, 1.08, 0], [0, 1.22, 0]], .24, 9, 0, .30); s.tube([[0, 1.22, 0], [0, 1.30, 0]], .31, 9); }); put('tou_t', 'iron', s => { s.tube(wa(.30, 1.36), .025, 5); s.tube(wa(.34, 1.52), .022, 5); for (let i = 0; i < 7; i++) { const b = i / 7 * PI * 2; s.tube([[S(b) * .26, 1.26, C(b) * .26], [S(b) * .35, 1.52, C(b) * .35], [S(b) * .33, 1.70, C(b) * .33]], .018, 4, 0, .006); } }); }
    else { put('noro_i', 'stone', s => { for (let i = 0; i < 9; i++) { const b = i / 9 * PI * 2 + (i % 2) * .1; s.rock(.24 + (i % 3) * .05, S(b) * 1.02, .06, C(b) * 1.02, 1, .7); } }); put('noro_m', 'bark', s => { for (let i = 0; i < 9; i++) { const b = i / 9 * PI * 2, l = 1.55 + (i % 3) * .18; s.tube([[S(b) * .78, 0, C(b) * .78], [S(b + .3) * .10, l, C(b + .3) * .10]], .085, 6, 0, .055); } for (let i = 0; i < 6; i++) { const b = i / 6 * PI * 2 + .3; s.tube([[S(b) * .5, .16 + i * .05, C(b) * .5], [-S(b) * .5, .20 + i * .05, -C(b) * .5]], .07, 6); } }); }
    this.c.W.scene.add(g); return g;
  }
  _kemuri() {
    const g = new THREE.InstancedBufferGeometry(); const P = [], I = [], n = 16; for (let i = 0; i <= n; i++) P.push(-1, i / n, 0, 1, i / n, 0); for (let i = 0; i < n; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.setAttribute('A', this.kA = new THREE.InstancedBufferAttribute(new Float32Array(KEMURI * 4), 4)); g.instanceCount = 0; const W = this.c.W;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, fog: false, uniforms: { t: W.R.time, fogDensity: { value: W.scene.fog?.density ?? .001 }, uLow: G.uLow, uAir: G.uAir }, vertexShader: 'attribute vec4 A; uniform float t; varying vec3 q; varying vec3 vFogW; void main(){ float h=position.y, D=distance(A.xz,cameraPosition.xz); vec3 r=normalize(vec3(cameraPosition.z-A.z,0.,A.x-cameraPosition.x)); vec3 p=A.xyz+vec3(0.,1.2+h*78.,0.)+vec3(.86,0.,.5)*(h*h*26.+sin(h*7.-t*.35+A.x)*h*2.2); p+=r*position.x*(1.1+h*9.+D*.0016); q=vec3(position.xy,A.w); vFogW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
      fragmentShader: `#define USE_FOG\n#define STANDARD\n${THREE.ShaderChunk.fog_pars_fragment}\nuniform float t; varying vec3 q; void main(){ float h=q.y, y=h*20.-t*.62, n=vn(vec2(q.x*1.5+q.z*7.,y))*.6+vn(vec2(q.x*3.4-q.z*3.,y*2.3))*.4, e=1.-abs(q.x+(vn(vec2(y*.6,q.z))-.5)*.5), a=smoothstep(.12,.72,e*(.55+.9*n))*smoothstep(0.,.03,h)*pow(1.-h,1.25)*.82; if(a<.01) discard; vec3 E=giLight(vFogW,vec3(0.,1.,0.),vec3(0.,1.,0.))*.3183; vec3 c=mix(vec3(.10,.09,.085),vec3(.42,.41,.40),smoothstep(.0,.35,h)*.7+n*.3)*(E*1.5+.05); c+=vec3(1.1,.34,.07)*smoothstep(.022,.0,h)*n; gl_FragColor=vec4(applyFog(c,vFogW),a); }` });
    const o = this.km = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; o.visible = false; W.scene.add(o);
  }
  // 次の灯・逃げる袋の光：細い炎の筋。w は強さ、色は火
  _hashira() {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); g.setAttribute('A', this.hA = new THREE.InstancedBufferAttribute(new Float32Array(3 * 4), 4)); g.instanceCount = 3;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: 2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { t: this.c.W.R.time }, vertexShader: 'attribute vec4 A; varying vec3 q; void main(){ float D=distance(A.xz,cameraPosition.xz); vec3 r=normalize(vec3(cameraPosition.z-A.z,0.,A.x-cameraPosition.x)); q=vec3(position.xy,A.w); vec3 p=A.xyz+vec3(0.,position.y*(1.5+23.*A.w),0.)+r*position.x*max(.6,D*.011); gl_Position=A.w<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: 'uniform float t; varying vec3 q; void main(){ float h=q.y*14., x1=q.x-sin(h*.6-t*3.1)*.22*q.y, x2=q.x-sin(h*.9+t*2.3+2.)*.26*q.y; float e=exp(-x1*x1*34.)+.7*exp(-x2*x2*46.)+.10*exp(-q.x*q.x*3.); gl_FragColor=vec4(vec3(1.5,.62,.16)*e*pow(1.-q.y,1.5)*smoothstep(0.,.03,q.y)*(.35+.65*q.z),1.); }' });
    const o = this.hm = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 7; o.visible = false; this.c.W.scene.add(o);
  }
  _hi(i, x, y, z, w) { this.hA.setXYZW(i, x, y, z, w); this.hA.needsUpdate = true; const a = this.hA.array; this.hm.visible = a[3] + a[7] + a[11] > .01; }
  oto(k, p, o = {}) { this.c.A.play?.(k, { p, ref: 9, max: 90, pri: 6, ...o }); }
  hajimete(k, s, n = 2) { const o = this.c.S.osh; if ((o[k] ?? 0) >= n) return; o[k] = (o[k] ?? 0) + 1; this.c.tip(s, 4); }
  honoo(me, x, y, z, w, d) { if (d < 70) this.c.ctx.FX?.hi(me, { x, y, z }, w * (1 + S(this.T9 * 9 + x) * .06), [3.6, 1.55, .46], .95); }
  // ---- 袋かつぎ
  _fukuroOku() {
    const { ctx, W, SC } = this.c, P = ctx.P, s0 = this._soba(P.pos.x, P.pos.z), k = HEI[s0?.region]?.[0]; if (!k || !this.c.yomu(k)) return 0; const mv = P.ma ?? P.face;
    for (let i = 0; i < 24; i++) { const a = mv + rnd(-.8, .8), d = rnd(44, 58), x = P.pos.x + S(a) * d, z = P.pos.z + C(a) * d, y = W.raw(x, z); if (abs(y - P.pos.y) > 9 || !this._toreru(x, z, y) || W.bells.some(b => H(b.x - x, b.z - z) < 30)) continue;
      const f = this.c.yobu(k, x, z, a + PI * .5, s0); if (!f) return 0; const E = f.ext; f.ext = { ...E, ai: (q, dt) => this._nigeru(q, dt, E) }; f.max = f.hp = Math.round(f.max * .8); f.fukuro = 1; f.nuketa = 0; f.dir = f.face; f.iki = NIGE.iki; if (f.body?.weapon) f.body.weapon.visible = false;
      const g = new THREE.Group(), q = new THREE.Mesh(kata('fukuro', s => { s.rock(.34, 0, -.04, 0, 3, .82, 1.12); s.rock(.20, .12, .24, .03, 2, .8); s.rock(.17, -.15, .20, .02, 2, .8); }), mat('burlap')), n = new THREE.Mesh(kata('fukuro_n', s => { s.tube(wa(.33, .02), .022, 5, 12); s.tube([[0, -.42, .30], [.05, 0, .37], [0, .30, .28], [-.10, .46, .10]], .02, 5, 12); s.tube([[.12, .40, .06], [.24, .34, -.18], [.18, .02, -.34]], .024, 5, 12); }), mat('rope')); const kin = new THREE.Mesh(kata('fukuro_k', s => { for (const [x, y, z] of [[.08, .44, .06], [-.10, .40, .10], [.17, .36, .16], [-.02, .47, -.04]]) s.rock(.055, x, y, z, 1, .6); }), mat('bronze')); for (const m of [q, n, kin]) { m.castShadow = true; g.add(m); } W.scene.add(g);
      this.fk = { t: 0, f, g, u: 0, s: s0, x, z, k: 0, no: 0 }; return 1; } return 0;
  }
  _toreru(x, z, y) { const { W } = this.c; return abs(x) < 2440 && abs(z) < 2440 && y > W.waterLevel(x, z) + .3 && ![[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].some(([u, v]) => abs(W.raw(x + u, z + v) - y) > 1.4) && !W.grid?.at(x, z)?.c.some(c => H(c.x - x, c.z - z) < (c.r ?? min(c.w ?? 1, c.l ?? 1)) + .7); }
  /** その向きへ、当たりにぶつからずに何m進めるか */
  _susumu(p, a, l, r) { const { W } = this.c, q = this.v7 ??= new V3(); q.copy(p); const x0 = p.x, z0 = p.z, dx = S(a) * .6, dz = C(a) * .6; let y = p.y, n = 0; for (; n * .6 < l; n++) { const x = q.x, z = q.z; W.move(q, dx, dz, r); if (H(q.x - x, q.z - z) < .34) break; const h = W.ground(q.x, q.z, y + .8); if (abs(h - y) > .75 || h < W.waterLevel(q.x, q.z) + .1) break; q.y = y = h; } return (q.x - x0) * S(a) + (q.z - z0) * C(a); }
  // 取り返しに来た者：見える所までは流れに沿って駆けて来る。その先は、いつもの戦い方
  _semeru(f, dt, E) {
    const { ctx, W } = this.c, P = ctx.P, N = this.rt?.N; if (f.dead || f.c || !N) return E.ai(f, dt, ctx); const d = H(f.pos.x - P.pos.x, f.pos.z - P.pos.z); if ((f.mt = (f.mt ?? 0) - dt) < 0) { f.mt = .3; f.mi9 = d < 16 && abs(f.pos.y - P.pos.y) < 3 && this._susumu(f.pos, Math.atan2(P.pos.x - f.pos.x, P.pos.z - f.pos.z), max(1, d - 2), f.r) > d - 3.4; }
    const t = f.mi9 ? null : N.saki(f.pos.x, f.pos.z); if (!t || H(t[0] - f.pos.x, t[1] - f.pos.z) < .3) return E.ai(f, dt, ctx); f.body.root.visible = d < 95; f.turn(Math.atan2(t[0] - f.pos.x, t[1] - f.pos.z), 7, dt); const sp = d > 12 ? 4.3 : 3.3, k = max(.25, C(wrap(Math.atan2(t[0] - f.pos.x, t[1] - f.pos.z) - f.face))); f.go(dt, S(f.face) * sp * k, C(f.face) * sp * k); f.anim(dt);
  }
  _soba(x, z) { let b = null, bd = 1e9; for (const s of this.c.W.sites) { if (!s.region || !s.foes?.length || abs(s.x) > 3e3) continue; const d = H(s.x - x, s.z - z); if (d < bd) { bd = d; b = s; } } return b; }
  _nigeru(f, dt, E) {
    const { ctx, W, SC } = this.c, P = ctx.P, F = this.fk, p = f.pos, d = H(p.x - P.pos.x, p.z - P.pos.z), a = Math.atan2(p.x - P.pos.x, p.z - P.pos.z); f.body.root.visible = d < 95; if (f.dead) { f.anim(dt); return; } if (f.c) { f.go(dt, 0, 0); f.anim(dt); F.no = 1; f.aggro = 0; return; }
    let vx = 0, vz = 0; if (!F.no) { f.face += S(this.T9 * .6) * .3 * dt; if (d < 24 && (d < 11 || SC.mieru(f)) || f.hp < f.max) { F.no = 1; f.dir = a; ctx.A.growl?.(1.7, .5); this.oto('impact/metal_dagger', p, { dB: 4, r: 1.5 }); } }
    else { F.u += dt; f.iki -= dt; if (f.iki < -NIGE.yasu) { f.iki = NIGE.iki * rnd(.8, 1.15); f.koke = 0; } if (f.iki < 0 && !f.koke) { f.koke = 1; if (d < 8) { /* 追い詰められて、足がもつれる */ f.play(f.clips?.hurt ?? 's_hurt'); this.oto('impact/metal_dagger', p, { dB: 2, r: 1.3 }); ctx.dust?.(p, 10, .8); } } const hashi = f.iki > 0 && d < 60, sp = (d > 34 ? 2.6 : hashi ? NIGE.hayai : NIGE.osoi);
      if ((F.k -= dt) < 0) { F.k = .22; let best = -9, ba = f.dir; for (let i = -6; i <= 6; i++) { const q = f.dir + i * .34, r = this._susumu(p, q, 7.2, f.r) * 1.6, v = r * .22 + C(wrap(q - a)) * 1.7 - abs(i) * .10; if (v > best) { best = v; ba = q; } } f.dir = ba; }
      f.turn(f.dir, 7, dt); vx = S(f.face) * sp; vz = C(f.face) * sp; F.cha = (F.cha ?? 0) - dt * sp; if (F.cha < 0) { F.cha = 2.1; this.oto('impact/metal_dagger', p, { dB: -9, r: rnd(1.5, 1.9), pri: 3 }); } }
    f.aggro = 0; f.go(dt, vx, vz); f.anim(dt);
  }
  fukuro(dt, T) {
    const { ctx, W, SC, YM, S: Sv } = this.c, P = ctx.P, F = this.fk, f = F.f; if (!f) { if ((P.sp ?? 0) > 2 && SC.yoi() && !this.r && !this.rt) F.t -= dt; if (F.t < 0) { F.t = 6; this._fukuroOku(); } return; }
    const p = f.pos, d = H(p.x - P.pos.x, p.z - P.pos.z), q = f.body.wp('chest', this.v9 ??= new V3()); if (F.g) { F.g.position.set(q.x - S(f.face) * .27, q.y + .12, q.z - C(f.face) * .27); F.g.rotation.set(-.25, f.face, S(T * 11) * .05 * min(1, H(f.vx, f.vz) / 3), 'YXZ'); F.g.visible = d < 95; }
    this._hi(2, p.x, p.y + 1.7, p.z, f.dead ? 0 : F.no ? .10 : .16 + .06 * S(T * 2)); if (!F.no && d < 50) this.hajimete('fk', '袋かつぎ　逃げ足は速い\n追いつけば袋の中身が手に入る');
    if (f.dead) { if (!F.x9) { F.x9 = 1; F.g.removeFromParent(); const n = Sv.fuku = (Sv.fuku ?? 0) + 1, at = p.clone(); this.c.ato(.7, () => { this.oto('world/pickup', at); this.c.kaku(at, YM().erabu({ id: 'fukuro' + n, region: F.s?.region, level: min(5, (F.s?.level ?? 1) + 1) }, 'takami'), 'fuku_' + n); this.c.save(); }); } if (f.dt > 9) this._fukuroKesu(rnd(420, 760)); return; }
    if (P.dead || d > 88 || F.u > 46 && d > 16) { if (F.no && !P.dead) { this.oto('amb/gust', p, { dB: 2 }); ctx.dust?.(p, 26, 1.6); this.c.tip('袋かつぎを見失った', 2.6); } this._fukuroKesu(rnd(300, 520)); }
  }
  _fukuroKesu(t) { const F = this.fk; F.g?.removeFromParent(); if (F.f) this.c.kesu(F.f); this.fk = { t, f: null }; this._hi(2, 0, 0, 0, 0); }
  // ---- 狼煙
  noroshi(dt, T) {
    const { ctx, W, S: Sv, h9, YM, save } = this.c, P = ctx.P, p = P.pos;
    for (const [id, o] of this.g) { if (o.kind !== 'noro') continue; const d = H(o.x - p.x, o.z - p.z), k = Sv.noro[o.h]; if (d > 150) { o.g.removeFromParent(); this.g.delete(id); continue; }
      if (k) { this.honoo(o, o.x, o.y + .55, o.z, 1.25, d); if (d < 4.6 && T > (o.nu ?? -1) && !P.dead && (P.flask < this.c.flasks() || P.hp < ctx.maxHp() - 1)) { o.nu = T + 360; P.flask = this.c.flasks(); P.hp = ctx.maxHp(); this.c.hud(); this.oto('world/drink', p, { self: 1 }); this.c.tip('狼煙の火で休んだ　回復薬が満ちた', 2.8); } continue; }
      if (d < 3 && P.c?.hit && P.t > P.c.hit[0] && o.hs !== P.c && H(P.body.tip.x - o.x, P.body.tip.z - o.z) < 1.7) { o.hs = P.c; if (!YM().sumi(o.s)) { this.oto('impact/wood_hammer', p); this.c.tip('敵が残っている', 1.8); } else { this.oto('world/fire', o, { dB: 8 }); ctx.spark?.(new V3(o.x, o.y + 1, o.z), 20); Sv.noro[o.h] = [Math.round(o.x), Math.round(o.y * 10) / 10, Math.round(o.z)]; o.nu = T + 20; save(); this.sm = 0; this.c.tip('狼煙が上がった', 2.6); if (!this.rt) this.rt = { o, t: 9, w: 0, L: [], u: 0, n: 0 }; } }
      else if (d < 9 && YM().sumi(o.s)) this.hajimete('no', '薪を打てば狼煙が上がる\nそばで回復できる　敵も見に来る'); }
    if ((this.sm -= dt) > 0) return; this.sm = .8;
    for (const s of this.c.chika()) { const d = H(s.x - p.x, s.z - p.z); if (d > 110 || !toride(s) || this.g.has(s.id) || s.no9 === 0 || W.loaded?.(s.x, s.z) === false) continue; const h = h9(s.id), k = Sv.noro[h]; let b = k ? [k[0], k[2], k[1]] : null; if (!b) { b = basho(W, s, (s.items ?? []).filter(i => i.x !== undefined).map(i => [s.x + i.x, s.z + i.z])); if (!b) { s.no9 = 0; continue; } } this.g.set(s.id, { kind: 'noro', s, h, x: b[0], z: b[1], y: b[2], g: this._tate('noro', b[0], b[1], b[2], h % 6) }); }
    const L = Object.values(Sv.noro).map(k => [H(k[0] - p.x, k[2] - p.z), k]).filter(q => q[0] < 1500).sort((a, b) => a[0] - b[0]).slice(0, KEMURI); L.forEach(([, k], i) => this.kA.setXYZW(i, k[0], k[1], k[2], (k[0] * .13 + k[2] * .07) % 1)); this.kA.needsUpdate = true; this.km.geometry.instanceCount = L.length; this.km.visible = L.length > 0;
  }
  // 取り返しに来る：二波。守り切れば火は残り、離れれば消される
  torikaeshi(dt, T) {
    const R = this.rt; if (!R) return; if (!R.N) R.N = new Nagare(this.c.W, R.o); if (!R.N.owari) R.N.susumu(90); const { ctx, S: Sv, YM, W, SC } = this.c, P = ctx.P, o = R.o, d = H(o.x - P.pos.x, o.z - P.pos.z); R.t -= dt; R.u += dt; const iki = R.L.filter(f => !f.dead), owaru = () => { this.rt = null; for (const f of R.L) if (!f.dead) this.c.kesu(f); else this.c.ato(max(.1, 9 - (f.dt ?? 0)), () => this.c.kesu(f)); };
    if (P.dead || d > 95) { R.to = (R.to ?? 0) + dt; if (P.dead && R.to > 3 || R.to > 7) { delete Sv.noro[o.h]; this.sm = 0; this.c.save(); this.oto('world/steam', o, { dB: 6, max: 200 }); if (!P.dead) this.c.tip('狼煙が消された', 2.8); owaru(); } return; } R.to = 0;
    for (const f of iki) { f.home.set(P.pos.x, P.pos.y, P.pos.z); if (H(f.pos.x - P.pos.x, f.pos.z - P.pos.z) < 30) f.aggro = 1; else f.back = 1; if (R.w && T - R.w0 > 45 && H(f.pos.x - P.pos.x, f.pos.z - P.pos.z) > 16) { f.dead = 1; this.c.kesu(f); } }
    if (R.w < 2 && R.N.owari && (R.w === 0 ? R.t < 0 : iki.length <= 1 && R.t < 0)) {
      const lv = o.s.level ?? 1, K = HEI[o.s.region] ?? HEI.shio; if (!K.every(k => this.c.yomu(k))) { R.t = 1; if (R.u > 40) owaru(); return; } const n = R.w ? (lv >= 3 ? 4 : 3) : 3, a0 = R.a ??= rnd(0, 6.28); let m = 0;
      const U = R.N.aida(30, 62), V = []; for (let i = 0; i < 70 && m < n && U.length; i++) { const u = U[random() * U.length | 0], [x, z] = R.N.xz(u), y = R.N.Y[u], a = Math.atan2(x - o.x, z - o.z); if (H(x - P.pos.x, z - P.pos.z) < 22 || !this._toreru(x, z, y) || i < 22 && abs(wrap(a - a0 - R.w * 2.2)) > .7 || i < 54 && !SC.kakure(x, y, z) || V.some(v => H(v[0] - x, v[1] - z) < 1.7) || i < 40 && V.length && V.every(v => H(v[0] - x, v[1] - z) > 14)) continue; V.push([x, z]); const f = this.c.yobu(R.w && m === 0 ? K[2] : K[m % 2], x, z, a + PI, o.s); if (!f) continue; { const E = f.ext; f.ext = { ...E, ai: (q, dt) => this._semeru(q, dt, E) }; } f.home.set(P.pos.x, P.pos.y, P.pos.z); f.back = 1; R.L.push(f); m++; }
      R.w++; R.w0 = T; R.t = 6; if (R.w === 1) { for (let i = 0; i < 3; i++) this.c.ato(i * .42, () => this.oto('impact/metal_hammer', { x: o.x + S(a0) * 40, y: o.y + 4, z: o.z + C(a0) * 40 }, { dB: 7, r: .8, max: 160 })); this.c.tip('敵が狼煙を消しに来る', 3); } R.n += m; return; }
    if (R.w === 2 && !iki.length && R.t < 0) { const n = Sv.mamo = (Sv.mamo ?? 0) + 1; if (R.n) { this.c.tip('守り切った', 3); this.oto('world/fire', o, { dB: 6 }); this.c.kaku(new V3(o.x + S(R.a) * 1.9, W.ground(o.x + S(R.a) * 1.9, o.z + C(R.a) * 1.9, o.y + 1.5), o.z + C(R.a) * 1.9), YM().erabu({ id: 'mamo' + n, region: o.s.region, level: min(5, (o.s.level ?? 1) + 1) }, 'takami'), 'mamo_' + n); this.c.save(); } owaru(); }
  }
  // ---- 火送り
  hiokuri(dt, T) {
    const { ctx, W, S: Sv, YM } = this.c, P = ctx.P, p = P.pos; if ((this.ht = (this.ht ?? 0) - dt) < 0) { this.ht = .9; for (const r of HI) { const d = min(...r.p.map(q => H(q[0] - p.x, q[1] - p.z))), on = this.g.has(r.id); if (on && d > 190 && this.r?.r !== r) { this.g.get(r.id).T.forEach(q => q.g.removeFromParent()); this.g.delete(r.id); } if (!on && d < 150 && W.loaded?.(r.p[0][0], r.p[0][1]) !== false) this.g.set(r.id, { kind: 'hi', r, T: r.p.map(([x, z], i) => { const [u, v] = this._yokeru(x, z), y = W.ground(u, v, W.raw(u, v) + 1.2); return { x: u, z: v, y, g: this._tate('tou', u, v, y, i * 1.7), w: 0 }; }) }); } }
    let near = null, nd = 90; for (const o of this.g.values()) { if (o.kind !== 'hi') continue; const sumi = Sv.hi[o.r.id], R = this.r?.o === o ? this.r : null; o.T.forEach((q, i) => { const d = H(q.x - p.x, q.z - p.z), w = sumi ? .62 : R ? (i < R.i ? .62 * (i === R.i - 1 ? .35 + .65 * R.t / R.t0 : 1) : 0) : i === 0 ? .34 : 0; q.w += (w - q.w) * ex(6, dt); if (q.w > .04) this.honoo(q, q.x, q.y + 1.30, q.z, q.w, d); if (!i && !sumi && !R && d < nd) { nd = d; near = [o, q]; } }); }
    const R = this.r; if (!R) { if (near) { const [o, q] = near; this._hi(0, q.x, q.y + 1.6, q.z, .20); if (nd < 40) (Sv.hm ??= {})[o.r.id] = 1; if (nd < 12) this.hajimete('hi', '火送り　灯に触れて、次の灯へ\n火が消える前に走り継ぐ', 3); if (nd < TOU && abs(p.y - q.y) < 2.4 && !P.dead && !(this.hk > T)) { this.r = { o, r: o.r, i: 1, t: 0, t0: 1 }; this._tsugi(q); } } else this._hi(0, 0, 0, 0, 0); return; }
    R.t -= dt; const q = R.o.T[R.i], d = H(q.x - p.x, q.z - p.z); this._hi(0, q.x, q.y + 1.5, q.z, .25 + .75 * max(0, R.t / R.t0)); { const h = P.body.wp?.('handL', this.v8 ??= new V3()) ?? p; this.honoo(this.te9 ??= {}, h.x, h.y + .02, h.z, .17, 0); if ((this.hb = (this.hb ?? 0) - dt) < 0) { this.hb = .16; ctx.FX?.put?.(6, { x: h.x, y: h.y + .15, z: h.z }, { x: rnd(-.3, .3), y: rnd(.6, 1.4), z: rnd(-.3, .3) }, rnd(.012, .022), [3.2, 1.2, .3], 1, rnd(.5, .9), { g: 1.2, d: .8, em: 1 }); } }
    if (d < TOU + .25 && abs(p.y - q.y) < 2.6) { R.i++; if (R.i >= R.o.T.length) { Sv.hi[R.r.id] = 1; const n = Object.keys(Sv.hi).length; this.oto('world/fire', q, { dB: 8 }); ctx.spark?.(new V3(q.x, q.y + 1.6, q.z), 26); this.c.vib?.(24); this.c.tip('火送り　灯がつながった', 3); const a = R.r.a ?? 0, x = q.x + S(a) * 1.5, z = q.z + C(a) * 1.5; this.c.kaku(new V3(x, W.ground(x, z, q.y + 1.2), z), YM().erabu({ id: R.r.id, region: R.r.region, level: min(5, R.r.level + 1) }, 'takami'), R.r.id + '_y'); this.c.save(); this.r = null; this._hi(0, 0, 0, 0, 0); return; } this._tsugi(q); return; }
    if (R.t < 0 || P.dead) { this.r = null; this.hk = T + 2.5; this.oto('world/steam', q, { dB: 6, max: 120 }); this._hi(0, 0, 0, 0, 0); if (!P.dead) this.c.tip('火が消えた', 2); }
  }
  _yokeru(x, z) { const { W } = this.c; for (const [u, v] of [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6], [2.8, 2], [-2.8, 2], [2.8, -2], [-2.8, -2], [4.5, 0], [-4.5, 0], [0, 4.5], [0, -4.5]]) if (this._toreru(x + u, z + v, W.raw(x + u, z + v))) return [x + u, z + v]; return [x, z]; }
  _tsugi(q) { const R = this.r, n = R.o.T[R.i]; R.t = R.t0 = H(n.x - q.x, n.z - q.z) / (5.2 + .12 * R.r.level) + 4.4 + max(0, n.y - q.y) * .18 + max(0, q.y - n.y) * .16; this.oto('world/fire', q, { dB: 6 }); this.c.vib?.(10); this.c.ctx.spark?.(new V3(q.x, q.y + 1.5, q.z), 10); }
  get HI9() { return HI; } toride9() { return this.c.W.sites.filter(toride); }
  tick(dt, T) { this.T9 = T; this.fukuro(dt, T); this.noroshi(dt, T); this.torikaeshi(dt, T); this.hiokuri(dt, T); }
  /** 地図の印：狼煙・見つけた火送りの起点・継ぎ終えた道 */
  chizu() { const { S: Sv } = this.c; return [...Object.values(Sv.noro).map(k => [k[0], k[2], 'noro']), ...HI.filter(r => Sv.hi[r.id] || Sv.hm?.[r.id]).map(r => [r.p[0][0], r.p[0][1], 'hi', Sv.hi[r.id] ? r.p : null])]; }
  kazu() { return [Object.keys(this.c.S.noro).length, Object.keys(this.c.S.hi).length, this.c.S.fuku ?? 0]; }
}
