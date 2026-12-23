// 武具の動きを、画面なしで本物の game.js・motion.js・arms.js に通して確かめる（軽い道で動く）
//   tools/light.sh node tools/arsenal/look.mjs <武器,武器|all> [出力.json] [場面]    数字：届いたか・当たった回数・刃が床へ潜る深さ・技が動くか
import { make, THREE, C as CH } from '../motion/rig.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const G = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../game'), ls = {}; globalThis.location = { search: '' }; globalThis.localStorage = { getItem: k => ls[k] ?? null, setItem: (k, v) => ls[k] = v }; const nop = () => { };
const nd = () => new Proxy({ style: { setProperty: nop }, classList: { toggle: nop, add: nop, remove: nop }, append: nop, setAttribute: nop, addEventListener: nop, children: [] }, { set: (t, k, v) => { t[k] = v; return true; } }); globalThis.document = { createElement: nd, getElementById: nd, head: nd(), body: nd() }; globalThis.addEventListener = nop; globalThis.createImageBitmap = async () => ({ close: nop }); globalThis.OffscreenCanvas = class { getContext() { return { drawImage: nop, getImageData: () => ({ data: new Uint8Array(256 * 256 * 4) }) }; } };
{ const f0 = globalThis.fetch; globalThis.fetch = async u => { if (/\.webp$/.test(u)) { if (!fs.existsSync(path.join(G, u))) throw Error('絵が無い ' + u); return { ok: true, blob: async () => 0 }; } return f0(u); }; }
const A = await import(pathToFileURL(G + '/js/arms.js').href), want = process.argv[2], out = process.argv[3], scene = process.argv[4] ?? 'combo';
const V3 = THREE.Vector3, V = (x = 0, y = 0, z = 0) => new V3(x, y, z);
export async function setup() {
  const g = await make({ stop: 0 }), st = g.st, P = g.P, near = (a, b) => Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z), wrap = st.wrap; const log = { hits: [], err: [] }, any = new Proxy(function () { }, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : any, apply: () => 0 });
  const FX = { add: nop, burst: nop }, Snd = new Proxy({ tone: nop, noise: nop, slam: nop, swing: nop, clang: nop, bell: nop, roll: nop, growl: nop, play: nop }, { get: (t, k) => t[k], set: (t, k, v) => (t[k] = v, true) }); g.W.ray = () => 1; g.W.waterLevel = () => -99; g.W.tide = -5;
  const bad = f => { if (![P.pos.x, P.pos.y, P.pos.z, P.stm, P.face].every(isFinite)) throw Error('数が壊れた ' + f); };
  const onHit = (f, dm, ps, at, hv) => { const o = A.onHit(f, dm, ps, at, hv), d = o ? o[0] : dm; if (!isFinite(d)) throw Error('威力が数でない'); log.hits.push({ T: st.T, dm: d, cn: typeof P.cn === 'string' ? P.cn : 'sk', f: f.id }); return o; }, hurtFoe = (...a) => g.x.hurtFoe(...a);
  const ctx = { THREE, FX, A: Snd, R: g.st.R, W: g.W, M: st.M, ST: st.ST, Actor: g.x.Actor, Body: CH.Body, near, angTo: (a, b) => Math.atan2(b.pos.x - a.pos.x, b.pos.z - a.pos.z), inW: (t, w) => w && t >= w[0] && t <= w[1], clamp: st.clamp, wrap, rnd: (a = 0, b = 1) => a + Math.random() * (b - a), damp: st.damp, spark: nop, ichor: nop, dust: nop, splash: nop, vib: nop, tip: nop, ring: nop, shake: nop, hurtFoe, get P() { return P; }, get T() { return st.T; }, get foes() { return st.foes; }, get lock() { return st.lock; }, waterDepth: () => -9, G: { lv: st.S.lv, echo: 0 }, dmgK: () => 1, maxHp: () => 100 };
  await A.register(ctx); st.EXT.arms = { ...A, onHit }; g.each = (g, dt) => { A.update(dt); bad(P.cn); };
  g.foe = (d, a = 0) => { const f = { id: st.foes.length, sc: 1, kind: 'axe', pos: V(P.pos.x + Math.sin(P.face + a) * d, 0, P.pos.z + Math.cos(P.face + a) * d), face: P.face + Math.PI, r: .36, h: 1.75, hp: 1e6, max: 1e6, poise: 40, pz: 40, echo: 10, cd: 0, vx: 0, vz: 0, hs: 0, play: nop, go(dt, x, z) { f.pos.x += x * dt; f.pos.z += z * dt; }, anim: nop, turn: () => 0, body: { uf: { value: 0 }, wp: (n, v) => v.set(f.pos.x, f.pos.y + (n === 'head' ? 1.6 : 1.2), f.pos.z), b: { chest: new THREE.Object3D() }, tip: V() } }; f.home = f.pos.clone(); st.foes.push(f); return f; };
  g.log = log; g.ctx = ctx; return g;
}
// 武器の形の行列も一緒に残す
const snapW = g => { const L = [], b = g.P.body; for (const m of [b.weapon, ...b.b.handL.children.filter(c => c.isMesh && c !== b.weapon), ...b.b.handR.children.filter(c => c.isMesh && c !== b.weapon)]) if (m?.visible) { m.updateWorldMatrix(true, false); L.push(m.matrixWorld.elements.map(x => +x.toFixed(4))); } return L; };
const idle = (g, n) => { g.IN.mx = g.IN.my = g.IN.run = 0; g.run(n); };
export const SC = {
  combo: g => { g.foe(2.2); g.foe(2.4, .5); idle(g, 40); for (let i = 0; i < 5; i++) { const c0 = g.P.c; g.P.stm = 100; g.want('atk'); for (let k = 0; k < 240 && !(g.P.c && g.P.c !== c0 && g.P.t >= (g.P.c.free ?? 9)); k++) { if (!g.P.q && g.P.c === c0) g.want('atk'); g.step(); } } g.run(20); },
  charge: g => { g.foe(2.6); idle(g, 40); g.IN.atk = 1; g.IN.atkT = g.st.T; g.want('atk'); g.run(75); g.IN.atk = 0; g.run(70); },
  skill: g => { g.foe(2.8); g.foe(3.2, .5); idle(g, 40); A.skill(); g.run(110); },
  // 息を守って12秒打ち続けた時の傷（強さの釣り合い）
  dps: g => { const f = g.foe(1.7); idle(g, 30); g.log.hits.length = 0; for (let i = 0; i < 720; i++) { const c = g.P.c; if (!g.P.q && (!c || g.P.t >= (c.free ?? 9)) && g.P.stm > 25) g.want('atk'); g.step(); const d = Math.hypot(g.P.pos.x - f.pos.x, g.P.pos.z - f.pos.z), w = .9; if (d < w) { g.P.pos.x = f.pos.x + (g.P.pos.x - f.pos.x) / d * w; g.P.pos.z = f.pos.z + (g.P.pos.z - f.pos.z) / d * w; } } },
  move: g => { idle(g, 20); g.IN.my = .42; g.run(50); g.IN.my = 1; g.run(50); g.IN.run = 1; g.run(60); idle(g, 40); } };
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const g = await setup(), ids = want === 'all' ? Object.values(A.DATA.weapon).filter(w => !w.npc).map(w => w.id) : want.split(','), dump = [];
  for (const id of ids) { const row = [id.padEnd(14)]; for (const sc of scene.split(',')) { try {
    g.st.foes.length = 0; g.log.hits.length = 0; const P = g.P; P.c = null; P.cn = ''; P.q = null; P.hs = 0; P.stm = 100; P.hp = 100; P.pos.set(0, 0, 0); P.face = 0; g.st.cam.yaw = 0; A.clear(); A.rested(); await A.equip(id, 1); g.frames = []; let low = 9, off = 0; const e0 = g.each; g.each = (g, dt) => { e0(g, dt); if (P.c?.hit && P.body.weapon) low = Math.min(low, P.body.tip.y); if (out) { const s = g.snap(); s.w = snapW(g); s.id = id; g.frames.push(s); } }; const L0 = g.log.hits; SC[sc](g); g.each = e0;
    const by = {}; for (const h of L0) by[h.cn] = (by[h.cn] ?? 0) + 1; row.push(`${sc}: 当 ${Object.entries(by).map(([k, v]) => k + '×' + v).join(' ') || 'なし'} 計${Math.round(L0.reduce((a, h) => a + h.dm, 0))}${sc !== 'move' ? ` 刃先 ${(low * 100).toFixed(0)}cm` : ''}`); if (out) dump.push({ id, sc, frames: g.frames });
  } catch (e) { row.push(`${sc}: 壊れた ${e.stack.split('\n').slice(0, 3).join(' ')}`); } } console.log(row.join('｜')); }
  if (out) fs.writeFileSync(out, JSON.stringify(dump)); process.exit(0);
}
