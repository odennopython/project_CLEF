// 大きな建物（塩・葦）の形の出し入れ。遠くでは、遠くから見える物の一番粗い段だけを持ち、近づいたら全部を読み、離れたら手放す
//  前は、大陸のほぼどこに居ても全部の段を手元に残していた（合わせて 23MB。docs/88 §32）。GPU へ渡した写しは捨てる
import { THREE, dropFree, letGo } from './engine.js'; // letGo：使い終わった配列を、掃除を待たずにその場で返す。葦の沼へ着くたびに 45MB 積もっていた（docs/88 §41）
const V3 = THREE.Vector3;
export async function yomu(url) { const r = await fetch(url); if (!r.ok) throw Error(url + ' ' + r.status); const b = await new Response(new Blob([await r.arrayBuffer()] /* 始まりの一包み（net.js）から来る物は、流れ（body）を持たない */).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(), n = new Uint32Array(b, 0, 1)[0]; return { b, J: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o0: 4 + n + (-(4 + n) & 3) }; }
/** 一つの物の、段ごとの形。ara：一番粗い段だけを、使う点に詰めて。nokosu：番号の写しを手元に残す（後で書き換える物）。toku：詰め方を戻す式（葦。(b, 始まり, 数, 組, 桁, 型)） */
export function katachi(b, o0, q, ara, nokosu, toku) {
  const yo = (o, n, m, T, by = T.BYTES_PER_ELEMENT) => toku ? toku(b, o0 + o, n, m, by, T) : new T(b, o0 + o, n * m), IT = q.s ? Uint16Array : Uint32Array, ix = ([o, m]) => yo(o, m / 3, 3, IT, toku ? 4 : undefined), s = yo(q.P, q.n, 3, Int16Array), N = yo(q.N, q.n, 4, Int8Array), Z = yo(q.Z, q.n, 4, Uint8Array); let L, id = null, n = q.n;
  if (ara) { const I = ix(q.I.at(-1)), mp = new Int32Array(q.n).fill(-1), O = new Uint32Array(I.length); id = []; for (let i = 0; i < I.length; i++) { let k = mp[I[i]]; if (k < 0) { k = mp[I[i]] = id.length; id.push(I[i]); } O[i] = k; } if (toku) letGo(I); n = id.length; L = [n < 65536 ? new Uint16Array(O) : O]; if (L[0] !== O) letGo(O); } else L = q.I.map(e => toku ? ix(e) : ix(e).slice());
  const P = new Float32Array(n * 3), n9 = new Int8Array(n * 4), z9 = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const v = id ? id[i] : i; for (let j = 0; j < 3; j++) P[i * 3 + j] = s[v * 3 + j] * q.e; for (let j = 0; j < 4; j++) { n9[i * 4 + j] = N[v * 4 + j]; z9[i * 4 + j] = Z[v * 4 + j]; } } if (toku) { letGo(s); letGo(N); letGo(Z); }
  const at = { position: new THREE.BufferAttribute(P, 3), nao: new THREE.BufferAttribute(n9, 4, true), zb: new THREE.BufferAttribute(z9, 4, true) }, c9 = new V3(...q.lo).add(new V3(...q.hi)).multiplyScalar(.5), sp = new THREE.Sphere(c9, c9.distanceTo(new V3(...q.hi))); for (const a in at) at[a].onUpload(dropFree);
  return L.map(I => { const g = new THREE.BufferGeometry(); for (const a in at) g.setAttribute(a, at[a]); g.setIndex(new THREE.BufferAttribute(I, 1)); if (!nokosu) g.index.onUpload(dropFree); g.boundingSphere = sp; return g; });
}
/** 近い・遠いの切り替え。chi：全部を読む近さ、ha：手放す遠さ（m。土地の真ん中から）。o：{ c, d(p) 土地までの遠さ, _kumu(Y, 全部か) → 物の並び, ob } */
export class Dashiire {
  constructor(o, url, chi, ha) { Object.assign(this, { o, url, chi, ha }); this.zen = -1; this.kw = null; const W = o.c.W, r0 = W.ready?.bind(W); if (r0) W.ready = async (x, z, ...a) => { await Promise.all([r0(x, z, ...a), Promise.race([this.kae(this.nozomi(o.d({ x, z }))), new Promise(k => setTimeout(k, 5000))])]); }; }
  nozomi(d) { return d < (this.zen > 0 ? this.ha : this.chi) ? 1 : 0; }
  /** 読んだ物 Y で組む（初めは load から）。同じ段なら何もしない */
  async kae(z) {
    while (this.kw) await this.kw; if (!this.o.on || z === this.zen) return; return this.kw = (async () => { try { await this.kumu(await yomu(this.url), z); } catch (e) { console.error('大きな建物の出し入れ', this.url, e); this.ma = performance.now() + 9000; } finally { this.kw = null; } })();
  }
  async kumu(Y, z) { const o = this.o, mae = o.ob, L = await o._kumu(Y, z); Y.b.transfer?.(0); /* 形は全部、写しを取ってある */ o.ob = L; this.zen = z; const S = new Set(L.flatMap(q => q.G)); for (const q of mae) { q.e.removeFromParent(); for (const g of q.G) if (!S.has(g)) g.dispose(); } }
  tick(d) { if (this.kw || d > 1e8 && this.zen === 0 || this.ma > performance.now()) return; const z = this.nozomi(d); if (z !== this.zen) this.kae(z); }
}
