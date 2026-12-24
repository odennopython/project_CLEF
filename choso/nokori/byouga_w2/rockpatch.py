def ed(p,L):
    s=open(p).read()
    for a,b,*n in L:
        n=n[0] if n else 1
        assert s.count(a)==n,(p,a[:80],s.count(a)); s=s.replace(a,b)
    open(p,'w').write(s)
ed('stage/geo-worker.js',[
("import { MeshoptSimplifier as S } from '../vendor/meshopt_simplifier.js';","import { MeshoptSimplifier as S } from '../vendor/meshopt_simplifier.js';\nimport { boxes, STEP } from './rock.js';\nconst SOLID = new Map(); // 当たりを作る岩の形（粗さ1段目）"),
("async function unpack({ id, url, m, ids, thin, small, rock })","async function unpack({ id, url, m, ids, thin, small, rock, keep })"),
("big: small || n >= 900 });","big: small || n >= 900 }); if (keep) SOLID.set(keep, { P: P.slice(), I: (L[0] ?? I).slice() });"),
("// 遠景の合成形 16区画 → 1つ","// 岩の当たり（rock.js）。parts：[種類, 行列]、h：0.5m の目の中心の地面の高さ\nfunction rock({ id, parts, mats, n, h }) { const L = []; for (let i = 0; i < parts.length; i++) { const e = SOLID.get(parts[i]); if (!e) throw Error('形がまだ ' + parts[i]); L.push({ ...e, m: mats.subarray(i * 16, i * 16 + 16) }); } const b = boxes(L, n, (i, j) => h[j * n + i]); postMessage({ id, b }, [b.buffer]); }\n// 遠景の合成形 16区画 → 1つ"),
("d.kinds ? cell(d) :","d.kinds ? cell(d) : d.parts ? rock(d) :"),
])
ed('stage/engine.js',[
("small: SMALL(k) ? k : null }); if (d.err)","small: SMALL(k) ? k : null, keep: SHELL.test(k) ? k : null }); if (d.err)"),
("(m.url && !m.small ? big() : worker())","(m.url && !m.small || m.parts ? big() : worker())"),
("let GDEAD = 0;","export const SHELL = /^(cliff|face)_[a-z]$/; // 見た目だけで置く、裏を足した走査の岩（tools/cliff.py と同じ）\nlet GDEAD = 0;"),
])
ed('stage/props.js',[
("import { THREE, kitMat, geoJob, dropCopy, matId, feetOf } from './engine.js';","import { THREE, kitMat, geoJob, dropCopy, matId, feetOf, SHELL } from './engine.js';\nimport { STEP } from './rock.js';"),
])
s=open('stage/props.js').read()
s+='''// 崖に貼った岩の当たり。人の周り 40m の 32m 四方ごとに、見えている形から箱と歩ける面を作る（rock.js）。形が届くまでは待ち、届いたら作る
const RN = CELL / STEP, NEAR = 40, OFF = 78;
export class Rocks {
  constructor(W) { this.W = W; this.m = new Map(); this.busy = 0; this.by = new Map(); this.n = 0; const G = W.tiles; for (const T of G.tiles) for (const b of T.B) if (SHELL.test(G.kinds[b.k])) for (let i = b.a; i < b.end; i++) { if (!(G.fl[i] & 2)) continue; const m = G.mat, o = i * 16, x = T.x + m[o + 12], z = T.z + m[o + 14], r = Math.hypot(m[o], m[o + 1], m[o + 2]) * ((W.idx.kit[G.kinds[b.k]]?.r ?? 8) + 4); for (let v = Math.floor((z - r) / CELL); v <= Math.floor((z + r) / CELL); v++) for (let u = Math.floor((x - r) / CELL); u <= Math.floor((x + r) / CELL); u++) { const k = v * 4096 + u; let L = this.by.get(k); if (!L) this.by.set(k, L = []); L.push(i, T.x, T.z); } } }
  tick(p, all) {
    if (!all && this.lt && Math.hypot(p.x - this.lt.x, p.z - this.lt.z) < 3 && !this.late) return 0; this.lt = { x: p.x, z: p.z }; this.late = 0; let left = 0; const d = (u, v) => Math.hypot(Math.max(u * CELL - p.x, 0, p.x - u * CELL - CELL), Math.max(v * CELL - p.z, 0, p.z - v * CELL - CELL));
    for (const [k, e] of this.m) if (d(e.u, e.v) > OFF) { this.W.grid.drop(e.keys, e); this.n -= e.n; this.m.delete(k); }
    const Q = []; for (let v = Math.floor((p.z - NEAR) / CELL); v <= Math.floor((p.z + NEAR) / CELL); v++) for (let u = Math.floor((p.x - NEAR) / CELL); u <= Math.floor((p.x + NEAR) / CELL); u++) { const k = v * 4096 + u; if (this.by.has(k) && !this.m.has(k) && d(u, v) < NEAR) Q.push([d(u, v), k, u, v]); } Q.sort((a, b) => a[0] - b[0]);
    for (const [, k, u, v] of Q) { left++; if (this.busy >= (all ? 8 : 2)) { this.late = 1; continue; } this.build(k, u, v); } return left + this.busy;
  }
  build(k, u, v) {
    const W = this.W, G = W.tiles, L = this.by.get(k), n = L.length / 3, mats = new Float32Array(n * 16), parts = [], X = u * CELL, Z = v * CELL; for (let q = 0; q < n; q++) { const i = L[q * 3]; parts.push(G.kinds[G.kd[i]]); if (!W.env[parts[q]]) { this.late = 1; return; } mats.set(G.mat.subarray(i * 16, i * 16 + 16), q * 16); mats[q * 16 + 12] += L[q * 3 + 1] - X; mats[q * 16 + 14] += L[q * 3 + 2] - Z; }
    const h = new Float32Array(RN * RN); for (let j = 0; j < RN; j++) for (let i = 0; i < RN; i++) h[j * RN + i] = W.raw(X + (i + .5) * STEP, Z + (j + .5) * STEP); const e = { u, v, keys: [], n: 0 }; this.m.set(k, e); this.busy++;
    geoJob({ parts, mats, n: RN, h }, [mats.buffer, h.buffer]).then(r => { this.busy--; if (this.m.get(k) !== e) return; if (r.err) { this.m.delete(k); this.late = 1; return; } const b = r.b; for (let i = 0; i < b.length; i += 6) { const x = X + b[i], z = Z + b[i + 1], w = b[i + 2], l = b[i + 3], R = Math.hypot(w, l), g = { x, z, w, l, c: 1, s: 0, own: e }; W.grid.add('c', { ...g, top: b[i + 5] - .05, bot: b[i + 4], R2: (R + 2) ** 2, rock: 1 }, R, e.keys); W.grid.add('p', { ...g, y0: b[i + 5], y1: b[i + 5] }, R, e.keys); } e.n = b.length / 6; this.n += e.n; });
  }
}
'''
open('stage/props.js','w').write(s)
ed('stage/world.js',[
("this.cells = new Cells(this);","this.cells = new Cells(this); this.rocks = new Rocks(this);"),
("this.cells.tick(p, t); texPump();","this.cells.tick(p, t); this.rocks.tick(p); texPump();"),
("await this.cells.settle({ x, z });","await this.cells.settle({ x, z }); for (const t1 = performance.now(); this.rocks.tick({ x, z }, 1) && performance.now() - t1 < 6000;) await new Promise(r => setTimeout(r, 8));"),
])
import re
s=open('stage/world.js').read(); m=re.search(r"import \{ Cells \} from './props.js'",s); print(bool(m)); s=s.replace("import { Cells } from './props.js'","import { Cells, Rocks } from './props.js'"); open('stage/world.js','w').write(s)
ed('stage/terrain.js',[
("if(wn.y<.82&&cd!=1&&cd!=11) for","if(wn.y<.82&&cd!=1&&cd!=11&&cd!=7) for"),
(">7.) cd=7;",">6.) cd=7;"),
])
