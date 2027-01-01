// 導き（docs/30 §4）：六つの地の大きな主。光の筋が世界のどこからでも見え、鐘のもとと、立ち止まった時に、光の粒が一番近い主の方へ流れる
// 昇り（§3）：煙の柱と風穴。帆を広げると昇る。見える煙と、昇れる煙は、必ず同じ物（far.js の柱）
import { Noborimizu } from './noborimizu.js';
import { THREE } from './engine.js';
import { tama } from './habuku.js';
import { michishirube, hashira } from './michishirube.js';
import { Meate } from './meate.js';
import { kesuka } from './mejirushi.js';
import { noHe } from './tenkuu/no_michibiki.js';
const V3 = THREE.Vector3;
/** 歩く道が途方も無く回る所（弔砲島・並び灯の道から山上の艦隊へ、雪の大陸を 5km 以上）では、光を出さない。歩く道が無いのに、遠くを指して歩かせてしまう。途中に未踏の鐘が在れば、そこまでは導く（docs/112） */
const tooi9 = (g, p) => !g.kane && g.michi > 1200 && g.michi > 4 * Math.hypot(g.x - p.x, g.z - p.z);
export const GOALS = [['shio_lighthouse', 'boss_salt', '海の骸', '夜灼きのハルヴァン'], ['ashi_miya', 'boss_ashi_orusu', '息止めの森', '聴罪の母オルセイン'], ['oto_naien', 'boss_oto_mizukagami', '溺れ都', '独りの双騎士'], ['kuro_tatara', 'boss_kuro_kagura', '鐘待ちの浜', '声預かりのゾルムンド'], ['sake_tei', 'boss_sake_uro', '千尋の喉', '海呑みのウルゴーン'], ['shimo_fleet', 'boss_shimo_shigure', '座礁の嶺', '還らずの提督グラスヴェン']];
export class Guide {
  constructor(W, scene, time, S) {
    this.W = W; this.S = S; this.t = time; this.goals = GOALS.map(([id, bid, reg, name]) => { const s = W.sites.find(s => s.id === id); const f = s?.foes?.find(f => f.k === bid), x = s && s.x + (f?.x ?? 0), z = s && s.z + (f?.z ?? 0); return s && { id, bid, reg, name, x, z, y: W.raw(x, z) }; /* 拠点の真ん中でなく、主の居る所 */ }).filter(Boolean); this.k = 0; this.idle = 0; this._pillars(scene); this._stream(scene); this._up(scene);
  }
  done(g) { return this.S.slain.includes(g.bid); }
  left() { return this.goals.filter(g => !this.done(g)); }
  // いちばん近い、まだ葬っていない主
  next(p) { if (p.y !== undefined && p.z <= -2590) { const n = noHe(this, p); if (n) return n; } /* 天空の野：次の鐘→野の主 */ const m = p.y !== undefined && p.z > -2590 /* 導きの道は地上の図。空では引かない（空の地面は引くのが重く、一度に 60〜130ms 止まっていた） */ && michishirube(this, p); if (m) return m; return this.left().sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0] ?? this.last ?? null; }
  /** 六つとも葬った後の行き先（owari.js）：最後の鐘、次に始まりの船。光の筋を一本、そこへ立てる */
  setLast(q) { this.last = q; const i = this.goals.length * 4, a = this.pa.array; a[i + 3] = q ? 1 : 0; if (q) { a[i] = q.x; a[i + 1] = q.y; a[i + 2] = q.z; } }
  /** 六人の主・最後の行き先・（船の後は）まだ灯っていない巨像の、目当ての光（meate.js、docs/95）。pa は [x, y, z, 見せるか]×n で、michishirube.js の hashira も書き込む */
  _pillars(scene) {
    const n = this.goals.length; this.pa = { array: new Float32Array([...this.goals.flatMap(q => [q.x, q.y, q.z, 1]), 0, 0, 0, 0]) }; this.me = new Meate(scene, this.t, n + 7, { taka: 620, haba: .044, futosa: 7, chikai: [60, 190, 0] });
    this.zou = this.W.sites.filter(s => /^kyozou_(shio|ashi|oto|kuro|sake|shimo)$/.test(s.id)).map(s => ({ z: s.id.slice(7), x: s.x, zz: s.z }));
  }
  _stream(scene) {
    this.su = { o: { value: new V3() }, d: { value: new V3(0, 0, 1) }, hg: { value: Array.from({ length: 9 }, () => new V3()) }, tm: { value: 1 } }; // hg：水の通る 9 点（出た所からの差）。道なりに曲がる（docs/112）
    this.mizu = new Noborimizu(this.W, scene, this.t); this.str = this.mizu.o;
  }
  // 昇れる所：煙の柱（半径3.6m・高さ28m）と、拠点の wind:[{x,z,r,h}]
  _up(scene) {
    const W = this.W, C = this.cells = new Map(), add = (x, z, y, r, h, v) => { const o = { x, z, y, r, h, v }; for (let j = Math.floor((z - r) / 32); j <= Math.floor((z + r) / 32); j++) for (let i = Math.floor((x - r) / 32); i <= Math.floor((x + r) / 32); i++) { const k = j * 4096 + i; (C.get(k) ?? C.set(k, []).get(k)).push(o); } return o; };
    const A = W.farLife?.at ?? []; W.upSmoke = []; for (let i = 0; i < A.length; i += 4) { const o = add(A[i], A[i + 2], A[i + 1] - 1.2, 3.6, 28, 5.6); o.kemuri = 1; /* 焚き火の煙。敵の焚き火や拾う物のそばに在るので、歩いて触れただけでは上がらない（game.js） */ W.upSmoke.push(o); } const V = []; for (const s of W.sites) for (const w of s.wind ?? []) { const x = s.x + w.x, z = s.z + w.z, y = W.raw(x, z); add(x, z, y, w.r ?? 4, w.h ?? 24, 7.2); V.push(x, y, z, w.r ?? 4, w.h ?? 24); } this.vents = V.length / 5; W.hashira9 = C; W.hashira = p => { const L = C.get(Math.floor(p.z / 32) * 4096 + Math.floor(p.x / 32)); if (!L) return null; let ke = null; for (const o of L) { const q = p.y - o.y; if (o.v && q > -5 && q < o.h - 4 && Math.hypot(p.x - o.x, p.z - o.z) < o.r) { if (!o.kemuri) return o; ke ??= o; } } return ke; /* 風穴のそばに焚き火が在る時は、風穴が先 */ }; /* p を包む風の柱（uchiage.js が打ち上げる） */
    if (!this.vents) return; const M = 22, n = this.vents * M, a = new Float32Array(n * 4), b = new Float32Array(n * 4); for (let v = 0; v < this.vents; v++) for (let i = 0; i < M; i++) { const k = (v * M + i) * 4; a.set(V.slice(v * 5, v * 5 + 4), k); b.set([V[v * 5 + 4], Math.random(), Math.random(), Math.random()], k); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 0, -.45, 0, 0, .45, 0, 1, 0, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); g.setAttribute('A', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('B', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: 2, uniforms: { t: this.t }, vertexShader: `attribute vec4 A,B; uniform float t; varying vec2 q; void main(){ float D=distance(A.xz,cameraPosition.xz); if(D>260.){ gl_Position=vec4(2.,2.,2.,1.); return; } float u=fract(B.y+t*(.16+.10*B.z)), an=B.w*6.283+t*(1.5+B.z)+u*7., R=A.w*(.25+.7*B.z)*(.7+.5*u); vec3 p=A.xyz+vec3(cos(an)*R,u*B.x,sin(an)*R); bool st=B.z>.62; vec4 v=viewMatrix*vec4(p,1.); float s=st?.035:.16; float r=t*(3.+4.*B.w)+B.y*30.; vec2 e=st?vec2(position.x*s,position.y*60.*s*.4+position.x*1.1):vec2(position.x*cos(r)-position.y*sin(r),position.x*sin(r)+position.y*cos(r))*s; v.xy+=e*(1.+D*.006); q=vec2(st?1.:0.,smoothstep(0.,.08,u)*smoothstep(1.,.75,u)*smoothstep(260.,180.,D)); gl_Position=projectionMatrix*v; }`,
      fragmentShader: `varying vec2 q; void main(){ gl_FragColor=q.x>.5?vec4(vec3(.80,.84,.86),q.y*.22):vec4(vec3(.30,.27,.15),q.y*.9); }` }); const o = this.leaf = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 7; tama(o, c => { for (let i = 0; i < this.vents; i++) { const k = i * 88; /* 一つの風に 22 粒 */ if (Math.hypot(a[k] - c.position.x, a[k + 2] - c.position.z) < 270 + a[k + 3]) return true; } return false; }); /* 260m より遠い粒は、式の中で消える */ scene.add(o);
  }
  // 光の筋を、行く手の坂に沿わせる（平らに流すと、上り坂で地面の中に埋まる）。崖の面は、筋が見える高さまでしか追わない
  // 家の壁のように、左右 0.9m も一緒に塞がる物だけを壁と見る（柱や鐘の門の脚では、筋を切らない）
  _kabe(p, d, a, b, y0, y1) { const W = this.W; if (!W.ray) return false; const e = this.e9 ??= new V3(), q = this.q9 ??= new V3(); for (const s of [0, -.9, .9]) { e.set(p.x + d.x * a - d.z * s, y0, p.z + d.z * a + d.x * s); q.set(p.x + d.x * b - d.z * s, y1, p.z + d.z * b + d.x * s); if (!(W.ray(e, q, .05) < .98)) return false; } return true; }
  /** 9 点をなめらかに繋いだ筋を、m で引けるようにする（出す時に一度だけ） */
  _suji(g) { const o = this.su.o.value, h = this.su.hg.value, P = [], q = j => j < 0 ? [-h[1].x, -h[1].y, -h[1].z] : [h[Math.min(8, j)].x, h[Math.min(8, j)].y, h[Math.min(8, j)].z]; let l = 0; const te = Math.min(1, this.su.tm.value) * 8; for (let i = 0; i <= 96; i++) { const f = Math.min(7.999, i / 96 * te), j = f | 0, x = f - j, y = 1 - x, A = q(j - 1), B = q(j), C = q(j + 1), E = q(j + 2), w = [y * y * y / 6, (3 * x * x * x - 6 * x * x + 4) / 6, (3 * y * y * y - 6 * y * y + 4) / 6, x * x * x / 6], v = [0, 2, 1].map(k => A[k === 0 ? 0 : k] * w[0] + B[k] * w[1] + C[k] * w[2] + E[k] * w[3]), b = [o.x + v[0], o.z + v[1], o.y + v[2]], a = P.at(-1); if (a) l += Math.hypot(b[0] - a[0], b[1] - a[1]); b.push(l); P.push(b); } let m = 1; return [s => { if (P[m - 1][3] > s) m = 1; while (m < P.length - 1 && P[m][3] < s) m++; const a = P[m - 1], b = P[m], t = (s - a[3]) / (b[3] - a[3] || 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }, l]; }
  _ashi(p, dt, g) { const h = this.su.hg.value, d = this.su.d.value, W = this.W, T = this.hT ??= new Float32Array(9), G = this.hG ??= new Float32Array(9), L = 3.25;
    const F = g?.suji; if (F) { /* 焼いた道：高さも曲がりも表のまま。地面は引かない */ const s = this.k < .05 ? 1 : 1 - Math.exp(-dt * 3); for (let i = 1; i < 9; i++) { const q = h[i]; q.x += (F[i * 3] - p.x - q.x) * s; q.y += (F[i * 3 + 1] - p.y - q.y) * s; q.z += (F[i * 3 + 2] - p.z - q.z) * s; } this.tmT = Math.max(.2, g.nagasa / ((g.ma ?? 3.25) * 8) + .04); this.su.tm.value += (Math.min(1.2, this.tmT) - this.su.tm.value) * s; this.ht = 0; return; }
    if ((this.ht = (this.ht ?? 0) - dt) < 0) { this.ht = .15; let y = p.y, tm = 1.2; for (let i = 1; i < 9; i++) { const x = p.x + d.x * i * L, z = p.z + d.z * i * L, r = W.raw(x, z), xm = x - d.x * L / 2, zm = z - d.z * L / 2, gm = Math.max(W.ground(xm, zm, y + 1.8), y - 4) /* 半分の所も踏む：急な石段は、3.25m 先が 3m 上に在る */, g0 = W.ground(x, z, Math.max(y, gm) + 2), g = Math.max(g0 - y > .9 && g0 - r > .5 && !(gm - y > .5 && g0 - gm > .5) ? Math.max(r, Math.min(y, g0)) : g0 /* 棺や箱の上は拾わない。桟橋や石段のように、少しずつ上がる床は拾う */, W.waterLevel?.(x, z) ?? -1e9); if (tm > 1 && isFinite(g)) { if ((g - y > 2.1 && !(gm - y > .5 && gm - y < 2.1 && g - gm < 2.1)) || this._kabe(p, d, (i - 1) * L, i * L, y + 1.1, g + 1.1)) tm = (i - .35) / 8; else y = Math.max(y - 4, g); } G[i] = T[i] = y - p.y; } this.tmT = Math.max(.2, tm); /* 一歩で 2.1m を超えて上がる所は、壁か崖。その上の高さは拾わない（拾うと、筋が空へ伸びる） */
      // 石段や岩の細かな高低は拾わず、地面の上に張った一本の布のようにならす。上りは 1m につき 1.15m（石段）、下りは 0.6m まで
      for (let n = 0; n < 5; n++) { for (let i = 1, q = 0; i < 9; i++) { const v = (q + 2 * T[i] + (T[i + 1] ?? T[i])) / 4; q = T[i]; T[i] = Math.max(v, G[i] - .25); } for (let i = 1; i < 9; i++) T[i] = Math.max(T[i - 1] - L * .6, Math.min(T[i - 1] + L * 1.15, T[i])); } for (let i = 1; i < 9; i++) if (T[i] < G[i] - .08) T[i] = G[i] - .08; /* 這う筋が、段や敷石の下へ沈まないように */ }
    const s = this.k < .05 ? 1 : 1 - Math.exp(-dt * 3); for (let i = 1; i < 9; i++) { const q = h[i]; q.x += (d.x * i * L - q.x) * s; q.y += (T[i] - q.y) * s; q.z += (d.z * i * L - q.z) * s; } this.su.tm.value += ((this.tmT ?? 1.2) - this.su.tm.value) * s; }
  /** 光を一度だけ見せる約束（鐘で休んで立った・地図を閉じた）。出せる時になったら出し、10 秒のうちに出せなければ捨てる */
  yobu() { this.yo = 10; }
  /** 光をいつ見せるか（docs/112 §光の出方）。立ち止まるたびに出すと鬱陶しい（オーナー、r134 の実機）。出すのは四つの時だけ：
   *  約束した時（yobu）・倒す主が減った時／迷った時（40m 歩いて 12m しか離れていない。60 秒に一度まで）／同じ所に 15 秒居て、前に見せてから 90 秒・100m 離れた時（薄く）。一度見せて、そちらへ 30m 進んだ人には、12m 逆へ歩くまで、最後の一つは出さない */
  _itsu(p, dt, moving, calm, g) {
    const t = this.tt9 = (this.tt9 ?? 0) + dt, now = performance.now(), q = this.z9 ??= { t: -1e9, x: 1e9, z: 0, su: 0, mo: 0, ok: 0, px: p.x, pz: p.z, L: [] }; if (now - (this.nw9 ?? now) > 700) { this.idle = 0; } this.nw9 = now; /* 装備や地図から戻った所：立ち止まりは数え直し */
    const n = this.left().length; if (this.nn9 !== undefined && n < this.nn9) this.yobu(); this.nn9 = n;
    if (!calm) { this.nokori = 0; q.L.length = 0; this.idle = 0; return; } if (this.yo > 0) this.yo -= dt; if (this.nokori > 0) this.nokori -= dt; if (!g) return;
    const dx = p.x - q.px, dz = p.z - q.pz, l = Math.hypot(dx, dz); if (l > .5) { q.px = p.x; q.pz = p.z; if (l < 8) { const vx = (g.via?.[0] ?? g.x) - p.x, vz = (g.via?.[1] ?? g.z) - p.z, s = (dx * vx + dz * vz) / (Math.hypot(vx, vz) || 1); if (s > 0) { q.su += s; q.mo = Math.max(0, q.mo - s * .5); } else q.mo -= s; if (q.su > 30) q.ok = 1; if (q.mo > 12) { q.ok = 0; q.su = q.mo = 0; } } else q.L.length = 0; }
    let mayo = 0; { const e = q.L.at(-1); if (!e || Math.hypot(p.x - e[0], p.z - e[2]) >= 2) { q.L.push([p.x, p.y, p.z]); if (q.L.length > 21) q.L.shift(); const a = q.L[0]; mayo = q.L.length > 20 && Math.hypot(p.x - a[0], (p.y - a[1]) * 2, p.z - a[2]) < 12; } } /* 時間でなく歩いた長さで見る：初見の人は、止まり止まり歩く。石段の折り返しは、高さが変わるので数えない */
    const miseru = (s, k) => { this.nokori = s; this.tk9 = k; this.yo = 0; this.kai9 = (this.kai9 ?? 0) + 1; Object.assign(q, { t, x: p.x, z: p.z, su: 0, mo: 0, ok: 0 }); q.L.length = 0; }; if (this.nokori > 0) return;
    if (this.yo > 0) return miseru(5, 1); if (mayo && t - q.t > 60) return miseru(6, 1); if (this.idle >= 15 && !q.ok && t - q.t >= 90 && Math.hypot(p.x - q.x, p.z - q.z) >= 100) miseru(5, .55); }
  tick(p, dt, moving, calm) {
    this.idle = moving ? 0 : this.idle + dt; const g = this.next(p); this._itsu(p, dt, moving, calm, g); const on = g && this.nokori > 0 && !tooi9(g, p) ? this.tk9 : 0; const M = this.mizu; if (on && !M.oru) { this.k = 0; this.ht = 0; this.su.o.value.set(p.x, p.y, p.z); this.su.d.value.set((g.via?.[0] ?? g.x) - p.x, 0, (g.via?.[1] ?? g.z) - p.z).normalize(); this._ashi(p, dt, g); const [mi, L] = this._suji(g); M.hajimeru(mi, L, on); } this.k = on; M.tick(dt, on > 0);
    if ((this.pt = (this.pt ?? 0) - dt) < 0) { this.pt = .5; this.goals.forEach((q, i) => { const v = this.done(q) ? 0 : 1; if (this.pa.array[i * 4 + 3] !== v) this.pa.array[i * 4 + 3] = v; }); hashira(this, p); /* 天空の野に居る間は、野の主の光の筋を一本（出たら元へ） */ const s = g?.sora ? g : null; if (s || this.so9) { const i = this.goals.length * 4, a = this.pa.array, q = s ?? this.last; a[i + 3] = q ? 1 : 0; if (q) { a[i] = q.x; a[i + 1] = q.y; a[i + 2] = q.z; } this.so9 = s ? 1 : 0; } const sora = p.z < -2590 ? 0 : 1, a = this.pa.array, n = this.goals.length; for (let i = 0; i <= n; i++) this.me.oku(i, a[i * 4], a[i * 4 + 1] - 6, a[i * 4 + 2], a[i * 4 + 3] * (s && i === n ? 1 : sora) * (i < n && a[i * 4 + 3] && sora && a[i * 4] === Math.fround(this.goals[i].x) && kesuka(this, this.goals[i], p) ? 0 : 1) /* 大きな目印が見えている間は、柱を消す（mejirushi.js） */ * (i < n && g?.bid && this.goals.some(q => q.bid === g.bid && !this.done(q)) && this.goals[i].bid !== g.bid ? .30 : 1) /* 次の主の柱だけを濃く。ほかの主も見えるが、迷わない薄さ（docs/95 §10） */, 0); const hi = this.S.tk?.hi ?? []; this.zou.forEach((q, i) => { q.y ??= this.W.raw(q.x, q.zz); this.me.oku(n + 1 + i, q.x, q.y, q.zz, sora && this.S.owari >= 3 && !hi.includes(q.z) ? 1 : 0, 0); }); }
    this.me.tick(dt);
  }
}
