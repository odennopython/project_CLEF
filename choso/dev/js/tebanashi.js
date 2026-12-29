// 会わなくなった種の体を手放す：二つ前の旅（鐘を渡る・休む・倒れて起きる）から、場面にも、まわりの待ちにも居ない体の、形・粗い形・絵を捨てる。次に会う時は読み直す（端末の控えから）
//  一つの種で形 1〜2MB と絵。全部の鐘を回ると 190 種ほどが溜まり、手元の形だけで 150MB 増えていた（2026-12-29 の通しの監査）
import { figSute } from './engine.js';
import { wasureru } from './crowd.js';
const KURA = []; let tabi = 0;
export class Kura {
  /** toru(名) → { g, 絵の一覧 T } か undefined。suteru(名)：置き場から消す。noko：ずっと持つ名 */
  constructor(toru, suteru, noko = []) { this.toru = toru; this.suteru = suteru; this.noko = new Set(noko); this.t = new Map(); KURA.push(this); }
  tsukau(n) { this.t.set(n, tabi); }
}
/** S：場面に在る「場所の点」の集まり。ma 旅のあいだ使われていない物を捨てる。戻りは捨てた数 */
export function tebanasu(S, ma = 2) { tabi++; let n = 0; for (const K of KURA) for (const [na, t] of K.t) { if (K.noko.has(na) || tabi - t < ma) continue; const A = K.toru(na); if (!A) { K.t.delete(na); continue; } /* 読んでいる途中も、ここへ来る */ if (S.has(A.g.attributes.position)) { K.t.set(na, tabi); continue; } K.suteru(na); K.t.delete(na); for (const g of [A.g, ...Object.values(A.toolG ?? {})]) { wasureru(g); g.dispose(); } for (const x of A.T) figSute(x); n++; } return n; }
