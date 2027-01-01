// 昇降台（オーナー 12/31「落ちたら自分で上がっていく気流が乗りにくい。各所にリフトを」、docs/92）：都の下の陸の 47 か所。空から垂れた鎖に下がる、星の絵の皿。乗って立っているだけで、都の床まで上がる
//  いつも下で待つ。人が降りて離れると、空で下りて来る。形は天球儀の星の台（hoshi）。近い五台だけ、本物の形と当たりを持つ。鎖と灯は、遠くからも縦の筋に見える（全部で二つの命令）
import { THREE } from '../engine.js';
import { O } from './kazu.js';
import { ue } from './riku.js';
import { DAI } from './nobori_oki.js'; import { saraKata, WA } from './nobori_kata.js';
const V3 = THREE.Vector3, { min, max, abs, hypot: H, sin: S, cos: C, PI } = Math, wrap = a => Math.atan2(S(a), C(a)), cl = (x, a, b) => min(b, max(a, x));
const R = 3.05, K = 1.45, KAGI = 7.2, SORA = 150, TOMO = 13, IKUTSU = 5; // 台の半径、形の倍、皿から鉤まで、着く床から鎖の上の端まで、灯の間、近くに置く数
const HAYA = 21, MATU = .6, SUBERU = 7; // 上る速さ m/s、乗ってから動くまで秒、横へ滑る速さ
/** 始めと終わりを 1.3 秒ずつ均した進み。返り 0〜1 */
const susumi = (t, T, a = 1.3) => { const v = 1 / (T - a); return t <= 0 ? 0 : t >= T ? 1 : t < a ? v * t * t / (2 * a) : t > T - a ? 1 - v * (T - t) ** 2 / (2 * a) : v * (t - a / 2); };
export class Nobori {
  constructor(k) { this.k = k; this.c = k.c; this.L = DAI.map(([x, z, y, tx, tz], i) => { const b = ue(x, z) + .42, h = y - b, T = max(5.2, h / HAYA + 1.3), l = H(tx - x, tz - z); return { i, x, z, y, tx, tz, b, h, T, l, U: l / SUBERU + 1.3, st: 0, t: 0, p: [x, b, z], nx: (tx - x) / l, nz: (tz - z) / l }; }); this.sara = []; this.kazari(); for (let i = 0; i < IKUTSU; i++) this.sara.push(this.tsukuru()); this.n = 0; }
  tsukuru() { const k = this.k, o = k.mono('hoshi', 0, -500, 0, 0, K), m9 = o.children[0], e9 = k.t.M.K1.hoshi, p = k.yuka(o, R, R, R), hi = [0, 1].map(() => { const g = k.mono('hidai', 0, -500, 0, 0, .62), f = k.honoo(0, -500, 0, .85), w = k.kabe(0, 0, .55, .55, 0, -9, -8); w.off = true; return { g, f, w }; }); m9.geometry = saraKata(e9); m9.scale.setScalar(1); o.visible = false; p.off = true; return { o, p, hi, d: null }; }
  /** 台 s を d の受け持ちにする（null で仕舞う） */
  ateru(s, d) { if (s.d) s.d.s = null; s.d = d; s.p.off = !d; s.p.y0 = s.p.y1 = -9999; s.o.visible = !!d; for (const [j, h] of s.hi.entries()) { h.g.visible = h.f.visible = !!d; h.w.off = !d; if (!d) continue; const m = j ? 1 : -1, x = d.x + d.nx * 1.6 + d.nz * m * 4.4, z = d.z + d.nz * 1.6 - d.nx * m * 4.4 /* 崖の側：乗った人の目の前を塞がない */, y = ue(x, z) - .06; h.g.position.set(x, y, z); h.f.position.set(x, y + 1.80, z); h.w.x = x + O.x; h.w.z = z + O.z; h.w.bot = y + O.y - 1; h.w.top = y + O.y + 1.9; } if (d) { d.s = s; s.p.goto(...d.p, Math.atan2(d.nx, d.nz)); } }
  /** 鎖（一本の主と、皿の縁からの三本）と、灯 */
  kazari() {
    const n = this.L.length, quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); return g; };
    { const g = quad(), a = this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 4), b = this.b = new THREE.InstancedBufferAttribute(new Float32Array(n * 12), 3); a.setUsage(THREE.DynamicDrawUsage); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('A', a); g.setAttribute('B', b); g.instanceCount = n * 4;
      const m = new THREE.ShaderMaterial({ transparent: true, side: 2, fog: false, uniforms: { s: { value: new V3(-.55, .62, .56) } }, vertexShader: 'attribute vec4 A; attribute vec3 B; varying vec2 v; varying float w,D,Y9; varying vec3 r9; void main(){ vec3 d=B-A.xyz; float L=length(d); d/=L; vec3 q=mix(A.xyz,B,position.y); float dc=distance(q,cameraPosition); Y9=smoothstep(850.,905.,q.y); w=max(A.w,dc*.00085); vec3 r=normalize(cross(d,cameraPosition-q)); r9=r; v=vec2(position.x*w/A.w,(1.-position.y)*L/(A.w*4.2)); D=dc; w=A.w; gl_Position=projectionMatrix*viewMatrix*vec4(q+r*position.x*max(A.w,dc*.00085),1.); if(A.w<.14&&dc>150.) gl_Position=vec4(2.,2.,2.,1.); }',
        fragmentShader: `varying vec2 v; varying float w,D,Y9; varying vec3 r9; uniform vec3 s;
void main(){ float fw=fwidth(v.y), far=smoothstep(.25,.9,fw); vec2 p=vec2(v.x,0.); float a=0., n=0., h=0.;
 /* 一つおきに、輪を正面から見た環と、横から見た棒。環は 1.3、棒は 1.5 の長さで、噛み合う */
 float i=floor(v.y), f=v.y-i-.5; if(mod(i,2.)<.5){ vec2 e=vec2(v.x/.92,f/.74); float l=length(e); float t=abs(l-.72)/.26; a=step(t,1.); h=(l-.72)/.26*sign(v.x)*(abs(v.x)>.3?1.:.4); n=sqrt(max(0.,1.-t*t)); }
 { float g=mod(i,2.)<.5?(abs(f)>.5-.30?1.:0.):1.; float t=abs(v.x)/.27, u=mod(i,2.)<.5?.5-abs(f):0.; if(g>.5&&t<1.&&(mod(i,2.)>.5||u<.24)){ float n2=sqrt(max(0.,1.-t*t)); if(n2>n||a<.5){ a=1.; n=n2; h=v.x/.27; } } }
 float li=max(0.,dot(normalize(r9*h+normalize(vec3(-r9.z,.25,r9.x))*n),s)), ru=fract(sin(i*12.9)*43758.5); vec3 c=mix(vec3(.118,.088,.052),vec3(.062,.056,.050),ru)*(.34+1.5*li); c+=vec3(.30,.26,.20)*pow(li,7.)*(.5+.5*ru); c*=mix(.45,1.,smoothstep(.0,.55,n)); /* 鍛えた鉄：地は暗く、当たる所だけ擦れて光る。輪の縁は陰に回る */ c*=mix(.40,1.,Y9); /* 谷の底は日が届かない */
 vec3 cf=vec3(.125,.098,.066); float al=mix(a,.62*step(abs(v.x),1.),far); c=mix(c,cf,far); float k=1.-exp(-D*.0022); c=mix(c,vec3(.62,.60,.57),k*.85); al*=1.-smoothstep(420.,760.,D); if(al<.02) discard; gl_FragColor=vec4(c,al); }` });
      const o = this.kusari = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 5; this.k.R.scene.add(o); (this.k.sj ??= []).push(o); }
    { const M = [], g = quad(); for (const d of this.L) { const top = d.y + SORA; for (let y = d.b + 5; y < d.y + 60; y += TOMO) M.push([d.i, y, top]); for (let j = 0; j < 3; j++) M.push([d.i, -1 - j, top]); } this.M = M; const a = this.la = new THREE.InstancedBufferAttribute(new Float32Array(M.length * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('A', a); g.instanceCount = M.length;
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: this.k.R.time }, vertexShader: 'attribute vec4 A; varying vec2 v; varying float k,D; uniform float t; void main(){ v=vec2(position.x,position.y*2.-1.); D=distance(A.xyz,cameraPosition); float s=A.w*max(1.,D*.0125); k=A.w>0.?(.86+.14*sin(t*(5.+fract(A.x*.37)*3.)+A.y*7.))*(1.-smoothstep(480.,820.,D)):0.; vec4 m=viewMatrix*vec4(A.xyz,1.); m.xy+=v*s; m.z+=.12; gl_Position=k>0.?projectionMatrix*m:vec4(2.,2.,2.,1.); }',
        fragmentShader: 'varying vec2 v; varying float k,D; void main(){ float r=length(v); if(r>1.) discard; float c=smoothstep(.20,.07,r), h=pow(1.-r,2.6); /* 明るい空の前でも読めるよう、芯のまわりを暗く縁取る */ vec3 q=(vec3(2.6,1.45,.48)*c+vec3(1.05,.50,.13)*h*.62)*k; gl_FragColor=vec4(q,clamp(c*.95+h*.42,0.,1.)*k); }' });
      const o = this.tomo = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 8; this.k.R.scene.add(o); this.k.sj.push(o); }
    for (const d of this.L) this.kaku(d);
  }
  /** 台 d の鎖と灯を、いまの高さで書き直す */
  kaku(d) { const a = this.a.array, b = this.b.array, [x, y, z] = d.p, X = x + O.x, Y = y + O.y, Z = z + O.z, i = d.i * 4, sx = (d.x + d.tx) / 2 + O.x, sy = d.y + SORA + O.y, sz = (d.z + d.tz) / 2 + O.z, w = (j, p, q, r) => { a.set([...p, r], (i + j) * 4); b.set(q, (i + j) * 3); }; w(0, [X, Y + KAGI, Z], [sx, sy, sz], .25); const e = Math.atan2(d.nx, d.nz); for (let j = 0; j < 3; j++) { const t = e + j * 2 * PI / 3; /* 乗る側（都と反対）には鎖を置かない */ w(j + 1, [X + S(t) * WA.r * K, Y + WA.y * K, Z + C(t) * WA.r * K], [X, Y + KAGI, Z], .115); }
    if (!this.M) return; const l = this.la.array; for (let m = d.m0 ??= this.M.findIndex(q => q[0] === d.i); m < this.M.length && this.M[m][0] === d.i; m++) { const q = this.M[m], o = m * 4; if (q[1] < 0 && q[1] > -4) { const t = e + (-1 - q[1]) * 2 * PI / 3; l.set([X + S(t) * WA.hi * K, Y + .33, Z + C(t) * WA.hi * K, .30], o); /* 灯は、縁を挟む金具の外の脇。高くすると人の頭に重なる */ } else { const u = (q[1] - (y + KAGI)) / (d.y + SORA - y - KAGI); l.set([X + (sx - X) * u, q[1] + O.y, Z + (sz - Z) * u, u > .01 ? .46 : 0], o); } } }
  /** (x,z) に一番近い台を、f() が真の間は動かさない（乗っても、その場に居る）。動いている途中では止めない */
  tomeru(x, z, f) { const d = this.L.reduce((a, b) => H(b.x - x, b.z - z) < H(a.x - x, a.z - z) ? b : a); d.tome = f; return d; }
  noru(d) { const P = this.c.P, q = P.pos; return !P.dead && !P.gl && !P.cl && !P.swim && H(q.x - O.x - d.p[0], q.z - O.z - d.p[2]) < R + .1 && abs(q.y - O.y - d.p[1]) < (P.inAir ? 3.4 : .8) && q.y - O.y > d.p[1] - .8; }
  tick(dt) {
    const c = this.c, P = c.P, q = P.pos, X = q.x - O.x, Z = q.z - O.z, Yp = q.y - O.y; this.kusari.visible = this.tomo.visible = q.z < -2590; let kaita = 0;
    if ((this.n = (this.n + 1) % 20) === 1) { const N = this.L.map(d => [H(d.p[0] - X, d.p[2] - Z) - (d.st ? 400 : 0), d]).filter(v => v[0] < 95 && (v[1].st || Yp < -20)) /* 都の上を歩いている間は、下の皿は要らない */.sort((a, b) => a[0] - b[0]).slice(0, IKUTSU).map(v => v[1]); for (const s of this.sara) if (s.d && !N.includes(s.d)) this.ateru(s, null); for (const d of N) if (!d.s) { const s = this.sara.find(s => !s.d); if (s) this.ateru(s, d); } }
    if (this.n % 5 === 1) { const w = c.cam.yaw; this.muku = Yp < -20 && !P.gl && this.sara.some(({ d }) => d && !d.st && H(d.x - X, d.z - Z) < 22 && abs(wrap(Math.atan2(d.x - X, d.z - Z) - w)) < .8); } /* 下で待つ台へ、目が向いている（22m 以内、45 度） */
    for (const s of this.sara) { const d = s.d; if (!d) continue; const on = this.noru(d); d.t += dt; let [x, y, z] = d.p;
      if (d.st === 0) { if (!on || P.inAir || d.tome?.()) d.t = 0; else if (d.t > MATU && c.mode === 'play') { d.st = 1; d.t = 0; this.k.oto('world/chain', d.x, d.b, d.z, 8, .62); c.A.bell?.(.35); c.ctx.shake?.(.10); } if (!on && !d.tome?.() && Yp < -40 && H(X - d.x, Z - d.z) < 16 && !(c.S.osh?.dai) && c.mode === 'play') { (c.S.osh ??= {}).dai = 1; c.tip('', 4); } }
      else if (d.st === 1) { const u = susumi(d.t, d.T); y = d.b + (d.h + 1.25) * u; if (d.t >= d.T) { d.st = 2; d.t = 0; } if ((d.o9 = (d.o9 ?? 0) + dt) > 1.9) { d.o9 = 0; this.k.oto('world/chain', x, y, z, 1, .8); } }
      else if (d.st === 2) { const u = susumi(d.t, d.U), e = max(0, (u - .72) / .28); x = d.x + (d.tx - d.x) * u; z = d.z + (d.tz - d.z) * u; y = d.y + 1.25 - 1.13 * e * e * (3 - 2 * e); if (d.t >= d.U) { d.st = 3; d.t = 0; this.k.oto('impact/stone_axe', x, y, z, -4, .6); c.ctx.shake?.(.08); } }
      else if (d.st === 3) { if (on) d.t = min(d.t, 1.5); /* 人が降りるまで待つ */ if (d.t > 3.2) { d.st = 4; d.t = 0; this.k.oto('world/chain', x, y, z, 2, .7); } }
      else if (d.st === 4) { const u = susumi(d.t, d.U), v = susumi(d.t - d.U, d.T * .8), e = min(1, u / .28); x = d.tx + (d.x - d.tx) * u; z = d.tz + (d.z - d.tz) * u; y = v > 0 ? d.b + (d.h + 1.25) * (1 - v) : d.y + .12 + 1.13 * e * e * (3 - 2 * e); if (d.t >= d.U + d.T * .8) { d.st = 0; d.t = 0; } }
      if (d.st === 4 && on && !d.nose) { /* 空で下りる台に飛び乗った：そのまま下へ運ぶ */ d.nose = 1; } if (!d.st) d.nose = 0;
      const dx = x - d.p[0], dy = y - d.p[1], dz = z - d.p[2]; if (dx || dy || dz) { d.p[0] = x; d.p[1] = y; d.p[2] = z; const m = [q.x, q.y, q.z]; s.p.goto(x, y, z, Math.atan2(d.nx, d.nz)); this.kaku(d); kaita = 1;
        if (on) { /* 上の人：跳んでいても、縁へ寄っても、置いて行かない */ q.x = m[0] + dx; q.z = m[2] + dz; q.y = P.inAir ? m[1] + dy : y + O.y; P.fy = P.inAir && P.fy !== undefined ? P.fy + dy : undefined; const ex = q.x - O.x - x, ez = q.z - O.z - z, l = H(ex, ez), L = R - .55; if (l > L) { q.x = O.x + x + ex / l * L; q.z = O.z + z + ez / l * L; } P.nori9 = 3; P.okT = c.T; } }
      if (on && (d.st === 1 || d.st === 2)) { P.nori9 = 3; const m = c.cam; if (d.st === 1 && d.t < 3.4 && c.T - (m.man ?? -9) > .6) m.yaw = wrap(m.yaw + cl(wrap(Math.atan2(d.nx, d.nz) - m.yaw), -1, 1) * (1 - Math.exp(-1.5 * dt))); /* 上りながら、都の下側と、着く街を見せる。指が触れていれば任せる */ } }
    if (kaita) { this.a.needsUpdate = this.b.needsUpdate = this.la.needsUpdate = true; }
    if (this.n === 1) for (const d of this.L) if (d.st && !d.s) { d.st = 0; d.t = 0; d.p = [d.x, d.b, d.z]; this.kaku(d); this.a.needsUpdate = this.b.needsUpdate = this.la.needsUpdate = true; } /* 遠くへ離れたら、下へ戻しておく */
  }
}
