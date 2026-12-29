// 血の跡（docs/68 §6）：歩いていると、何かが傷を負って通った跡に行き当たる。辿った先に何が居るかは、着くまで分からない
//  三つのうちの一つ：手負いの強い敵／獲物を囲む狩人／もう息の無い者と、残された品。空では鳥が回り、終わりの場所だけは遠くから見える
import { THREE } from './engine.js';
const { sin: S, cos: C, hypot: H, min, max, abs, PI } = Math, rnd = (a, b) => a + Math.random() * (b - a), V3 = THREE.Vector3, N = 260;
const TSUYO = ['elite', 'knight', 'reedknight', 'hammerer', 'netter', 'ashghoul', 'icehusk', 'frostwolf', 'hound', 'spear', 'axe'];
// 鳥を後から置く（life.js の群れと同じ物）。古い物は、離れて消えた後に一覧から外す
const okuTori = (W, k, x, z, d, R = 110) => { const L = W.life?.src; if (!L) return null; for (let i = L.length - 1; i >= 0; i--) if (L[i].ato9 && L[i].off && !L[i].L) L.splice(i, 1); const s = { k, x, z, g: W.raw(x, z), y: undefined, d, s: { x, z }, R, ato9: 1 }; L.push(s); return s; };
/** 行く手に、時々、鳥の群れが降りている。近づくと一斉に立つ */
export class Tori {
  constructor(c) { this.c = c; this.t = rnd(14, 26); this.L = []; }
  tick(dt) {
    const { W, ctx } = this.c, P = ctx.P; if ((P.sp ?? 0) > 2 && !P.gl && !P.cl && !P.swim) this.t -= dt; if (this.t > 0) return; this.t = 3; for (const s of this.L) if (!s.off && H(s.x - P.pos.x, s.z - P.pos.z) > 150) s.off = 1; this.L = this.L.filter(s => !s.off); if (this.L.length > 2 || W.inside?.(P.pos.x, P.pos.z) > 0) return;
    for (let i = 0; i < 10; i++) { const a = (P.ma ?? P.face) + rnd(-.75, .75), r = rnd(30, 52), x = P.pos.x + S(a) * r, z = P.pos.z + C(a) * r, y = W.raw(x, z), w = W.waterLevel(x, z); if (y < w + .15 || abs(y - P.pos.y) > 9 || [[2, 0], [-2, 0], [0, 2], [0, -2]].some(([u, v]) => abs(W.raw(x + u, z + v) - y) > .9) || W.grid?.at(x, z)?.c.length > 2) continue; const umi = y < w + 3.2 || [0, 1.57, 3.14, 4.71].some(q => W.raw(x + S(q) * 26, z + C(q) * 26) < w); this.L.push(okuTori(W, umi ? 'gull' : 'crow', x, z, { n: 7 + (Math.random() * 8 | 0), r: rnd(3.2, 6) }, 100)); if (umi && y < w + 2 && Math.random() < .6) this.L.push(okuTori(W, 'crab', x + rnd(-6, 6), z + rnd(-6, 6), { n: 7, r: 5 }, 60)); this.L = this.L.filter(Boolean); this.t = rnd(26, 60); return; }
  }
}
export const narabe6 = W => W.sites.push({ id: 'teoi0', kind: 'kakure', kt: 'hoshi', x: 9.4e3, z: 9e3, r: 5, level: 2, region: 'shima', foes: [], doors: [], life: [], items: [] });
export class Teoi {
  constructor(c) { this.c = c; this.s = c.W.sites.find(s => s.id === 'teoi0'); this.t = rnd(70, 130); this.st = 0; this._chi(c.W); }
  // 血：不揃いの滴り。濡れて、日を返す
  _chi(W) {
    const g = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), m = new THREE.MeshStandardMaterial({ color: new THREE.Color(.105, .010, .007), roughness: .22, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); m.world = 1;
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vC;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vC=vec3(position.xz,fract(instanceMatrix[3].x*.37+instanceMatrix[3].z*.73)*40.);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC;').replace('#include <map_fragment>', '{ vec2 q=vC.xy; float r=length(q), n=vn(q*1.7+vC.z)*.6+vn(q*4.3+vC.z*1.7)*.4, e=r-.18-.62*n, d=vn(q*6.+vC.z*3.1), k=smoothstep(.06,-.05,e)+smoothstep(.74,.80,d)*smoothstep(1.,.55,r)*.9; if(k<.03) discard; diffuseColor.a=min(1.,k)*mix(.62,.92,smoothstep(.05,-.25,e)); diffuseColor.rgb*=mix(1.3,.45,smoothstep(.0,-.4,e))*(.75+.5*vn(q*9.)); }'); }; m.customProgramCacheKey = () => 'chi';
    const o = this.chi = new THREE.InstancedMesh(g, m, N); o.count = 0; o.frustumCulled = false; o.receiveShadow = true; o.visible = false; o.matrixAutoUpdate = false; W.scene.add(o);
  }
  /** 通れる道を、少しずつ曲がりながら伸ばす。急な坂・水・物・鐘のそばは避ける */
  _michi(p, a0) {
    const { W } = this.c, L = []; let x = p.x + S(a0) * 13, z = p.z + C(a0) * 13, a = a0 + rnd(-.7, .7), w = rnd(-.05, .05), y = W.raw(x, z); const ok = (u, v, y0) => { const q = W.raw(u, v); return abs(u) < 2440 && abs(v) < 2440 && abs(q - y0) < 1.7 && q > W.waterLevel(u, v) + .35 && !W.grid?.at(u, v)?.c.some(c => H(c.x - u, c.z - v) < (c.r ?? min(c.w, c.l)) + .5); }; if (!ok(x, z, p.y) && abs(y - p.y) > 5) return null; const n = 50 + (Math.random() * 38 | 0);
    for (let i = 0; i < n; i++) { L.push([x, z, a]); w = min(.12, max(-.12, w + rnd(-.03, .03))); a += w; let hit = 0; for (const d of [0, .35, -.35, .7, -.7, 1.1, -1.1]) { const u = x + S(a + d) * 3, v = z + C(a + d) * 3; if (ok(u, v, y)) { a += d * .8; x = u; z = v; y = W.raw(x, z); hit = 1; break; } } if (!hit) break; }
    if (L.length < 34) return null; while (L.length > 30) { const [u, v] = L[L.length - 1], h = W.raw(u, v), hira = [[3, 0], [-3, 0], [0, 3], [0, -3]].every(([i, j]) => abs(W.raw(u + i, v + j) - h) < 1.3); if (hira && !W.bells.some(b => H(b.x - u, b.z - v) < 34) && !W.sites.some(s => s !== this.s && s.arena && H(s.x - u, s.z - v) < 60) && H(u - p.x, v - p.z) > 62) return L; L.pop(); } return null;
  }
  hajime(L) {
    const { W, S: Sv, YM } = this.c, s = this.s, n = Sv.teoi = (Sv.teoi ?? 0) + 1, [x, z, a] = L[L.length - 1], K = new Map(); this.st = 1; this.L = L; this.u = 0; let lv = 2, b = 1e9; for (const o of W.sites) { const d = H(o.x - x, o.z - z); if (o === s || d > 320) continue; if (o.region && d < b) { b = d; lv = o.level ?? 2; s.region = o.region; } for (const f of o.foes ?? []) if (TSUYO.includes(f.k)) K.set(f.k, min(K.get(f.k) ?? 1e9, d)); }
    const k = [...K.keys()].sort((p, q) => TSUYO.indexOf(p) - TSUYO.indexOf(q)), r = Math.random(); this.t0 = !k.length ? 'mukuro' : r < .45 ? 'teoi' : r < .75 ? 'kariudo' : 'mukuro'; s.id = 'teoi_' + n; s.x = x; s.z = z; s.y = W.raw(x, z); s.level = min(5, lv + 1); s.kumi = 1; const it = g => [{ id: s.id + '_m', kind: 'weapon', gear: g, name: '', x: 0, z: 0, y: 0 }], ishi = ['stone', min(2, 1 + (s.region === 'shimo' ? 1 : 0)), 2];
    this.hou = Math.random() < .3 ? ishi : YM().erabu(s, this.t0 === 'teoi' ? 'takami' : 'kibutsu'); s.items = this.t0 === 'teoi' ? [] : it(this.hou);
    s.foes = this.t0 === 'teoi' ? [{ k: k[0], x: 0, z: 0, a: a + PI, sc: 1.28 }] : this.t0 === 'kariudo' ? [0, 1, 2].map(i => { const q = a + PI * .4 + i * 2.1; return { k: k[min(k.length - 1, 1 + i % 2)] ?? k[0], x: S(q) * 1.9, z: C(q) * 1.9, a: q + PI }; }) : []; this.c.yobi();
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), up = new V3(0, 1, 0), nn = new V3(), o = this.chi; let c = 0; const oku = (u, v, r, sx, th) => { if (c >= N) return; const e = .5, h = W.raw(u, v); nn.set(W.raw(u - e, v) - W.raw(u + e, v), 2 * e, W.raw(u, v - e) - W.raw(u, v + e)).normalize(); Q.setFromUnitVectors(up, nn).multiply(q2.setFromAxisAngle(up, th)); M.compose(new V3(u, h + .025, v), Q, new V3(r, 1, r * sx)); o.setMatrixAt(c++, M); };
    L.forEach(([u, v, th], i) => { const e = i / L.length, sd = rnd(-.45, .45); oku(u + C(th) * sd, v - S(th) * sd, rnd(.22, .46) * (1 + e * .5), rnd(1.2, 2.3), th); oku(u + C(th) * rnd(-.5, .5) + S(th) * rnd(.6, 2.4), v - S(th) * rnd(-.5, .5) + C(th) * rnd(.6, 2.4), rnd(.10, .24), rnd(1, 2), th); if (Math.random() < .7) oku(u + C(th) * rnd(-.7, .7) + S(th) * rnd(0, 2), v - S(th) * rnd(-.7, .7) + C(th) * rnd(0, 2), rnd(.07, .18), rnd(1, 1.8), th); if (i % 11 === 6) oku(u, v, rnd(.8, 1.15), 1.15, rnd(0, 6)); }); oku(x, z, 1.9, 1.1, rnd(0, 6)); oku(x + 1.1, z - .8, 1.1, 1.2, rnd(0, 6));
    o.count = c; o.instanceMatrix.needsUpdate = true; o.visible = true; this.tori = okuTori(W, 'crow', x, z, { fly: 1, n: 8, R: 11, up: 13 }, 340);
  }
  tick(dt, T) {
    const { ctx, S: Sv, W, tip, live } = this.c, P = ctx.P, s = this.s; if (!this.st) { if (this.c.shizuka() && !P.gl && !P.cl && !P.swim && !P.inAir && !(W.inside?.(P.pos.x, P.pos.z) > 0) && (P.sp ?? 0) > 2) this.t -= dt; if (this.t > 0 || H(s.x - P.pos.x, s.z - P.pos.z) < 230) return; this.t = 5; for (let i = 0; i < 3; i++) { const L = this._michi(P.pos, (P.ma ?? P.face) + rnd(-.9, .9)); if (L) { this.hajime(L); break; } } return; }
    this.u += dt; const [x0, z0] = this.L[0], d0 = H(x0 - P.pos.x, z0 - P.pos.z), d = H(s.x - P.pos.x, s.z - P.pos.z); if (!this.mi && d0 < 7) { this.mi = 1; (Sv.osh ??= {}).chi = (Sv.osh.chi ?? 0) + 1; if (Sv.osh.chi < 3) tip('血の跡が続いている', 3); }
    if (this.t0 === 'teoi') { const L = live?.get(s.id); if (L?.length) { const f = L[0]; if (!f.teo9) { f.teo9 = 1; f.hp = f.max * .62; } if (f.dead && !s.items.length && !this.deta) { this.deta = 1; s.x = f.pos.x; s.z = f.pos.z; s.items = [{ id: s.id + '_m', kind: 'weapon', gear: this.hou, name: '', x: 0, z: 0, y: 0 }]; this.c.yobi(); } } }
    const got = Sv.got.includes(s.id + '_m'); if (got && !this.g9) { this.g9 = 1; this.u = max(this.u, 1e3); } if (got && this.tori) this.tori.off = 1; if ((got || this.u > 260 && d0 > 60) && d > 130 || d > 420 && d0 > 300) this.owari();
  }
  owari() { this.st = this.mi = this.deta = this.g9 = 0; this.chi.visible = false; if (this.tori) this.tori.off = 1; this.t = rnd(170, 320); this.s.items = []; this.s.foes = []; this.s.x = 9.4e3; this.s.z = 9e3; this.c.yobi(); }
}
