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
// ---- 測り方（docs/88 §95）。前は一度ずつ順に外し、物を重ねて外していた。端末は測る間に 3〜4 割遅くなるので（r138 の写真：同じ形が 32.8 → 45.0）、後の物ほど重く見えた
//  いまは：①三回り、回るたびに順をずらす ②どの回りも始めと終わりに「全」を測り、間の遅れを直線で引く 三回りの真ん中を出す ③物は一つずつ外す ④遊んでいる時の細かさのまま測る ⑤計算と描くの並べ方（narabe.js）も、計算の代わりに 7ms 空回しして並べて比べる
/** 仕上げの板を飛ばす（画面へ出す一枚だけ残す）。waku：その一枚も、ただ消すだけにする */
const shiage = (R, waku) => { const p = R.pass; R.pass = function (m, o) { if (o) return; if (waku === 1) { this.r.setRenderTarget(null); this.r.clear(); } else p.call(this, m, o); }; return () => { R.pass = p; }; }, kara = ms => { const t = performance.now(); while (performance.now() - t < ms); };
/** 描く先を替えるたびに、そこまでの命令を描く側へ送り出す */
const kowake = R => { const gl = R.r.getContext(); return kari(gl, { bindFramebuffer: f => (...a) => { gl.flush(); f(...a); } }); };
/** 出口の大きさで重ねる一枚（chou.js）だけを飛ばす（出るのは前に重ねた画）・読みを減らす前の式へ戻す（docs/88 §97） */
const kasaneNashi = R => { const p = R.pass; R.pass = function (m, o) { if (m !== R.chou?.m) p.call(this, m, o); }; return () => { R.pass = p; }; }, kasaneMae = R => { const C = R.chou, m = C?.m; if (!C) return () => { }; C.m = C.mae9 ??= C.shiki(1); return () => { C.m = m; }; };
const MONO = [['影', []], ['地', ['地']], ['建物', ['建物']], ['草', ['草', '小物']], ['人', ['人']], ['空水', ['空']], ['仕上げ', shiage], ['重ね', kasaneNashi], ['前の重ね式', kasaneMae], ['点だけ', tenDake], ['命令だけ', meireiDake], ['空の場', 1], ['枠だけ', R => { const a = kesu(R.scene, 1), b = shiage(R, 1); return () => { a(); b(); }; }]];
// 並べ方：[名, 形（0 計算して描く・1 合図の後の仕事で・2 先に描く）, 目印を置くか, 小分けに送るか]。計算は 7ms の空回し
const KATA = [['今の形', 0, 1], ['目印なし', 0, 0], ['並べる', 1, 1], ['並べる目印なし', 1, 0], ['先に描く', 2, 0], ['小分け', 0, 0, 1]], KEI = 7;
/** W：地上の世界（水を見分ける）。ikiru：まだ止まっているか。dasu(文)：途中の文を出す。返り：終わりの文 */
export async function gaKei(R, pos, { ikiru, dasu, W }) {
  const S0 = R.scale, K0 = `${R.rt.width}×${R.rt.height}`, gl = R.r.getContext(), raf = () => new Promise(o => requestAnimationFrame(o)), ok = () => ikiru() && !document.hidden && !gl.isContextLost(), kaeru = async s => { suteru(R); for (let i = 0; i < 10; i++) await raf(); R.setScale(s, true); };
  const mc = new MessageChannel(); let uke = null; mc.port1.onmessage = () => { const f = uke; uke = null; f?.(); }; const ato = () => new Promise(o => { uke = o; mc.port2.postMessage(0); });
  const Z = [], ZK = [], ZS = DAN.map(() => []), KI = [], KE = [], M = {}; let modosu = null, mada = '（中断）', n9 = 0; const SO = (MONO.length + 2) * 3 + (KATA.length + 2) * 3 + DAN.length * 2, t00 = performance.now();
  const av = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN, f1 = v => Number.isFinite(v) ? v.toFixed(1) : '？', sa = v => Number.isFinite(v) ? (v < 0 ? '＋' : '−') + Math.abs(v).toFixed(1) : '？';
  // n コマ流し、始めの s コマを捨てる。返り：[間隔の平均（引っかかり二つは外す。画の書き換えの刻みに丸まるので、真ん中では見えない）, 画面側の時間の真ん中]
  const nagasu = async (n, s, k = 0, me = 0, kei = 0) => { const D = [], J = []; let t0 = 0; for (let i = 0; i <= n + s; i++) { const t = await raf(); if (!ok()) return null; if (i > s) D.push(t - t0); t0 = t; if (k === 1) await ato(); const a = performance.now(); if (kei && k !== 2) kara(kei); R.render(pos, 0); if (k === 2) { gl.flush(); if (kei) kara(kei); } if (me) { const q = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (q) gl.deleteSync(q); } if (i >= s) J.push(performance.now() - a); } D.sort((a, b) => a - b); return [av(D.slice(0, -2)), md(J)]; };
  /** 一回り：L の物を順をずらして測り、始めと終わりの「元」で、間の遅れを割り引いて out へ */
  const mawari = async (L, out, k, moto) => { const V = []; const hakaru = async (na, f) => { n9++; dasu(bun(`\n計測中 ${n9}/${SO} ${na}`)); kaku(bun(`（${na} の途中で落ちた）`)); return f(); }; const a = await hakaru('全', moto); if (!a) return false; for (let i = 0; i < L.length; i++) { const j = (i + k * 4) % L.length, v = await hakaru(L[j][0], L[j][1]); if (!v) return false; V.push([j, v]); } const b = await hakaru('全', moto); if (!b) return false; out.moto.push(a[0]); out.ato.push(b[0]); V.forEach(([j, v], i) => { const h = a[0] + (b[0] - a[0]) * (i + 1) / (L.length + 1); (out[j] ??= []).push(v[0] * a[0] / h); (out.j ??= [])[j] = v[1]; (out.sa ??= [])[j] = [...(out.sa[j] ?? []), a[0] - v[0] * a[0] / h]; }); return true; };
  const A = { moto: [], ato: [] }, B = { moto: [], ato: [] };
  const bun = o => `【まとめ送り】${globalThis.KOU1 === 1 ? '入' : '切'}　細かさ ${S0} 描く ${K0} 出す ${R.oW}×${R.oH} 段 ${R.tier}/${R.karu ?? 0}　並べ方 ${R.narabe9?.on ?? 0} ${R.narabe9?.kotae ?? ''}`
    + `\n【物：全 ${A.moto.map(f1).join('・')} → 終わり ${A.ato.map(f1).join('・')} ms。一つ外すと】${MONO.map(([na], j) => /の場|だけ/.test(na) ? `${na}${f1(md(A[j] ?? [NaN]))}` : `${na}${sa(md(A.sa?.[j] ?? [NaN]))}`).join(' ')}`
    + `\n【並べ方：計算7ms を足した間隔】${KATA.map(([na], j) => `${na}${f1(md(B[j] ?? [NaN]))}`).join(' ')}（揺れ ${B.moto.map(f1).join('・')}→${B.ato.map(f1).join('・')}。画面側 ${KATA.map((_, j) => f1(B.j?.[j])).join('/')}）`
    + `\n【細かさ：間隔/画面側 ms】${DAN.map((s, j) => `${s} ${ZS[j].map(q => f1(q[0])).join('・')}/${f1(ZS[j].at(-1)?.[1])}`).join('　')}\n【命令/三角万】${Object.entries(M).map(([k, v]) => k + v).join(' ')}　${Math.round((performance.now() - t00) / 1000)}秒${o}`;
  try {
    dasu('計測中'); const gen = async (K, na, a = [14, 5]) => { let T = null; try { R.kageTome = K === null ? 0 : 1; if (K === '影') K = []; const f = typeof K === 'function' ? K(R) : K && kesu(R.scene, K, W); modosu = () => { f?.(); R.kageTome = 0; modosu = null; }; if (na !== '影' && !/空の場|枠だけ/.test(na)) R.kageTome = 0; T = await nagasu(...a); } finally { modosu?.(); } if (T) { const I = R.r.info.render; M[na] ??= `${I.calls}/${Math.round(I.triangles / 1e4)}`; } return T; };
    if (!await nagasu(40, 0)) return bun(mada); /* 慣らし。始めの一回だけ重く、遅れの割り引きが狂う */
    for (let k = 0; k < 3; k++) if (!await mawari(MONO.map(([na, K]) => [na, () => gen(K, na)]), A, k, () => gen(null, '全'))) return bun(mada);
    for (let k = 0; k < 3; k++) if (!await mawari(KATA.map(([na, a, m, w]) => [na, async () => { const f = w ? kowake(R) : null; modosu = () => { f?.(); modosu = null; }; try { return await nagasu(14, 5, a, m, KEI); } finally { modosu?.(); } }]), B, k, () => nagasu(14, 5, 0, 1, KEI))) return bun(mada);
    for (const L of [[0, 1, 2, 3], [3, 2, 1, 0]]) for (const j of L) { n9++; dasu(bun(`\n計測中 ${n9}/${SO} 細かさ ${DAN[j]}`)); kaku(bun(`（${DAN[j]} の途中で落ちた）`)); await kaeru(DAN[j]); if (!ok()) return bun(mada); const T = await nagasu(20, 5); if (!T) return bun(mada); ZS[j].push(T); }
    mada = ''; return bun('');
  } finally { modosu?.(); mc.port1.close(); if (ok()) await kaeru(S0); else R.setScale(S0, true); if (ok()) R.render(pos, 0); kaku(bun(mada)); }
}
