// 灯が人を探す（docs/101 の 12、docs/103）。灯は二つに割れた塔の灯。向きはどちらも W.shioTou.kaku(T) が元（一周 16 秒）
//  堤から岩山まで：塔の頂の光が、前と後ろの二本で原を掃く（8 秒ごと）。塩の者は光の前に伏せる。遠いので、人は見つからない。伏せる決まりを、ここで先に見る
//  港：塔の中腹の籠の灯。陸の側は遅く、海の側は速く回る（一周は同じ 16 秒）
//  光が来ると、港の者は手を止めて伏せる。伏せている間は何も見ない。人を見つけるのは灯だけ
//  光が主人公に当たると、回るのをやめて、その上で止まり、青白から熱い色へ変わる。初めての時だけ、伏せていた全員が顔を上げてこちらを見る
//   歩けば光は遅れて付いて来る。陰へ入るか、光より速く抜ければ、しばらく探してから、また回り出す
//   動かずに居る者は、見つかる：4秒で光が絞られ、伏せていた者が三人ずつ立って来る（橋の灯とは逆の答え）
//  主を討つと、灯は消える。式は engine.js の mawaruHiと tgOb（空気の中の帯）。描く命令は、灯の芯の一つだけ
import { G } from '../engine.js';
import { clip } from '../char.js';
import { STF } from '../moves_foes.js';
import { M } from '../moves.js';
import { TAMA } from '../oogata.js';
import { THREE } from '../engine.js';
import { kurasa } from '../tenkuu/kincho.js';
const { hypot: H, atan2, min, max, abs, sin: S, cos: C, PI } = Math, wrap = a => atan2(S(a), C(a)), nami = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const TOU = [835.4, 57.28, 2079.41], UE = [847, 184, 2096], MINATO = [604, 890, 1826, 2140], NOHARA = [540, 800, 1405, 1826]; // 籠の灯の芯・頂の灯の芯・港の四隅・堤から岩山の四隅（x0 x1 z0 z1）
const IRO = [[.80, .93, 1.0], [1, .72, .40]], uchi = (p, q, h) => p.x > q[0] && p.x < q[1] && p.z > q[2] && p.z < q[3] && p.y < h;
/** 灯の芯：籠の中の硝子の輪。こちらを向いた瞬間だけ、強く光って滲む。k＝こちらを向いた割合、z＝玉の半径（m） */
const shin = () => { const g = TAMA(), m = g.material; m.uniforms.k = { value: 0 }; m.uniforms.z = { value: 4 }; m.fragmentShader = `varying vec3 n,e; uniform vec3 c; uniform float k,z; void main(){ vec2 q=normalize(n).xy, m=q*z; float f=max(0.,dot(normalize(n),normalize(e)));
  float w=1.-smoothstep(.0,.12,abs(m.x)-(.92-.16*m.y*m.y)), h=1.-smoothstep(1.35,1.5,abs(m.y)), y=fract(m.y*2.6+.5), r=smoothstep(.0,.16,y)*smoothstep(1.,.55,y); /* 横に重なる硝子の輪 */ float b=smoothstep(.05,.11,abs(fract(asin(clamp(m.x/.95,-1.,1.))*1.27+.5)-.5)); /* 籠の縦の骨 */
  float s=exp(-m.x*m.x*mix(9.,1.6,k)-m.y*m.y*mix(1.6,.7,k)); vec3 L=mix(c,vec3(1.,.93,.78)*max(c.r,.001),.25+.5*k*s)*(w*h*r*b)*(.18+.5*s+5.*k*s);
  float a=length(m), u=k*(exp(-a*1.1)*1.6+exp(-a*.34)*.30+.5*exp(-abs(m.y)*5.-abs(m.x)*.42))*smoothstep(0.,.35,f); /* 滲みと、横へ伸びる光 */ gl_FragColor=vec4(L+c*(u+.05*exp(-a*.9)*smoothstep(0.,.35,f)),1.); }`; return g; };
const RIKU = 2.98, RIKU_W = 2.10, RIKU_T = .66, HABA = .055, HABA_MAX = 6.5, TODOKU = 300; // 陸の側の始まり（北の東）と広さ・そこに掛ける時の割合・1m 先ごとの半分の幅・幅の上限・届く先
/** 塔の向き（等しい速さ）から、籠の灯の向きへ：陸の側を遅く、海の側を速く。一周の時は変わらない */
export const kago = k => { const u = ((k - RIKU) / (2 * PI) % 1 + 1) % 1; return wrap(RIKU + (u < RIKU_T ? u / RIKU_T * RIKU_W : RIKU_W + (u - RIKU_T) / (1 - RIKU_T) * (2 * PI - RIKU_W))); };
const FUSE = { yaw: 0, tw: 0, hy: -.58, hp: .70, ln: .98, hh: .10, two: 0, fL: [.13, 0, -.26, .9], fR: [-.13, 0, -.34, .9], R: [-.26, -.44, .34], B: [.05, -.10, 1], L: [.05, .30, .30] }, KAO = { ln: .34, hp: -.30, L: [.24, -.30, .32] };
/** 伏せる動き：片腕で頭をかばって両膝をつく。人の形の者だけ */
export const fuseru = k => { const n = 'fuse9_' + k, st = STF[k]; if (M[n]) return n; if (!st) return null; M[n] = clip(st, [{ t: .16, hy: -.12, hp: .3, e: 'out' }, { t: .62, ...FUSE, e: 'io' }, { t: 1, ...FUSE }], { hold: 1, len: 99 }); M['kao9_' + k] = clip(st, [{ t: .02, ...FUSE }, { t: .95, ...FUSE, ...KAO, e: 'io' }, { t: 1.2, ...FUSE, ...KAO }], { hold: 1, len: 99 }); return n; };
const tatsu = f => { if (/^(fuse9|kao9)_/.test(f.cn ?? '')) { f.c = null; f.cn = ''; } };
/** 港に散って立っていた者を、折れ船を解く一組へ寄せる（数は増やさない。番号と種はそのまま。倒した印は番号で覚えている） */
const FUNE = [738, 1993], TOKU = { 8: ['axe', 741, 2004.5, 'chop'], 9: ['spear', 749, 1999, 'chop'], 12: ['axe', 731, 1996, 'chop'], 18: ['axe', 732.5, 2002, 'chop'], 20: ['spear', 727, 2008, 'loot'] };
export function kumikae(W) { const s = W.sites.find(s => s.id === 'shio_lighthouse'); if (!s || s.kk9) return; s.kk9 = 1; for (const i in TOKU) { const [k, x, z, w] = TOKU[i], d = s.foes[i]; if (d?.k !== k) { console.warn('港の組み替え：番号が違う', i, d?.k); continue; } const a = atan2(FUNE[0] - x, FUNE[1] - z); Object.assign(d, { x: x - s.x, z: z - s.z, a, tide: 'low', role: '折れ船を解く', prop: 'axe', job: { k: w, at: [x - s.x, z - s.z, a], mat: 'wood' } }); delete d.path; } }
export class Akari {
  constructor(m) { this.m = m; this.c = m.c; this.a = 1.2; this.k = 0; this.at = 0; this.d = 'mawaru'; this.t = 0; this.yami = 0; this.kr = 0; }
  iru(p) { return uchi(p, MINATO, 34); }
  /** 空へ渡った時：日を戻し、帯を消す（翳りを空へ持ち込まない） */
  sute() { if (!this.kon && !(this.k > 0) && !(this.nk > 0)) return; this.kr = this.k = this.nk = 0; this.kon = this.non = 0; kurasa(this.c.R, 'shio_no', 0); kurasa(this.c.R, 'todai', 0); if (this.g) this.g.visible = false; G.uTouP.value.w = G.uTouG.value.x = 0; if (this.c.R.namari) this.c.R.namari.todai = this.c.R.namari.shio_no = 0; this.d = 'mawaru'; this.tatasu(); }
  /** 灯から見た向きと道のり */
  muki(q) { const x = q.x - TOU[0], z = q.z - TOU[2]; return [atan2(x, z), H(x, z)]; }
  /** 光の中に居て、遮る物が無いか */
  terasu(p) { const [a, l] = this.muki(p); if (l > TODOKU || abs(wrap(a - this.a)) * l > min(1.2 + l * HABA, HABA_MAX)) return 0; const q = (this.v1 ??= p.clone()).set(...TOU), b = (this.v2 ??= p.clone()).copy(p); b.y += 1.15; return this.c.W.ray(b, q, .06) > .985 ? 1 : 0; }
  tick(dt, p) {
    const c = this.c, R = c.R, l0 = H(p.x - TOU[0], p.z - TOU[2]), owari = c.S.slain?.includes('boss_salt'), ok = !owari && !(c.A.fight > 0) && c.W.loaded?.(p.x, p.z) !== false, on = ok && l0 < 330 && p.z > 1800, iru = on && this.iru(p); if (this.tooi(dt, p, ok && !iru && uchi(p, NOHARA, 40))) return;
    this.kr += ((iru ? .40 + .34 * nami(40, 56, H(p.x - 790, p.z - 2112)) /* 主の場の中は、暗くしすぎない */ : 0) - this.kr) * min(1, dt * .9); if (iru || this.kon) { this.kon = iru || this.kr > .01; kurasa(R, 'todai', this.kon ? this.kr : 0); R.namari.todai = this.kon ? this.kr / .74 : 0; }
    this.k += ((on ? 1 : 0) - this.k) * min(1, dt * 1.5); if (this.k < .01) { if (this.g?.visible) { this.g.visible = false; G.uTouP.value.w = G.uTouG.value.x = 0; this.tatasu(); } this.d = 'mawaru'; return; }
    if (!this.g) { this.g = shin(); R.scene.add(this.g); } this.g.visible = true;
    this.t += dt; const [ap, lp] = this.muki(p), v = this.pv(p, dt), T = c.T; let shibo = 1, kyo = 1;
    if ((this.qt = (this.qt ?? 0) - dt) < 0) { this.qt = .08; this.lit = iru && !c.P.dead ? this.terasu(p) : 0; }
    if (this.d === 'mawaru') { const e = wrap(kago(c.W.shioTou?.kaku(T) ?? T * PI / 8) - this.a); this.a = wrap(this.a + max(-1.1 * dt, min(1.1 * dt, e))); /* 止まっていた分は、塔の向きへ追い付く */ this.oto(ap, lp);
      if (this.lit && T > (this.yasu ?? 0)) { this.d = 'tomaru'; this.t = 0; this.ugo = 0; this.nai = 0; this.hajimete = !this.m.s.hi9; c.A.play?.('world/chain', { p: this.pos(), dB: 6, ref: 60, max: 400, r: .55 }); c.A.bell?.(this.hajimete ? .8 : .35, { id: 'shio_hi' }); c.vib?.(this.hajimete ? 30 : 12); if (this.hajimete) { this.m.s.hi9 = 1; c.save?.(); } } }
    else if (this.d === 'tomaru' || this.d === 'mitsuketa') { const e = wrap(ap - this.a), s = (this.t < 1.1 ? .3 : 3.1) * dt / max(20, lp); this.a = wrap(this.a + max(-s, min(s, e))); this.nai = this.lit ? 0 : this.nai + dt; if (v < .7) this.ugo += dt; else this.ugo = max(0, this.ugo - dt * .8);
      const u = this.d === 'mitsuketa' ? 1 : nami(1.4, 4, this.ugo); shibo = 1 - .45 * u; kyo = 1.15 + .85 * u; if (this.d === 'tomaru' && this.ugo > 4) { this.d = 'mitsuketa'; this.tm = 0; this.tk = 0; this.ko = 0; c.A.slam?.(.5, { p: this.pos() }); c.A.growl?.(.5, 1); c.shake?.(.25); }
      if (this.d === 'mitsuketa') { this.tm += dt; if ((this.tk -= dt) < 0 && this.ko < 6) { this.tk = 7; const L = this.L().filter(f => !f.aggro).sort((a, b) => H(a.pos.x - p.x, a.pos.z - p.z) - H(b.pos.x - p.x, b.pos.z - p.z)).slice(0, 3); L.forEach((f, i) => { if (H(f.pos.x - p.x, f.pos.z - p.z) > 60) return; this.ko++; tatsu(f); f.fu9 = 0; f.yT9 = 0; f.mi9 = 1; f.aggro = 1; f.cd = .5 + i * .6; }); } }
      if (this.nai > .7 || c.P.dead || this.tm > 16 && this.d === 'mitsuketa') { this.d = 'sagasu'; this.t = 0; this.a0 = this.a; this.hajimete = 0; this.yasu = this.tm > 16 ? T + 6 : T + .5; this.tm = 0; } }
    else if (this.d === 'sagasu') { this.a = wrap(this.a0 + S(this.t * 2.6) * 9 / max(30, lp) * min(1, this.t)); if (this.lit && this.t > .5 && T > (this.yasu ?? 0)) { this.d = 'tomaru'; this.t = 0; this.nai = 0; this.ugo = 0; } else if (this.t > 3.6) { this.d = 'mawaru'; this.t = 0; this.yasu = T + 2.5; } }
    { const atsu = this.d === 'tomaru' || this.d === 'mitsuketa' ? 1 : 0; this.at += (atsu - this.at) * min(1, dt * 2.2); this.iro(this.at); }
    this.sb = (this.sb ?? 1) + (shibo - (this.sb ?? 1)) * min(1, dt * 4); this.ky = (this.ky ?? 1) + (kyo - (this.ky ?? 1)) * min(1, dt * 4); if (iru) this.hitobito(dt, p); else this.tatasu(); this.utsusu(R, p, iru); }
  iro(u) { const [p, q] = IRO, m = i => p[i] + (q[i] - p[i]) * u; this.ir = [m(0), m(1), m(2)]; G.uTouE.value.set(...this.ir, G.uTouE.value.w); }
  /** 堤から岩山まで：頂の光が掃いて過ぎる。真を返す間は、港の分は動かさない */
  tooi(dt, p, on) {
    const c = this.c, R = c.R, T = c.T; R.namari ??= {}; this.nk = (this.nk ?? 0) + ((on ? 1 : 0) - (this.nk ?? 0)) * min(1, dt * .8); if (this.nk < .01) { if (this.non) { this.non = 0; kurasa(R, 'shio_no', 0); G.uTouP.value.w = G.uTouG.value.x = 0; this.tatasu(); } if (R.namari.shio_no) { R.namari.shio_no = 0; kurasa(R, 'shio_no', 0); } return 0; } R.namari.shio_no = .15 * this.nk;
    if (!on) { kurasa(R, 'shio_no', .15 * this.nk); if (this.non) { this.non = 0; this.tatasu(); G.uTouP.value.w = G.uTouG.value.x = 0; } return 0; } /* 抜けた後の明るさだけを戻す */ this.non = 1; if (this.g) this.g.visible = false; if (this.kon) { this.kr -= this.kr * min(1, dt * .9); this.kon = this.kr > .01; kurasa(R, 'todai', this.kon ? this.kr : 0); R.namari.todai = this.kon ? this.kr / .74 : 0; } this.k = 0; this.d = 'mawaru'; kurasa(R, 'shio_no', .15 * this.nk);
    const mu = q => { const x = q.x - UE[0], z = q.z - UE[2]; return [atan2(x, z), H(x, z)]; }, k0 = c.W.shioTou?.kaku(T) ?? T * PI / 8, [ap, lp] = mu(p), e0 = wrap(ap - k0), a = abs(e0) < PI / 2 ? k0 : k0 + PI, e = wrap(ap - a); G.uTouP.value.set(...UE, 3.0 * this.nk); G.uTouD.value.set(S(a), C(a), .042, 950); G.uTouE.value.set(...IRO[0], 26); G.uTouG.value.set(.016 * this.nk, .36, .055, 20);
    const U = G.uTouH.value; let n = 0; const put = (x, z, r, t) => { if (n < 12) U[n++].set(x, z, r, t); }; if (abs(e) * lp < 70) { put(p.x, p.z, .30, p.y + 1.72); const F = c.foes.filter(f => !f.dead && f.body?.root?.visible && H(f.pos.x - p.x, f.pos.z - p.z) < 26).slice(0, 5); for (const f of F) put(f.pos.x, f.pos.z, .30 * f.sc, f.pos.y + (f.fu9 && f.c ? 1.0 : 1.75) * f.sc); if (this.bt === undefined || T - this.bt > .5 || T < this.bt) { this.bt = T; this.B = this.hashira(p); } for (const q of this.B) put(...q); } for (; n < 12; n++) U[n].z = 0;
    const q = e > 0 && e < .5; if (q && !this.ot) c.A.play?.('amb/gust', { p: this.pos(), dB: -4, ref: 200, max: 900, r: .7 }); this.ot = q;
    for (const f of c.foes) { if (f.dead || f.boss || f.chief || !f.home || !uchi(f.home, NOHARA, 40) || f.kind === 'saltstatue' || f.def?.koto) continue; if (f.aggro || f.hp < f.max) { if (f.fu9) { tatsu(f); f.fu9 = 0; f.path = f.fp9; } continue; } const [b, l] = mu(f.pos), d = (b - k0) - PI * Math.round((b - k0) / PI) /* 正なら、これから来る。二本の近い方 */, w = min(1.2 + l * .042, 26) / l; this.fuse(f, d < .62 + w && d > -(w + .08), wrap(b - f.face), dt); } return 1; }
  pos() { return (this.v3 ??= this.c.P.pos.clone()).set(...TOU); }
  pv(p, dt) { const v = H(p.x - (this.px ?? p.x), p.z - (this.pz ?? p.z)) / max(dt, 1e-3); this.px = p.x; this.pz = p.z; return this.vv = (this.vv ?? 0) + (min(v, 9) - (this.vv ?? 0)) * min(1, dt * 6); }
  /** 光が頭の上へ来る前から、灯の台の軋む音が近づく */
  oto(ap, lp) { const e = wrap(ap - this.a), q = e > 0 && e < .55; if (q && !this.ot) this.c.A.play?.('world/creak', { p: this.pos(), dB: 5, ref: 60, max: 320, r: .5 }); this.ot = q; }
  L() { return this.c.foes.filter(f => !f.dead && !f.boss && !f.chief && f.home && this.iru(f.home) && f.kind !== 'saltstatue'); }
  /** 港の者：光の前に伏せ、過ぎれば立つ */
  hitobito(dt, p) {
    const c = this.c, tome = this.d !== 'mawaru'; for (const f of this.L()) {
      if (f.aggro || f.hp < f.max || f.mi9) { if (f.fu9) { tatsu(f); f.fu9 = f.fk9 = 0; } if (f.mi9 && !f.aggro) f.mi9 = 0; continue; } const [a, l] = this.muki(f.pos), e = wrap(a - this.a) /* 正なら、これから来る */, w = min(1.2 + l * HABA, HABA_MAX) / l, zenbu = this.hajimete && this.d === 'tomaru', q = zenbu || e < .42 + w && e > -(w + .10), n = fuseru(f.kind);
      if (q) { f.yT9 = c.T + .4; if (!f.fu9) { f.fu9 = 1; f.fT9 = c.T + (zenbu ? .1 + Math.random() * .5 : 0); f.fp9 = f.path; } if (n && c.T > f.fT9 && !/^(fuse9|kao9)_/.test(f.cn ?? '')) f.play(n, .15); if (f.J || f.kind === 'resident') { /* 仕事の者（jobs.js）：手を止めた扱いにすると、動きの時計も止まるので、こちらで進める */ f.sus = .4; if (f.c && /^(fuse9|kao9)_/.test(f.cn)) f.t += dt; } f.path = [[f.pos.x, f.pos.z]]; f.pi = 0; f.back = 0;
        if (zenbu && n && this.t > .9 + min(1.2, H(f.pos.x - p.x, f.pos.z - p.z) * .02) && !f.fk9) { f.fk9 = 1; f.play('kao9_' + f.kind, .2); } const m = f.fk9 ? wrap(atan2(p.x - f.pos.x, p.z - f.pos.z) - f.face) : wrap(a - f.face); /* 灯に背を向ける。顔を上げた者は、こちらを向く */ f.face += m * min(1, dt * (f.fk9 ? 4 : 3)); }
      else if (f.fu9) { tatsu(f); if (f.sus) f.sus = 0; f.fu9 = 0; f.fk9 = 0; f.path = f.fp9; f.pi = 0; f.fp9 = null; f.yT9 = c.T + (tome ? .4 : 1.1); } else if (this.d === 'mitsuketa') { f.yT9 = c.T + .4; if (f.sus > .2) f.sus = .2; } /* 灯が呼んだ者だけが来る（同時に六人まで） */ } }
  /** 前触れの光に伏せる（一人ぶん）。q＝いま伏せるか、m＝光へ背を向けるまでの角 */
  fuse(f, q, m, dt) { const c = this.c, n = fuseru(f.kind), fu = /^fuse9_/.test(f.cn ?? ''); if (q) { f.yT9 = c.T + .4; if (!f.fu9) { f.fu9 = 1; f.fp9 = f.path; } if (n && !fu) f.play(n, .15); if (f.J || f.kind === 'resident') { f.sus = .4; if (f.c && fu) f.t += dt; } f.path = [[f.pos.x, f.pos.z]]; f.pi = 0; f.back = 0; f.face += m * min(1, dt * 3); } else if (f.fu9) { tatsu(f); if (f.sus) f.sus = 0; f.fu9 = f.fk9 = 0; f.path = f.fp9; f.pi = 0; f.fp9 = null; f.yT9 = c.T + .8; } }
  tatasu() { for (const f of this.c.foes) if (f.fu9) { tatsu(f); f.fu9 = f.fk9 = 0; f.path = f.fp9; f.fp9 = null; } }
  /** 帯の形と、影を落とす柱 */
  utsusu(R, p, iru) {
    const c = this.c, u = G.uTouP.value, k = this.k * this.ky, sh = this.sb, T = c.T, yu = .97 + .03 * S(T * 11) * S(T * 7.3); u.set(...TOU, iru ? 3.4 * k * yu : 0); G.uTouD.value.set(S(this.a), C(this.a), HABA * sh, TODOKU); G.uTouE.value.w = HABA_MAX * sh;
    const cam = R.cam.position, lc = H(cam.x - TOU[0], cam.z - TOU[2]), ca = abs(wrap(atan2(cam.x - TOU[0], cam.z - TOU[2]) - this.a)), m = nami(HABA * sh * 2.1 + 3 / max(lc, 8), .01, ca), z = 3 + 15 * m, M = this.g.material.uniforms;
    /* 空気の中の帯（engine.js の tgOb）。描く命令は使わない */ G.uTouG.value.set(.062 * k * yu, .30, .050, 5); this.g.position.set(...TOU); this.g.scale.setScalar(z); M.z.value = z; M.k.value = m; M.c.value.set(...this.ir).multiplyScalar(2.2 * k);
    if (!iru) return; const U = G.uTouH.value; let n = 0; const put = (x, z, r, t) => { if (n < 12) U[n++].set(x, z, r, t); }, [ap, lp] = this.muki(p); put(p.x, p.z, .30, p.y + 1.72);
    if (abs(wrap(ap - this.a)) * lp < 34) { const F = []; for (const f of c.foes) if (!f.dead && f.body?.root?.visible) { const d = H(f.pos.x - p.x, f.pos.z - p.z); if (d < 26) F.push([d, f]); } F.sort((a, b) => a[0] - b[0]); for (const [, f] of F.slice(0, 5)) put(f.pos.x, f.pos.z, .30 * f.sc, f.pos.y + (f.fu9 && f.c ? 1.0 : 1.75) * f.sc);
      if (this.bt === undefined || T - this.bt > .5 || T < this.bt) { this.bt = T; this.B = this.hashira(p); } for (const q of this.B) put(...q); } for (; n < 12; n++) U[n].z = 0; }
  /** 近くの、影を落とす物（岩・柱・船の骨・壁）。壁は、いくつかの丸に分ける */
  hashira(p) { const W = this.c.W, m = new Set(), O = []; for (let z = -16; z <= 16; z += 8) for (let x = -16; x <= 16; x += 8) for (const q of W.grid.at(p.x + x, p.z + z)?.c ?? []) m.add(q); for (const q of m) { if (q.off || q.thin) continue; const g = W.raw(q.x, q.z), h = q.top - g; if (h < .9 || q.bot > g + 1.5) continue; if (q.r) { if (q.r < 6) O.push([H(q.x - p.x, q.z - p.z) - q.r - min(3, h) * .8, [q.x, q.z, q.r, q.top]]); continue; } const a = max(q.w, q.l), b = min(q.w, q.l), n = min(4, max(1, Math.round(a / max(.5, b) ))), yo = q.w > q.l; for (let i = 0; i < n; i++) { const s = n > 1 ? (i / (n - 1) * 2 - 1) * max(0, a - b) : 0, X = yo ? q.x + q.c * s : q.x + q.s * s, Z = yo ? q.z - q.s * s : q.z + q.c * s; O.push([H(X - p.x, Z - p.z) - b - min(3, h) * .8, [X, Z, max(b, a / n) * 1.05, q.top]]); } } return O.sort((a, b) => a[0] - b[0]).slice(0, 6).map(q => q[1]); }
}
