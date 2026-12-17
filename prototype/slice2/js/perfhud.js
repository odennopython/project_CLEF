// ?perfhud：実機（iPhone）でのコマの時間の記録と、1 枚のまとめの画（docs/127 §8）。
//   既定では読み込まない（main.js が ?perfhud の時だけ import する）。?perfhud で入れ、端末に覚える（ホームから入り直しても続く）。?perfhud=0 で消す。
//   記録：rAF の間隔（手に感じる長さ）・tick の JS（本体の仕事）・tick の中の持ち場ごとの時間（main.js の G）・長いコマ（33ms 越え）の時の出来事。
//     長いコマの原因の目安（前のコマで起きた事から）：shader の組み立て（program の数の増え）・絵の送り（texImage の量）・形の送り（bufferData の量）・音の解き（decodeAudioData）・
//     JS（tick の中の一番重い持ち場）・JS の外（間隔 − tick の JS が大きい＝GPU・合成・Promise/timer の仕事。Safari では分けて測れない）。
//   まとめ：右上の小さな波形を触るか、ステージの終わり（clear・over）で 1 枚の画を出す。オーナーが画面写真で送る。
//   値は集計（1ms 刻みの度数・1 秒ごとの最大）だけを持つので、長く遊んでもメモリは増えない（数十 KB）。5 秒ごとに localStorage へ写し、次の読み込みでも前の記録を開ける。

const BIN = 300;   // 度数の刻み 1ms、300ms 以上は最後の箱
const GRP = ['戦い', '間', '他'];   // 戦い＝phase duel、間＝intro（登場・継ぎ目の走り）、他＝題名・ホーム・結果など
const KEY = 'kz.perfhud.rec', KEYP = 'kz.perfhud.prev';
const LONG = 33.4;   // 長いコマ（60Hz の 2 コマ分を越えた）
const COL = { bg: '#191919', panel: '#232323', grid: '#383838', ink: '#e8e8e8', sub: '#a8a8a8', good: '#0aac23', warn: '#fbb315', serious: '#f18a59', crit: '#dc3c3d', s1: '#338ced', s7: '#9887ef' };
const CAT = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'];   // dataviz の既定の 8 色（暗い面）。持ち場の色は名で固定（順位で塗らない）
const SECN = ['draw', 'combat', 'present', 'fx', 'city', 'seam', 'ui', 'xf'];   // 色を持つ持ち場（残りは「その他」の灰）
const band = (ms) => (ms <= 17.5 ? COL.good : ms <= LONG ? COL.warn : ms <= 50 ? COL.serious : COL.crit);

export function makePerfHud(L, R, renderer) {
  const now = () => performance.now();
  const mkA = () => ({ v: 1, t0: Date.now(), hist: GRP.map(() => new Array(BIN + 1).fill(0)), js: GRP.map(() => new Array(101).fill(0)), sec: {}, nF: [0, 0, 0], secs: [], long: [], cause: {}, nLong: 0, pause: 0, q: [], meta: {} });
  let A = mkA();
  // 前の読み込みの記録（遊んだ秒が 10 秒を越えていた物）
  let prev = null; try { const s = localStorage.getItem(KEY); if (s) { const o = JSON.parse(s); if (o && o.secs && o.secs.length > 10) { localStorage.setItem(KEYP, s); prev = o; } else { const p = localStorage.getItem(KEYP); prev = p ? JSON.parse(p) : null; } } else { const p = localStorage.getItem(KEYP); prev = p ? JSON.parse(p) : null; } } catch (e) { prev = null; }

  // ── gl の送りを数える（長いコマの原因の目安。数えるだけ）──
  const io = { texB: 0, bufB: 0, au: 0 };
  try { const gl = renderer.getContext(); const bytesOf = (a) => { for (let i = a.length - 1; i >= 0; i--) { const x = a[i]; if (x && x.byteLength !== undefined) return x.byteLength; if (x && x.width && x.height) return x.width * x.height * 4; } return 0; };
    for (const n of ['texImage2D', 'texSubImage2D', 'compressedTexImage2D', 'compressedTexSubImage2D', 'texImage3D', 'texSubImage3D']) { const o = gl[n]; if (o) gl[n] = function () { io.texB += bytesOf(arguments); return o.apply(this, arguments); }; }
    for (const n of ['bufferData', 'bufferSubData']) { const o = gl[n]; if (o) gl[n] = function () { const a = arguments; io.bufB += typeof a[1] === 'number' ? a[1] : bytesOf(a); return o.apply(this, arguments); }; }
  } catch (e) { /* 数えられなくても記録は続く */ }
  try { const BA = window.BaseAudioContext || window.AudioContext; if (BA && BA.prototype.decodeAudioData) { const o = BA.prototype.decodeAudioData; BA.prototype.decodeAudioData = function () { io.au++; return o.apply(this, arguments); }; } } catch (e) { /* */ }

  // ── 毎コマ（main.js の loop から）──
  let lastT = 0, skipUntil = performance.now() + 3000, prevRec = null, evI = 0, curSec = -1, secRow = null, playT = 0, lastSave = 0, autoN = 0;
  const progs = () => { try { return renderer.info.programs ? renderer.info.programs.length : 0; } catch (e) { return 0; } };
  let pr0 = progs();
  document.addEventListener('visibilitychange', () => { skipUntil = performance.now() + 500; });   // 読み込みの直後 3 秒と、裏から戻った 0.5 秒は数えない
  const grpOf = () => { const ph = R.state && R.state.phase; return ph === 'duel' ? 0 : ph === 'intro' ? 1 : 2; };
  const evs = []; const pullEv = () => { const S = R.combat && R.combat.sim && R.combat.sim(); if (!S || !S.events) return; if (S.events.length < evI) evI = 0; while (evI < S.events.length) { const e = S.events[evI++]; if (e && e.type) { evs.push([now(), e.type]); if (evs.length > 12) evs.shift(); } } };
  const F = {
    // ms＝この rAF までの間隔、js＝この rAF で回した tick の時間、sec＝tick の中の持ち場ごとの時間（main.js の SEC。読んだら空にする）
    frame(ms, js, sec) {
      const t = now(); pullEv();
      const top = { k: '', ms: 0 }; for (const k in sec) { const v = sec[k]; if (v > top.ms) { top.k = k; top.ms = v; } }
      const pr = progs(), dpr = pr - pr0; pr0 = pr;
      const g = grpOf();
      const rec = { t, js, top: top.k, topMs: top.ms, g, pr: dpr, texB: io.texB, bufB: io.bufB, au: io.au, mode: (() => { const S = R.combat && R.combat.sim && R.combat.sim(); return S ? S.mode : ''; })(), ph: R.state && R.state.phase, q: L.Q && L.Q.name };
      io.texB = 0; io.bufB = 0; io.au = 0;
      if (L.auto && L.auto.log && L.auto.log.length !== autoN) { for (let i = autoN; i < L.auto.log.length; i++) A.q.push(Object.assign({ at: +(playT).toFixed(1) }, L.auto.log[i])); autoN = L.auto.log.length; }
      if (t < skipUntil || document.hidden) { prevRec = rec; for (const k in sec) sec[k] = 0; return; }
      if (ms > 1500) { A.pause++; prevRec = rec; for (const k in sec) sec[k] = 0; return; }
      // 度数（この間隔は、前のコマの仕事＋GPU の結果。前のコマの組で数える）
      const pg = prevRec ? prevRec.g : g; A.hist[pg][Math.min(BIN, Math.round(ms))]++; A.nF[pg]++; A.js[pg][Math.min(100, Math.round(js))]++;
      const SS = A.sec[pg] || (A.sec[pg] = {}); for (const k in sec) { SS[k] = (SS[k] || 0) + sec[k]; sec[k] = 0; }
      if (pg < 2) { playT += ms / 1000; const s = Math.floor(playT); if (s !== curSec) { curSec = s; secRow = [0, 0, 0, pg, 0]; A.secs.push(secRow); } secRow[0] = Math.max(secRow[0], ms); secRow[1] += ms; secRow[2]++; if (ms > LONG) secRow[4]++; if (pg === 0) secRow[3] = 0; }
      // 長いコマ：前のコマ（prevRec）で起きた事から原因の目安を決める
      if (ms > LONG && pg < 2 && prevRec) {
        const p = prevRec, other = ms - p.js; let c;
        if (p.pr > 0) c = 'shader の組み立て'; else if (p.texB > 262144) c = '絵の送り'; else if (p.bufB > 524288) c = '形の送り'; else if (p.au > 0) c = '音の解き'; else if (p.js > other) c = 'JS：' + (p.top || '?'); else c = 'JS の外（GPU など）';
        A.nLong++; A.cause[c] = (A.cause[c] || 0) + 1;
        const ev = evs.filter((e) => p.t - e[0] < 600).map((e) => e[1]).slice(-3);
        const L1 = { at: +playT.toFixed(1), ms: +ms.toFixed(1), js: +p.js.toFixed(1), top: p.top, topMs: +p.topMs.toFixed(1), c, g: pg, mode: p.mode, ev, pr: p.pr, texK: Math.round(p.texB / 1024) };
        A.long.push(L1); if (A.long.length > 40) { A.long.sort((a, b) => b.ms - a.ms); A.long.length = 24; }
      }
      prevRec = rec; lastT = t;
      if (t - lastSave > 5000) { lastSave = t; save(); }
      if (mini) drawMini(ms);
    },
  };
  const save = () => { try { A.meta = meta(); localStorage.setItem(KEY, JSON.stringify(A)); } catch (e) { /* 書けなくても続く */ } };
  const meta = () => ({ boot: (() => { const li = L.loadInfo || {}; const o = { t0: li.t0, w: li.worldMs, v: li.vrmMs, c: li.charsMs, r: li.readyAt, f: li.frame1At };
      try { const js = performance.getEntriesByType('resource').filter((e) => /\.js(\?|$)/.test(e.name) && e.startTime < (li.t0 || 1e9)), nav = performance.getEntriesByType('navigation')[0];   // §8.34：js の読みが取りか CPU か（起動の始まりまでに取った js）
        o.jsN = js.length; o.jsSW = js.filter((e) => e.workerStart > 0).length; o.jsC = js.filter((e) => e.transferSize === 0 && e.decodedBodySize > 0).length; o.jsEnd = Math.round(js.reduce((a, e) => Math.max(a, e.responseEnd), 0)); o.jsDur = Math.round(js.reduce((a, e) => a + (e.responseEnd - e.startTime), 0) / Math.max(1, js.length)); o.dcl = nav ? Math.round(nav.domContentLoadedEventStart) : null; } catch (e) { /* 取れない端末 */ }
      return o; })(), ua: navigator.userAgent.replace(/^Mozilla\/5\.0 /, '').slice(0, 110), dpr: window.devicePixelRatio, size: L.size ? L.size.join('×') : '', q: L.Q ? L.Q.name : '', auto: !!(L.auto && L.auto.on), stage: (R.stages && R.stages.n) || (R.state && R.state.stage) || 0, perf: ['perf=0', 'perf2=0'].filter((k) => new RegExp('[?&]' + k + '\\b').test(location.search)).join(' '), calls: L.info ? L.info.calls : 0, tris: L.info ? L.info.tris : 0, psc: (() => { try { return renderer.extensions.has('KHR_parallel_shader_compile') ? 1 : 0; } catch (e) { return -1; } })(), progs: progs(), kept: L.progKeep ? L.progKeep.n : -1 });

  // ── 右上の小さな波形（直近 48 コマ）。触るとまとめ ──
  const mini = document.createElement('canvas'); const MW = 52, MH = 22, dp = Math.min(3, window.devicePixelRatio || 1);
  mini.width = MW * dp; mini.height = MH * dp; Object.assign(mini.style, { position: 'fixed', right: 'max(6px, env(safe-area-inset-right))', top: 'max(6px, env(safe-area-inset-top))', width: MW + 'px', height: MH + 'px', zIndex: 60, borderRadius: '4px', background: 'rgba(25,25,25,.72)', touchAction: 'none' });
  mini.setAttribute('aria-label', 'コマの時間のまとめを開く');
  const mring = new Float32Array(48); let mi = 0;
  const mc = mini.getContext('2d');
  function drawMini(ms) { mring[mi = (mi + 1) % 48] = ms; if (mi % 4) return; mc.setTransform(dp, 0, 0, dp, 0, 0); mc.clearRect(0, 0, MW, MH); const y = (v) => MH - 2 - Math.min(1, v / 66) * (MH - 4);
    mc.strokeStyle = COL.grid; mc.lineWidth = 1; mc.beginPath(); mc.moveTo(2, y(33.3)); mc.lineTo(MW - 2, y(33.3)); mc.stroke();
    for (let i = 0; i < 48; i++) { const v = mring[(mi + 1 + i) % 48]; mc.fillStyle = band(v); const h = MH - 2 - y(v); mc.fillRect(2 + i, MH - 2 - h, 1, Math.max(1, h)); } }
  const stop = (e) => { e.stopPropagation(); e.preventDefault(); };
  for (const ev of ['pointerdown', 'touchstart', 'mousedown']) mini.addEventListener(ev, stop, { passive: false });
  mini.addEventListener('pointerup', (e) => { stop(e); show(); });
  document.body.appendChild(mini);

  // ── まとめの 1 枚（canvas に全部描く＝画面写真 1 枚で送れる）──
  let card = null;
  function show(which) {
    if (card) { card.remove(); card = null; }
    const useP = which === 'prev' || (which !== 'cur' && A.secs.length < 5 && prev);
    const D = useP ? prev : (A.meta = meta(), A);
    card = document.createElement('div'); Object.assign(card.style, { position: 'fixed', inset: '0', zIndex: 70, background: COL.bg, overflow: 'auto', touchAction: 'pan-y' });
    const cv = document.createElement('canvas'); const W = Math.min(window.innerWidth, 520), H = Math.max(window.innerHeight, 800); cv.width = W * dp; cv.height = H * dp; cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.style.display = 'block'; cv.style.margin = '0 auto';
    card.appendChild(cv);
    const bar = document.createElement('div'); Object.assign(bar.style, { position: 'fixed', left: '0', right: '0', bottom: 'max(10px, env(safe-area-inset-bottom))', display: 'flex', gap: '10px', justifyContent: 'center' });
    const btn = (t, f) => { const b = document.createElement('button'); b.textContent = t; Object.assign(b.style, { font: '13px/1 system-ui, sans-serif', padding: '9px 14px', borderRadius: '8px', border: '1px solid #555', background: '#2b2b2b', color: COL.ink }); b.addEventListener('pointerdown', stop, { passive: false }); b.addEventListener('pointerup', (e) => { stop(e); f(); }); bar.appendChild(b); };
    btn('閉じる', () => { card.remove(); card = null; });
    if (prev && !useP) btn('前の記録', () => show('prev')); if (useP && A.secs.length) btn('今の記録', () => show('cur'));
    if (!useP) btn('消して測り直す', () => { A = mkA(); playT = 0; curSec = -1; save(); card.remove(); card = null; });
    card.appendChild(bar);
    for (const ev of ['pointerdown', 'touchstart', 'mousedown', 'pointerup', 'click']) card.addEventListener(ev, (e) => e.stopPropagation());
    document.body.appendChild(card);
    draw(cv.getContext('2d'), W, H, D, useP);
  }
  F.show = show; F.data = () => A; F.save = save;

  // ステージの終わり（clear・over）で自動で出す（その時の結果の画の上。閉じると下の画へ戻る）
  let wasEnd = false;
  setInterval(() => { const ph = R.state && R.state.phase, end = ph === 'clear' || ph === 'over'; if (end && !wasEnd && A.secs.length > 10) { save(); setTimeout(() => show('cur'), 1200); } wasEnd = end; }, 500);
  addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  return F;
}

// ── まとめの描き ──
function pctOf(h, q) { const n = h.reduce((a, b) => a + b, 0); if (!n) return 0; let k = Math.ceil(n * q), s = 0; for (let i = 0; i < h.length; i++) { s += h[i]; if (s >= k) return i; } return h.length - 1; }
function draw(c, W, H, D, isPrev) {
  const dp = c.canvas.width / W; c.setTransform(dp, 0, 0, dp, 0, 0);
  c.fillStyle = COL.bg; c.fillRect(0, 0, W, H);
  const F = (s, w = 400) => `${w} ${s}px system-ui, -apple-system, "Hiragino Sans", sans-serif`;
  const txt = (s, x, y, o = {}) => { c.font = F(o.size || 11, o.w); c.fillStyle = o.col || COL.ink; c.textAlign = o.al || 'left'; c.textBaseline = o.bl || 'alphabetic'; c.fillText(s, x, y); };
  const rr = (x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); c.fill(); };
  const P = 14, IW = W - P * 2; let y = 10;
  const legend = (items, x, yy) => { for (const [col, lab] of items) { rr(x, yy - 8, 8, 8, 2, col); txt(lab, x + 11, yy, { size: 9, col: COL.sub }); x += 11 + c.measureText(lab).width + 9; } return x; };
  const play = D.hist[0].map((v, i) => v + D.hist[1][i]), nPlay = play.reduce((a, b) => a + b, 0);
  const med = pctOf(play, 0.5), p95 = pctOf(play, 0.95), p99 = pctOf(play, 0.99), n33 = play.reduce((s, v, i) => s + (i > LONG ? v : 0), 0);
  const secT = D.secs.length, M = D.meta || {}; let bootH = 0;   // bootH：起動の内訳の 2 行（§8.33）の高さ
  // 見出し
  txt('コマの時間（遊びの間）' + (isPrev ? '・前の記録' : ''), P, y + 14, { size: 15, w: 600 });
  txt(`S${M.stage || '?'} ・ ${secT} 秒 ・ ${nPlay} コマ ・ 画質 ${M.q || '?'}${M.auto ? '（自動）' : ''} ・ ${M.size || ''} ・ 画素比 ${M.dpr || ''}${M.perf ? ' ・ ' + M.perf : ''}`, P, y + 31, { size: 10, col: COL.sub });
  txt((M.ua || '').slice(0, 64), P, y + 44, { size: 9, col: COL.sub }); txt(`shader の並列の組み立て ${M.psc === 1 ? 'あり' : M.psc === 0 ? 'なし' : '?'} ・ program ${M.progs ?? '?'}（取り置き ${M.kept ?? '?'}） ・ 描画 ${M.calls ?? ''} ・ 三角形 ${M.tris ? Math.round(M.tris / 1000) + 'k' : ''}`, P, y + 56, { size: 9, col: COL.sub });
  txt(new Date(D.t0).toLocaleString('ja-JP'), W - P, y + 14, { size: 9, col: COL.sub, al: 'right' });
  { let e = null; try { e = JSON.parse(sessionStorage.getItem('kz.trlog') || '[]').find((x) => x.k === 'play' && x.play != null); } catch (er) { e = null; } { const bt = D.meta && D.meta.boot, s2 = (x) => (x == null || isNaN(x) ? '?' : (x / 1000).toFixed(2)); if (bt && bt.t0 != null) { bootH = 26; txt(`起動（頁の頭から秒、docs/127 §8.33）：js ${s2(bt.t0)} ・ 世界 ${s2(bt.t0 + bt.w)} ・ 人物の読み ${s2(bt.t0 + bt.v)}`, P, y + 70, { size: 9, col: COL.sub }); txt(`　人物 ${s2(bt.t0 + bt.c)} ・ ready ${s2(bt.r)} ・ 初めての描き ${bt.f != null && bt.r != null ? ((bt.f - bt.r) / 1000).toFixed(2) : '?'} 秒`, P, y + 82, { size: 9, col: COL.sub }); if (bt.jsN != null) { bootH = 38; txt(`　js ${bt.jsN} 個（sw ${bt.jsSW}・キャッシュ ${bt.jsC}）取り終わり ${s2(bt.jsEnd)} ・ 1 個 ${bt.jsDur}ms ・ DOM ${s2(bt.dcl)}`, P, y + 94, { size: 9, col: COL.sub }); } } } if (e) txt(`ステージへ（TR、docs/156 §19）：選んで→札 ${e.s}秒 ・ 札→動ける ${e.cp ?? '?'}秒 ・ 選んで→動ける ${e.play}秒 ・ その間の最長のコマ ${e.maxF}ms`, P, y + 56, { size: 9, col: COL.sub }); }   // 時刻は home.js が kz.trlog に書く
  y += 64 + bootH;
  // 数の札 4 枚：値＋60Hz の 1 コマ（16.7）・2 コマ（33.3）・3 コマ（50）に対する目盛り
  { const tiles = [['中央値', med], ['P95', p95], ['P99', p99]], tw = (IW - 9) / 4;
    tiles.forEach(([k, v], i) => { const x = P + i * (tw + 3); rr(x, y, tw, 54, 6, COL.panel); txt(k, x + 8, y + 15, { size: 10, col: COL.sub }); txt(v >= BIN ? BIN + '+' : String(v), x + 8, y + 37, { size: 20, w: 600 }); txt('ms', x + 8 + c.measureText(v >= BIN ? BIN + '+' : String(v)).width + 3, y + 37, { size: 10, col: COL.sub });
      const gx = x + 8, gw = tw - 16, f = Math.min(1, v / 66.7); rr(gx, y + 45, gw, 3, 1.5, COL.grid); rr(gx, y + 45, Math.max(3, gw * f), 3, 1.5, band(v)); });
    const x = P + 3 * (tw + 3); rr(x, y, tw, 54, 6, COL.panel); txt('33ms 越え', x + 8, y + 15, { size: 10, col: COL.sub }); txt(String(n33), x + 8, y + 37, { size: 20, w: 600 }); txt(`${nPlay ? (n33 / nPlay * 100).toFixed(1) : 0}%`, x + 8 + c.measureText(String(n33)).width + 4, y + 37, { size: 10, col: COL.sub });
    const per = secT ? n33 / (secT / 60) : 0; rr(x + 8, y + 45, tw - 16, 3, 1.5, COL.grid); rr(x + 8, y + 45, Math.max(3, (tw - 16) * Math.min(1, per / 60)), 3, 1.5, per < 6 ? COL.good : per < 20 ? COL.warn : COL.crit); }
  y += 64;
  // 度数（間隔の分布）：帯ごとの棒
  { const B = [[0, 17.5, '〜17'], [17.5, 20.5, '18-20'], [20.5, 25.5, '21-25'], [25.5, LONG, '26-33'], [LONG, 50.5, '34-50'], [50.5, 100.5, '51-100'], [100.5, 1e9, '100+']];
    const cnt = B.map(([a, b]) => play.reduce((s, v, i) => s + (i > a && i <= b ? v : 0), 0)), mx = Math.max(1, ...cnt), h = 58;
    txt('間隔の分布（コマ数。縦は平方根の目盛り）', P, y + 10, { size: 11, w: 600 }); y += 28;
    const bw = (IW - 6 * 4) / 7; cnt.forEach((v, i) => { const x = P + i * (bw + 4), bh = v ? Math.max(2, h * Math.sqrt(v / mx)) : 0, col = band(B[i][0] + 0.1);
      rr(x, y + h - bh, bw, bh, 3, col); c.fillStyle = col; c.fillRect(x, y + h - Math.min(bh, 3), bw, Math.min(bh, 3));
      txt(String(v), x + bw / 2, y + h - bh - 3, { size: 10, al: 'center' }); txt(B[i][2], x + bw / 2, y + h + 12, { size: 9, col: COL.sub, al: 'center' }); });
    c.fillStyle = COL.grid; c.fillRect(P, y + h, IW, 1); y += h + 22; }
  // 時の流れ：1 秒ごとの最も長い間隔（棒）と平均（点）。下の帯は 戦い／間
  { txt('時の流れ（1 秒ごとの最長の間隔・点は平均）', P, y + 10, { size: 11, w: 600 }); legend([[COL.s1, '下の帯：戦い'], [COL.s7, '間'], [COL.ink, '▲ 画質の自動の下げ']], P, y + 24); y += 30;
    const h = 76, n = Math.max(1, D.secs.length), bw = IW / n, ys = (v) => y + h - Math.min(1, Math.sqrt(Math.max(0, v) / 200)) * h;
    for (const [v, lab] of [[16.7, '16.7'], [33.3, '33'], [100, '100'], [200, '200']]) { c.fillStyle = COL.grid; c.fillRect(P, ys(v), IW, 1); txt(lab, P + IW, ys(v) - 2, { size: 8, col: COL.sub, al: 'right' }); }
    D.secs.forEach((s, i) => { const x = P + i * bw, w = Math.max(0.6, bw - (bw > 3 ? 1 : 0)); c.fillStyle = band(s[0]); c.fillRect(x, ys(s[0]), w, y + h - ys(s[0])); c.fillStyle = s[3] === 0 ? COL.s1 : COL.s7; c.fillRect(x, y + h + 3, Math.max(0.6, bw), 4); });
    c.fillStyle = COL.ink; D.secs.forEach((s, i) => { const x = P + i * bw + bw / 2, v = s[1] / Math.max(1, s[2]); c.fillRect(x - 0.75, ys(v) - 0.75, 1.5, 1.5); });
    txt('0', P, y + h + 18, { size: 8, col: COL.sub }); txt(n + ' 秒', P + IW, y + h + 18, { size: 8, col: COL.sub, al: 'right' });
    // 画質の自動の下げ
    for (const q of D.q || []) { const x = P + Math.min(IW, (q.at || 0) * bw); c.fillStyle = COL.ink; c.beginPath(); c.moveTo(x, y + h + 9); c.lineTo(x - 3, y + h + 15); c.lineTo(x + 3, y + h + 15); c.fill(); }
    y += h + 26; }
  // tick の中の持ち場（戦いのコマ 1 つあたりの平均 ms）
  { const nf = Math.max(1, D.nF[0]), S = D.sec[0] || {}, ent = Object.entries(S).map(([k, v]) => [k, v / nf]).sort((a, b) => b[1] - a[1]);
    const named = ent.filter(([k]) => SECN.includes(k)).slice(0, 7), rest = ent.filter(([k]) => !named.some((x) => x[0] === k)).reduce((s, x) => s + x[1], 0); const rows = named.concat(rest > 0.005 ? [['その他', rest]] : []);
    const jsMed = pctOf(D.js[0], 0.5), jsP95 = pctOf(D.js[0], 0.95);
    txt(`JS の内訳（戦いの 1 コマの平均 ms）・tick 中央値 ${jsMed} / P95 ${jsP95}`, P, y + 10, { size: 11, w: 600 }); y += 16;
    const mx = Math.max(1, ...rows.map((r) => r[1])), lw = 58, rh = 13;
    rows.forEach(([k, v], i) => { const col = k === 'その他' ? '#7a7a7a' : CAT[SECN.indexOf(k)]; txt(k, P + lw - 4, y + i * rh + 10, { size: 10, col: COL.sub, al: 'right' }); rr(P + lw, y + i * rh + 2, Math.max(2, (IW - lw - 40) * v / mx), rh - 4, 2, col); txt(v.toFixed(2), P + lw + Math.max(2, (IW - lw - 40) * v / mx) + 4, y + i * rh + 10, { size: 10 }); });
    y += Math.max(1, rows.length) * rh + 10; }
  // 長いコマの原因の目安（件数）
  { const ent = Object.entries(D.cause || {}).sort((a, b) => b[1] - a[1]).slice(0, 6), mx = Math.max(1, ...ent.map((e) => e[1])), lw = 128, rh = 13;
    txt(`33ms 越えの原因の目安（${D.nLong || 0} 件。前のコマで起きた事から）`, P, y + 10, { size: 11, w: 600 }); y += 16;
    if (!ent.length) txt('なし', P, y + 10, { size: 10, col: COL.sub });
    ent.forEach(([k, v], i) => { txt(k, P + lw - 4, y + i * rh + 10, { size: 10, col: COL.sub, al: 'right' }); rr(P + lw, y + i * rh + 2, Math.max(2, (IW - lw - 30) * v / mx), rh - 4, 2, k.startsWith('JS の外') ? COL.s7 : k.startsWith('JS') ? COL.s1 : COL.serious); txt(String(v), P + lw + Math.max(2, (IW - lw - 30) * v / mx) + 4, y + i * rh + 10, { size: 10 }); });
    y += Math.max(1, ent.length) * rh + 10; }
  // 一番長いコマ（上位 8）：棒＝間隔、濃い所＝tick の JS
  { const top = (D.long || []).slice().sort((a, b) => b.ms - a.ms).slice(0, Math.max(3, Math.min(8, Math.floor((H - 70 - y - 30) / 25)))), mx = Math.max(100, ...top.map((x) => x.ms)), rh = 25;
    txt('長いコマの上位（棒＝間隔、白い所＝その前の tick の JS）', P, y + 10, { size: 11, w: 600 }); y += 15;
    top.forEach((x, i) => { const yy = y + i * rh, bw = (IW - 50) * Math.min(1, x.ms / mx), jw = (IW - 50) * Math.min(1, x.js / mx);
      rr(P, yy + 3, Math.max(2, bw), 7, 2, band(x.ms)); rr(P, yy + 3, Math.max(1, Math.min(bw, jw)), 7, 2, '#ffffff55'); txt(`${Math.round(x.ms)}ms`, P + IW, yy + 10, { size: 10, al: 'right' });
      txt(`${x.at}s ${GRP[x.g]}・${x.mode || ''} ／ ${x.c}${x.top && !x.c.startsWith('JS：') ? '（最重 ' + x.top + ' ' + x.topMs + 'ms）' : ' ' + x.topMs + 'ms'}${x.ev && x.ev.length ? ' ／ ' + x.ev.join(',') : ''}${x.pr ? ' ／ prog+' + x.pr : ''}${x.texK ? ' ／ 絵 ' + x.texK + 'KB' : ''}`.slice(0, 92), P, yy + 21, { size: 9, col: COL.sub }); });
    y += top.length * rh + 6; }
  { const yy = Math.min(H - 58, y + 10); const x = legend([[COL.good, '〜17.5ms'], [COL.warn, '〜33'], [COL.serious, '〜50'], [COL.crit, '50〜']], P, yy); txt(`裏に回った・1.5 秒越えは除く（${D.pause || 0} 回）`, x, yy, { size: 9, col: COL.sub }); }
}
