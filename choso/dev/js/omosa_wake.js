// 休みの画で、いま居た所の一枚の重さを分ける（確かめの版だけ。docs/88 §37）。測る頁（dev/hakaru/）と同じ物差し：描き終わりを待たず、目印（fence）が済んだ数で時間を割る
//  そのまま・地面なし・建物なし…を同じ画で流し、一枚の時間の差を出す。順は回ごとに回す。三回りし、一回り済むごとに出す（途中の写真でも読める）
//  画面でない板（R.deguchi）へ描くので、止まった画は動かない。途中で再開しても、必ず元へ戻す
//  差は足しても全体にならない：命令の手間と GPU は並んで進み、遅い方が一枚の時間を決める。影は、切った物の分も一緒に減る
const md = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n & 1 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const KUSA = /^(flora|lit|lifeb|nohara|qf|tkkusa)/, JI = /^(tktairiku|tkno|nomizu)/;
/** 物を五つに分ける：人（体と、体の持ち物）・草・地面・空（空・水・遠景・光る物）・建物（岩・木箱・家財も） */
function rui(o, hito) {
  const m = Array.isArray(o.material) ? o.material[0] : o.material, a = o.geometry?.attributes ?? {}; if (hito || o.isSkinnedMesh || a.sC) return '人'; if (o.isPoints || o.isSprite) return '空水'; const k = m?.customProgramCacheKey?.() ?? '';
  if (a.pch || o.name === 'tooi_taba' || JI.test(k)) return '地面'; if (KUSA.test(k) || o.name === 'nohara' || a.kc && !o.isSkinnedMesh) return '草'; return m?.type === 'ShaderMaterial' ? '空水' : '建物';
}
export function wakeru(S) { const Z = { 地面: [], 建物: [], 人: [], 草: [], 空水: [] }; for (const q of S.children) { let h = !!(q.userData.crowd || q.userData.lods); if (!h) q.traverse(o => { h ||= !!o.isSkinnedMesh; }); q.traverse(o => { if ((o.isMesh || o.isPoints || o.isSprite) && o.layers.mask) Z[rui(o, h)].push(o); }); } return Z; }
export async function wake(R, pos, { ikiru, matome, dasu }) {
  const g = R.r.getContext(), pass = R.pass, hk = R.hk ?? 0, Z = wakeru(R.scene), nap = t => new Promise(r => setTimeout(r, t)), L0 = [];
  const kesu = L => { for (const o of L) if (o.layers.mask) { L0.push([o, o.layers.mask]); o.layers.mask = 0; } }, shiage = () => { R.pass = function (m, o) { if (!o || o === R.deguchi) pass.call(this, m, o); }; };
  const V = [['一枚'], ...Object.keys(Z).filter(k => Z[k].length).map(k => [k, () => kesu(Z[k])]), ['影', () => { R.kageTome = 1; }], ['仕上げ', shiage], ['全部', () => { for (const k in Z) kesu(Z[k]); R.kageTome = 1; shiage(); }]];
  if (matome) V.push(['まとめ', () => matome.matomeKiru(1)]); if (R.tier > 1 && (R.fx.tk || R.fx.ch > .5)) for (const [i, k] of ['筋', '映', '陰'].entries()) if (hk <= i) V.push([k, () => { R.hk = i + 1; }]);
  const modosu = () => { for (const [o, m] of L0) o.layers.mask = m; L0.length = 0; R.pass = pass; R.kageTome = 0; R.hk = hk; if (matome?.mtK) matome.matomeKiru(0); };
  const T = V.map(() => []), J = V.map(() => []); let me = null;
  // 一つの切り方を流す。溜まりは二枚まで。始めの二枚は捨てる（前の切り方の残りと、組み替えの手間）
  const nagasu = async (i, ms) => { const Q = []; let n = 0, t0 = 0, t1 = 0, j = 0, jn = 0; const st = performance.now(); for (; ;) { if (!ikiru() || document.hidden || g.isContextLost()) return false; while (Q.length && (g.getSyncParameter(Q[0], g.SYNC_STATUS) === g.SIGNALED || g.clientWaitSync(Q[0], 0, 0) !== g.TIMEOUT_EXPIRED)) { g.deleteSync(Q.shift()); n++; t1 = performance.now(); if (n === 2) { t0 = t1; j = jn = 0; } } if (n >= 5 && t1 - t0 >= ms || n >= 3 && performance.now() - st > 4000 || performance.now() - st > 15000) break; if (Q.length < 2) { const a = performance.now(); R.render(pos, 0); Q.push(g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0)); g.flush(); j += performance.now() - a; jn++; } await nap(0); } for (const q of Q) g.deleteSync(q); if (n > 2) { T[i].push((t1 - t0) / (n - 2)); J[i].push(j / Math.max(1, jn)); } return true; };
  const kotae = (n, owari) => { const v = T.map(q => q.length ? md(q) : NaN), b = v[0], f = i => { const d = b - v[i]; return Number.isFinite(d) ? (d < 0 ? '+' : '−') + Math.abs(d).toFixed(1) : '？'; }, ix = k => V.findIndex(q => q[0] === k), s = L => L.filter(k => ix(k) > 0).map(k => `${k}${f(ix(k))}`).join(' '), yu = T[0].length > 1 ? Math.max(...T[0]) - Math.min(...T[0]) : 0; return `一枚 ${b.toFixed(1)}ms（内 命令を渡す ${md(J[0]).toFixed(1)}）揺れ${yu.toFixed(1)}　全部切っても ${v[ix('全部')].toFixed(1)}ms\n切ると　${s(['地面', '建物', '人', '影', '草', '空水', '仕上げ'])}` + (ix('まとめ') > 0 || ix('陰') > 0 ? `\n細かく　${ix('まとめ') > 0 ? `まとめ描きを切ると${f(ix('まとめ'))} ` : ''}${s(['筋', '映', '陰'])}` : '') + `　（${owari ? '測り終わり' : `測っています ${n}/3。触らずに`}）`; };
  try { for (let n = 0; n < 3; n++) { for (let i = 0; i < V.length; i++) { const k = (i + n * 3) % V.length; V[k][1]?.(); let ok; try { ok = await nagasu(k, 320); } finally { modosu(); } if (!ok) return me; if (!n) dasu(`測っています ${i + 1}/${V.length}。触らずに`); } dasu(me = kotae(n + 1, n === 2)); } for (let i = 0; i < 6; i++) { if (!ikiru()) break; R.render(pos, 0); await nap(0); } /* 前のコマを混ぜる仕上げに残った、切った画の跡を消す */ } finally { modosu(); }
  return me;
}
