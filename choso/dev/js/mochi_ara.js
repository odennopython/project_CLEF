// 持ち物・布（骨の無い形）の粗い形を読む。焼くのは dougu/mochi_araku.sh、形式は dougu/mochi_araku.mjs の頭。番号だけの粗い形で、点は元の形と分け合う
// 使い方：await yomu(); const D = dan(g); // 無ければ null。D[0] は画面で 9m から、D[1] は 21m から（体の段と同じ物差し。大きさで割る）
import * as THREE from 'three';
const KI = 'assets/araku_mochi.bin'; let M = null, machi = null; const KATA = new WeakMap();
/** 焼いた入れ物を一度だけ読む（全部で一つの取り寄せ）。失敗したら空のまま＝元の形で描く */
export const yomu = () => machi ??= fetch(KI, { pri: .4 }).then(r => { if (!r.ok) throw Error(KI); return new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(); }).then(a => { const b = new Uint8Array(a), v = new DataView(a); if (String.fromCharCode(...b.subarray(0, 4)) !== 'AM01') throw Error(KI + ' の頭'); const n = v.getUint32(4, true), H = []; let o = 8, t = 0;
  for (let i = 0; i < n; i++) { const l = b[o++], k = String.fromCharCode(...b.subarray(o, o + l)); o += l; const c = [v.getUint32(o + 4, true), v.getUint32(o + 8, true)]; H.push([k, c]); o += 12; t += (c[0] + c[1]) / 3; }
  const L = [0, 1, 2].map(c => o + c * t * 2), q = (c, i) => b[L[c] + i] | b[L[c] + t + i] << 8, m = new Map(); let i = 0; for (const [k, c] of H) m.set(k, c.map(n => { const ix = new Uint16Array(n); let p = 0; for (let j = 0; j < n; j += 3, i++) { p += q(0, i); ix[j] = p; ix[j + 1] = p + q(1, i); ix[j + 2] = p + q(2, i); } return ix; })); if (L[2] + t * 2 !== b.length) throw Error(KI + ' の長さ'); M = m; }).catch(e => { console.warn('持ち物の粗い形', e.message); M = new Map(); });
const ERR = [.012, .022]; /* crowd.js の kagi と同じ式。末尾は m */ const kagi = (I, n) => { let a = 2166136261, b = 5381; for (let i = 0; i < I.length; i++) { a = Math.imul(a ^ I[i], 16777619); b = Math.imul(b, 33) + I[i] | 0; } for (const v of ERR) a = Math.imul(a ^ Math.round(v * 1e4), 16777619); return `${n.toString(36)}_${(I.length / 3).toString(36)}_${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}m`; };
/** 形 g の粗い形 [段 1, 段 2]。点と囲みは g と分け合う。まだ読めていない・焼いていない・番号の写しを手放した形は null（番号を見るのは一度だけ） */
export function dan(g) { let L = KATA.get(g); if (L !== undefined) return L; if (!M) return null; L = null; const I = g.index?.array, p = g.attributes.position; if (I?.length > 1500 && p && !g.groups.length && g.drawRange.count === Infinity) { const D = M.get(kagi(I, p.count)); if (D) L = D.map(ix => { const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new THREE.BufferAttribute(ix, 1)); if (!g.boundingSphere) g.computeBoundingSphere(); q.boundingSphere = g.boundingSphere; q.boundingBox = g.boundingBox; return q; }); } KATA.set(g, L); return L; }
/** 読む時に作った形（殻の板など、焼けない物）の粗い形を、焼いた物と同じ所へ置く */
export const oku = (g, L) => { KATA.set(g, L); g.userData.dan9 = 1; };
/** 形 g を手放す時に呼ぶ。分け合っている点は残し、番号だけを捨てる */
export function suteru(g) { const L = KATA.get(g); if (L) for (const q of L) { for (const k of Object.keys(q.attributes)) q.deleteAttribute(k); q.dispose(); } KATA.delete(g); }
