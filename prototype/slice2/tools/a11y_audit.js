// 字の読みやすさの総点検（docs/132 §31、AU の監査 docs/172 A6 の続き）：画面ごとに、見えている字の大きさと、字と背の明るさの比を測る。
//   node tools/a11y_audit.js [画面,…]   出力：shots/a11y/<画面>_a.png（ふつう）・_b.png（字の塗りだけ消した＝字の後ろの地）・a11y.json（字ごとの大きさ・色・箱）
//   比は tools/a11y_contrast.py で計算する（_b.png の箱の中の地と、字の色を重ねて WCAG 2.2 の比）。字の縁取り（text-shadow）は消さない＝地の一部として測る。
//   設定は、行を全部撮る（下の「閉じる」帯に隠れる行が無いか。行の下の端と帯の上の端を比べる）。
const Q = require('./qa_lib.js'), path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, '..', 'shots/a11y'); fs.mkdirSync(OUT, { recursive: true });
const ONLY = process.argv[2] ? process.argv[2].split(',') : null, want = (n) => !ONLY || ONLY.includes(n);
const ALL = Q.PROG({ cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 }, skills: { mawari: 1, kazenori: 1, kuzushi: 1, iaigiri: 1 } });
const res = {};
// QA_LANG=en：英語の画面で撮る（?lang=en、釦の字は lang_en.js の訳で探す）。QA_TAG：出力の名に付ける（大きさ・言語ごとに分ける）
const EN = process.env.QA_LANG === 'en', TAG = process.env.QA_TAG ? '_' + process.env.QA_TAG : '';
if (process.env.QA_Q) { const o1 = Q.openQA; Q.openQA = (b, q, o) => o1(b, q + '&' + process.env.QA_Q, o); }   // QA_Q：問いを足す（rm=1 など）
if (EN) { const T = { 設定: 'Settings', 主人公: 'Hero', ステージ: 'Stage', 修練: 'Training', 技: 'Skills', 鍛冶場: 'Forge', 提供割合: 'Rates', '1回打つ': 'Forge x1', 一振り打つ: 'Forge x1', 戻る: 'Back', 閉じる: 'Close', もう1回: 'Again', もう一度: 'Retry' }, t0 = Q.tapSel, o0 = Q.openQA;
  Q.tapSel = (r, sel, text, o) => t0(r, sel, text == null ? text : [].concat(text).flatMap((x) => [x, T[x] || x]), o); Q.openQA = (b, q, o) => o0(b, q + '&lang=en', o); }
// 見えている字を集める（字の入った文字の節ごと。親の要素の大きさ・色・透明の積）
const collect = () => { const out = [], W = innerWidth, H = innerHeight, tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const opa = (e) => { let o = 1; for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= +cs.opacity; } return o; };
  for (let n = tw.nextNode(); n; n = tw.nextNode()) { const t = n.nodeValue.replace(/\s+/g, ''); if (!t) continue; const e = n.parentElement; if (!e || /^(SCRIPT|STYLE|TITLE)$/.test(e.tagName)) continue;
    const rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.right < 0 || r.bottom < 0 || r.left > W || r.top > H) continue;
    const o = opa(e); if (o < 0.05) continue; const cs = getComputedStyle(e), c = cs.color.match(/[\d.]+/g).map(Number);
    const top = document.elementFromPoint(Math.min(W - 1, Math.max(0, r.left + r.width / 2)), Math.min(H - 1, Math.max(0, r.top + r.height / 2))), cov = !!top && !(e === top || e.contains(top) || top.contains(e));
    out.push({ t: t.slice(0, 24), fs: +parseFloat(cs.fontSize).toFixed(2), fw: cs.fontWeight, rgb: c.slice(0, 3), a: +((c[3] == null ? 1 : c[3]) * o).toFixed(3), box: [r.left, r.top, r.width, r.height].map((v) => +v.toFixed(1)), cls: (e.className && e.className.baseVal == null ? e.className : '').toString().slice(0, 40), cov }); }
  return out; };
const HIDE = '*{color:transparent!important;-webkit-text-fill-color:transparent!important;caret-color:transparent!important}';
async function scan(r, name) { const p = r.p; if (!want(name.split('_')[0]) && !want(name)) return; await Q.wait(p, 500);
  await p.screenshot({ path: path.join(OUT, name + TAG + '_a.png') }); const els = await p.evaluate(collect);
  await p.evaluate((css) => { const s = document.createElement('style'); s.id = 'a11yhide'; s.textContent = css; document.head.appendChild(s); }, HIDE); await (p.shellPage || p).waitForTimeout(80);
  await p.screenshot({ path: path.join(OUT, name + TAG + '_b.png') }); await p.evaluate(() => { const s = document.getElementById('a11yhide'); if (s) s.remove(); });
  const tgs = await p.evaluate(() => { const W = innerWidth, H = innerHeight, out = [];   // 押す所の大きさ（docs/186）：見えている釦・入口の、当たりの箱（::before の広げも含めて elementFromPoint で確かめる）
    const cand = new Set(document.querySelectorAll('button,a[href],[role=button],.ent,.bd,input,select,[data-k]')); for (const e of document.querySelectorAll('body *')) { if (getComputedStyle(e).cursor === 'pointer' && !(e.parentElement && getComputedStyle(e.parentElement).cursor === 'pointer')) cand.add(e); }   /* 釦の形でない押す所（cursor:pointer の一番外） */
    for (const e of cand) { if ([...cand].some((o) => o !== e && o.contains(e))) continue; const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.right < 0 || r.bottom < 0 || r.left > W || r.top > H) continue; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.pointerEvents === 'none') continue; let o = 1; for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none') { o = 0; break; } o *= +c.opacity; } if (o < 0.05) continue;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2, hit = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return false; const t = document.elementFromPoint(x, y); return !!t && (t === e || e.contains(t)); };
      let hw = r.width, hh = r.height; for (let d = 0; d <= 12; d += 1) { if (hit(cx, r.top - d)) hh = r.height + d * 2; if (hit(r.left - d, cy)) hw = r.width + d * 2; }   /* 箱の外 12px まで当たるかを見る（透明の広げ） */
      out.push({ t: (e.textContent || e.getAttribute('aria-label') || e.className || '').trim().replace(/\s+/g, ' ').slice(0, 18), cls: String(e.className).slice(0, 30), w: Math.round(r.width), h: Math.round(r.height), hw: Math.round(hw), hh: Math.round(hh) }); } return out; });
  res[name] = { els, tgs }; console.log(name, els.length, 'small-font', els.filter((x) => x.fs < 11).map((x) => x.t + ':' + x.fs).join(' '), '| small-target', tgs.filter((x) => Math.min(x.hw, x.hh) < 44).map((x) => x.t + ':' + x.hw + 'x' + x.hh).join(' ')); }
// 設定：行を全部、下の「閉じる」帯と比べる
async function settingsRows(r) { const p = r.p; const o = await p.evaluate(async () => {
  const close = [...document.querySelectorAll('button')].filter((b) => b.textContent.trim() === '閉じる' && b.getBoundingClientRect().height > 0).pop(); if (!close) return { err: 'no close' };
  let band = close; for (let x = close.parentElement; x && x !== document.body; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.position === 'absolute' || cs.position === 'fixed' || cs.position === 'sticky') { band = x; break; } }
  const bandTop = Math.min(band.getBoundingClientRect().top, close.getBoundingClientRect().top);
  const rows = [...document.querySelectorAll('.kz-item,.kz-seg')].filter((e) => e.getBoundingClientRect().height > 0);
  let sc = rows[0]; while (sc && sc !== document.body) { const cs = getComputedStyle(sc); if (/(auto|scroll)/.test(cs.overflowY) && sc.scrollHeight > sc.clientHeight + 1) break; sc = sc.parentElement; }
  const scroller = sc && sc !== document.body ? sc : null, steps = []; const max = scroller ? scroller.scrollHeight - scroller.clientHeight : 0;
  for (const y of scroller ? [0, max * 0.33, max * 0.66, max] : [0]) { if (scroller) { scroller.scrollTop = y; await new Promise((res) => setTimeout(res, 60)); }
    steps.push({ y: Math.round(y), rows: rows.map((e) => { const q = e.getBoundingClientRect(); return { t: e.textContent.trim().replace(/\s+/g, ' ').slice(0, 16), top: Math.round(q.top), bottom: Math.round(q.bottom), h: Math.round(q.height) }; }) }); }
  // 行ごとに、どこかの位置で帯より上に全部出るか
  const hidden = rows.map((e, i) => ({ i, t: steps[0].rows[i].t, h: steps[0].rows[i].h, ok: steps.some((s) => s.rows[i].bottom <= bandTop && s.rows[i].top >= 0) })).filter((x) => !x.ok);
  if (scroller) scroller.scrollTop = 0; return { bandTop: Math.round(bandTop), n: rows.length, scrollMax: Math.round(max), hidden, last: steps[steps.length - 1].rows.slice(-3), rowH: [...new Set(rows.map((e) => Math.round(e.getBoundingClientRect().height)))] }; });
  res.settingsRows = o; console.log('settingsRows', JSON.stringify(o).slice(0, 400));
  for (let k = 0; k < 4; k++) { await p.evaluate((k) => { const e = document.querySelector('.kz-item'); let sc = e; while (sc && sc !== document.body) { const cs = getComputedStyle(sc); if (/(auto|scroll)/.test(cs.overflowY) && sc.scrollHeight > sc.clientHeight + 1) break; sc = sc.parentElement; } if (sc && sc !== document.body) sc.scrollTop = (sc.scrollHeight - sc.clientHeight) * k / 3; }, k); await (p.shellPage || p).waitForTimeout(120); await p.screenshot({ path: path.join(OUT, `settings_scroll${k}.png`) }); } }
const homeReady = async (p) => { for (let i = 0; i < 40; i++) { await Q.wait(p, 400); if (await p.evaluate(() => document.querySelectorAll('.kz-home button,.kz-home .ent').length > 0)) return true; } return false; };
(async () => { const b = await Q.launch();
  { const r = await Q.openQA(b, 'q=low&seed=7', { init: Q.seed(ALL, Q.META({ tama: 3000 })) }); const p = r.p; await homeReady(p);
    const go = async (sel, text) => { const t = await Q.tapSel(r, sel, text, { must: false }); await Q.wait(p, 900); return !t.miss; };
    await scan(r, 'home');
    if (await go('.kz-home button', '設定')) { await scan(r, 'settings'); await settingsRows(r); await go('button', ['閉じる']); }
    if (await go('.kz-home button', '主人公')) { await scan(r, 'hero'); await go('button', '戻る'); }
    if (await go('.kz-home .ent', 'ステージ')) { await scan(r, 'map'); await go('button', '戻る'); }
    if (await go('.kz-home .ent', ['技', '修練'])) { await scan(r, 'waza'); await go('button', '戻る'); }
    if (await go('.kz-home .ent', '鍛冶場')) { await scan(r, 'forge'); if (await go('button', '提供割合')) { await scan(r, 'forge_rates'); await go('button', ['閉じる', '戻る']); }
      if (await go('.kz button.hit', ['1回打つ', '一振り打つ'])) { for (let i = 0; i < 40; i++) { if (await p.evaluate(() => [...document.querySelectorAll('button')].some((x) => x.textContent.trim() === 'もう1回' && x.getBoundingClientRect().height > 0))) break; await Q.tap(r, 195, 420, 30); await Q.wait(p, 400); } await scan(r, 'forge_result'); await go('button', '戻る'); }
      await go('button', '戻る'); }
    if (await go('.kz-home button.tama', null)) { await scan(r, 'shop'); await go('button', '戻る'); }
    await p.context().close(); }
  // 遊びの中（左上の字・命のバー）：S1・S4・飆
  for (const [nm, q] of [['play_S1', 'stage=1'], ['play_S4', 'stage=4'], ['play_ring', 'ring=1']]) { if (!want('play') && !want(nm)) continue; const r = await Q.openQA(b, `${q}&autostart&seed=7&q=low&god=1`, { init: Q.seed(ALL, Q.META()) }); const p = r.p;
    await p.evaluate(() => { window.RIDE.combat.bot(true, 'human'); }); for (const s of [6, 14]) { await Q.tick(p, s === 6 ? 360 : 480, true); await scan(r, `${nm}_t${s}`); } await p.context().close(); }
  // 止め（遊びの中の一時停止）とステージのクリアの結果（docs/186）
  if (want('pause')) { const r = await Q.openQA(b, 'stage=1&autostart&seed=7&q=low&god=1', { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.tick(p, 240, true); await p.evaluate(() => window.RIDE.home && window.RIDE.home.pause && window.RIDE.home.pause()); await Q.wait(p, 900); await scan(r, 'pause'); await p.context().close(); }
  if (want('clear')) { const r = await Q.openQA(b, 'stage=1&set=boss&autostart&bot=human&seed=7&q=low', { init: Q.seed(ALL, Q.META()) }); const p = r.p; const ph = () => p.evaluate(() => window.RIDE.state && window.RIDE.state.phase);
    for (let i = 0; i < 3 && (await ph()) !== 'clear'; i++) { for (let k = 0; k < 40; k++) { const ok = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return S && S.devKill ? S.devKill() : false; }).catch(() => false); if (ok) break; await Q.tick(p, 30, true); } for (let k = 0; k < 12 && (await ph()) !== 'clear'; k++) await Q.tick(p, 60, true); }
    await Q.tick(p, 600, true); await p.evaluate(() => window.RIDE.meta && window.RIDE.meta.resultSkip && window.RIDE.meta.resultSkip()); await Q.wait(p, 2500); await scan(r, 'clear'); await p.context().close(); }
  // 負けと結果：bot なし・無敵なしで、負けの画と結果の画まで進める
  if (want('defeat') || want('result')) { const r = await Q.openQA(b, 'stage=1&autostart&seed=7&q=low', { init: Q.seed(ALL, Q.META()) }); const p = r.p; let seenD = false;
    for (let i = 0; i < 200; i++) { await Q.tick(p, 30, true); const st = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return { m: S && S.mode, btn: [...document.querySelectorAll('button')].filter((x) => x.getBoundingClientRect().height > 0).map((x) => x.textContent.trim()).join('|') }; });
      if (!seenD && st.m === 'defeat') { seenD = true; await Q.wait(p, 900); await scan(r, 'defeat'); }
      if (seenD && /もう一度|やり直す|もう1回|続ける|戻る/.test(st.btn)) { await Q.wait(p, 4500); await scan(r, 'result'); break; } }   /* 負けてから「もう一度」が出るまで約 3.7 秒（docs/172 §2.4） */
    await p.context().close(); }
  fs.writeFileSync(path.join(OUT, 'a11y' + TAG + '.json'), JSON.stringify(res)); await b.close(); })();
