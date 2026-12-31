// 設定→画質「描画の計測」：遊びを止めたまま、描く細かさを四段に替えて各60コマ流し、コマの間隔の真ん中と、画面側の計算の真ん中を出す（docs/94 §42）
//  間隔は画面の書き換えに揃うので、16.7ms より速い分は見えない。細かさを上げて間隔が伸びれば画素で詰まっている。伸びなければ、画素ではない
//  描く先は、古い物を捨てて 10 コマ空けてから次を作る。二つの細かさの分が、同時に GPU に在る時を作らない。途中で落ちても、済んだ段までは残る
const KAGI = 'choso.gakei', DAN = [.5, .7, 1, 1.2], md = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1] ?? 0; };
const kaku = t => { try { localStorage.setItem(KAGI, t); } catch { } };
export const maeGaKei = () => { try { return localStorage.getItem(KAGI) ?? ''; } catch { return ''; } };
/** 描く先を全部捨てる（この後、setScale で作り直すまで描かない） */
const suteru = R => { for (const t of [R.rt, R.big, ...R.ld ?? [], ...R.aoT ?? [], ...R.dn ?? [], ...R.up ?? []]) t?.dispose?.(); };
/** ikiru：まだ止まっているか。dasu(文)：途中の文を出す。返り：終わりの文 */
export async function gaKei(R, pos, { ikiru, dasu }) {
  const S0 = R.scale, L = [], raf = () => new Promise(o => requestAnimationFrame(o)), ok = () => ikiru() && !document.hidden && !R.r.getContext().isContextLost(), kaeru = async s => { suteru(R); for (let i = 0; i < 10; i++) await raf(); R.setScale(s, true); };
  const bun = o => `${L.join('　')} ms${o}`; let mada = '（中断）';
  try {
    for (const s of DAN) {
      dasu(`${L.length + 1}/${DAN.length} 計測中`); kaku(bun(`（${s} の途中で落ちた）`)); await kaeru(s); if (!ok()) return bun(mada);
      const D = [], J = []; let t0 = 0; for (let i = 0; i < 67; i++) { const t = await raf(); if (!ok()) return bun(mada); if (i > 6) D.push(t - t0); t0 = t; const a = performance.now(); R.render(pos, 0); if (i > 5) J.push(performance.now() - a); } /* 初めの六コマは、置き場を作る手間なので数えない */
      L.push(`${s}:${md(D).toFixed(1)}/${md(J).toFixed(1)}`);
    } mada = ''; return bun('');
  } finally { if (ok()) await kaeru(S0); else R.setScale(S0, true); if (ok()) R.render(pos, 0); kaku(bun(mada)); }
}
