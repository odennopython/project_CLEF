// 設定→画質「描画の計測」：遊びを止めたまま、まず物を順に外して固定の重さを分け（docs/94 §46）、次に描く細かさを四段に替えて各60コマ流し、コマの間隔の真ん中と、画面側の計算の真ん中を出す（docs/94 §42）
//  間隔は画面の書き換えに揃うので、16.7ms より速い分は見えない。細かさを上げて間隔が伸びれば画素で詰まっている。伸びなければ、画素ではない
//  描く先は、古い物を捨てて 10 コマ空けてから次を作る。二つの細かさの分が、同時に GPU に在る時を作らない。途中で落ちても、済んだ段までは残る
const KAGI = 'choso.gakei', DAN = [.5, .7, 1, 1.2], md = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1] ?? 0; };
const kaku = t => { try { localStorage.setItem(KAGI, t); } catch { } };
export const maeGaKei = () => { try { return localStorage.getItem(KAGI) ?? ''; } catch { return ''; } };
/** 描く先を全部捨てる（この後、setScale で作り直すまで描かない） */
const suteru = R => { for (const t of [R.rt, R.big, ...R.ld ?? [], ...R.aoT ?? [], ...R.dn ?? [], ...R.up ?? []]) t?.dispose?.(); };
// ---- 固定の重さ（細かさに依らない分）の内訳：細かさ .5 のまま、順に外していく（重ねて外すので、隣との差がその物の分）
const KUSA = /^(flora|lit|lifeb|nohara|qf|tkkusa)/, JI = /^(tktairiku|tkno|nomizu)/;
function rui(o, hito, W) { const m = Array.isArray(o.material) ? o.material[0] : o.material, a = o.geometry?.attributes ?? {}, k = m?.customProgramCacheKey?.() ?? ''; if (hito || o.isSkinnedMesh || a.sC) return '人'; if (o === W?.water || a.pch || o.name === 'tooi_taba' || JI.test(k)) return '地'; if (o.isPoints || o.isSprite) return '空'; if (KUSA.test(k) || o.name === 'nohara' || a.kc) return '草'; if (a.p4 || a.cq) return '小物'; return m?.type === 'ShaderMaterial' ? '空' : '建物'; }
/** 種類 K（真なら全部）の物を映さない。返り：戻す口。影の描き直しは別に止めておく事 */
function kesu(S, K, W) { const L = []; for (const q of S.children) { let h = !!(q.userData.crowd || q.userData.lods); if (!h) q.traverse(o => { h ||= !!o.isSkinnedMesh; }); q.traverse(o => { if ((o.isMesh || o.isPoints || o.isSprite) && o.layers.mask && (K === 1 || K.includes(rui(o, h, W)))) { L.push([o, o.layers.mask]); o.layers.mask = 0; } }); } return () => { for (const [o, m] of L) o.layers.mask = m; }; }
/** 持ち主の無い口を一時だけ差し替える。返り：戻す口 */
const kari = (o, F) => { const L = Object.keys(F).map(k => [k, Object.getOwnPropertyDescriptor(o, k)]); for (const k in F) { const f = o[k]; if (f) o[k] = F[k](f.bind(o)); } return () => { for (const [k, d] of L) { delete o[k]; if (d) Object.defineProperty(o, k, d); } }; };
/** 点だけ：場を描く間、三角を塗りの手前で捨てる（点の式と、命令は全部走る） */
function tenDake(R) { const r = R.r, gl = r.getContext(); return kari(r, { render: f => (s, c) => { if (s !== R.scene) return f(s, c); r.clear(); gl.enable(gl.RASTERIZER_DISCARD); try { f(s, c); } finally { gl.disable(gl.RASTERIZER_DISCARD); } } }); }
/** 命令だけ：場を描く間、どの命令も三角一枚にする（0 枚だと、端末が GPU まで送らずに済ませうる） */
function meireiDake(R) {
  const r = R.r, gl = r.getContext(), e = r.extensions.get('WEBGL_multi_draw'), San = new Int32Array(8192).fill(3), Ichi = new Int32Array(8192).fill(1), m = Math.min; let on = 0; const w = g => f => (...a) => f(...(on ? g(a) : a));
  const T = [kari(gl, { drawElements: w(([o, n, t, p]) => [o, m(n, 3), t, p]), drawArrays: w(([o, s, n]) => [o, s, m(n, 3)]), drawRangeElements: w(([o, s, z, n, t, p]) => [o, s, z, m(n, 3), t, p]), drawElementsInstanced: w(([o, n, t, p, i]) => [o, m(n, 3), t, p, m(i, 1)]), drawArraysInstanced: w(([o, s, n, i]) => [o, s, m(n, 3), m(i, 1)]) }), kari(r, { render: f => (s, c) => { on = s === R.scene; try { f(s, c); } finally { on = 0; } } })];
  if (e) T.push(kari(e, { multiDrawElementsWEBGL: w(([o, , , t, p, q, n]) => [o, San, 0, t, p, q, n]), multiDrawArraysWEBGL: w(([o, s, q, , , n]) => [o, s, q, San, 0, n]), multiDrawElementsInstancedWEBGL: w(([o, , , t, p, q, , , n]) => [o, San, 0, t, p, q, Ichi, 0, n]), multiDrawArraysInstancedWEBGL: w(([o, s, q, , , , , n]) => [o, s, q, San, 0, Ichi, 0, n]) }));
  return () => { for (const f of T) f(); };
}
/** 地面の焼き置き（jimen_yaki.js）を、前の式へ戻す（2）・急な面の重ねを外す（3）。「影なし」との差を見る */
const jimen = n => () => { const m = globalThis.JIMEN9; globalThis.JIMEN9 = n; return () => { globalThis.JIMEN9 = m; }; };
const HAZUSU = [['全', null], ['影なし', []], ['前の地面', jimen(2)], ['急な面なし', jimen(3)], ['草なし', ['草']], ['小物なし', ['草', '小物']], ['建物なし', ['草', '小物', '建物']], ['人なし', ['草', '小物', '建物', '人']], ['地なし', ['草', '小物', '建物', '人', '地']], ['空の場', 1], ['点だけ', tenDake], ['命令だけ', meireiDake]];
/** W：地上の世界（水を見分ける）。ikiru：まだ止まっているか。dasu(文)：途中の文を出す。返り：終わりの文 */
export async function gaKei(R, pos, { ikiru, dasu, W }) {
  const S0 = R.scale, U = [], M = [], L = [], raf = () => new Promise(o => requestAnimationFrame(o)), ok = () => ikiru() && !document.hidden && !R.r.getContext().isContextLost(), kaeru = async s => { suteru(R); for (let i = 0; i < 10; i++) await raf(); R.setScale(s, true); };
  const bun = o => `【まとめ送り】${globalThis.KOU1 === 1 ? '入' : '切'}\n【細かさ.5で順に外す ms】${U.join('　')}\n【命令/三角万】${M.join('　')}\n【細かさ：間隔/計算 ms】${L.join('　')}${o}`, dame = '（中断）'; let mada = dame, modosu = null;
  // n コマ流し、始めの s コマを捨てる
  const nagasu = async (n, s) => { const D = [], J = []; let t0 = 0; for (let i = 0; i <= n + s; i++) { const t = await raf(); if (!ok()) return null; if (i > s) D.push(t - t0); t0 = t; const a = performance.now(); R.render(pos, 0); if (i >= s) J.push(performance.now() - a); } return [D, J]; };
  try {
    dasu('計測中 0/16'); kaku(bun('（始めで落ちた）')); await kaeru(.5); if (!ok()) return bun(mada);
    for (const [na, K] of HAZUSU) {
      dasu(bun(`\n計測中 ${U.length + 1}/16 ${na}`)); kaku(bun(`（${na} の途中で落ちた）`)); let T = null; try { R.kageTome = K === null ? 0 : 1; const f = typeof K === 'function' ? K(R) : K && kesu(R.scene, K, W); modosu = () => { f?.(); R.kageTome = 0; modosu = null; }; T = await nagasu(22, 8); } finally { modosu?.(); }
      if (!T) return bun(mada); const q = T[0].sort((a, b) => a - b).slice(0, -2), I = R.r.info.render; U.push(`${na}${(q.reduce((a, b) => a + b, 0) / q.length).toFixed(1)}`); /* 書き換えの刻みに丸まるので、真ん中でなく平均。引っかかり二つは外す */ if (U.length < 11) M.push(`${na}${I.calls}/${Math.round(I.triangles / 1e4)}`);
    }
    for (const s of DAN) { dasu(bun(`\n計測中 ${U.length + L.length + 1}/16 細かさ ${s}`)); kaku(bun(`（${s} の途中で落ちた）`)); await kaeru(s); if (!ok()) return bun(mada); const T = await nagasu(60, 6); if (!T) return bun(mada); L.push(`${s}：${md(T[0]).toFixed(1)}/${md(T[1]).toFixed(1)}`); }
    mada = ''; return bun('');
  } finally { modosu?.(); if (ok()) await kaeru(S0); else R.setScale(S0, true); if (ok()) R.render(pos, 0); kaku(bun(mada)); }
}
