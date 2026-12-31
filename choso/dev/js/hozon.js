// 端末への保存（docs/111）：満杯で書けない時は、控え（.b）と壊れた写し（.bad）を空けて書き直す。それでも書けなければ印を立て、本体が一度だけ知らせる
export const KN = { ng: 0 };
export function kaku(k, j) {
  for (const x of [null, k + '.b', k + '.bad', 'choso.v2.b', 'choso.arms.v1.b']) try { if (x) localStorage.removeItem(x); localStorage.setItem(k, j); KN.ng = 0; return true; } catch { }
  KN.ng = 1; return false;
}
const mono = v => !!v && typeof v === 'object' && !Array.isArray(v), kazu = v => typeof v === 'number' && Number.isFinite(v);
/** 崩れた欄だけを捨てる。base：初めの形（数・字・並びは、初めと違う型なら初めへ戻す）。MONO：物でなければならない欄 */
export function kuzure(S, base, MONO) {
  for (const k in base) { const b = base[k], v = S[k]; if (b === null) continue; if (Array.isArray(b) ? !Array.isArray(v) : typeof b === 'number' ? !kazu(v) : typeof b === 'string' ? typeof v !== 'string' : !mono(v)) S[k] = structuredClone(b); }
  for (const k of MONO) if (k in S && !mono(S[k])) delete S[k];
}
