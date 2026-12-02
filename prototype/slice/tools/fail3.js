// 3戦の失敗側（docs/75 §14）：(1) 2戦目・3戦目で負ける → 結果 → タップ → 同じ戦いから（区画も相手もそのまま）、(2) 3戦目（夜）から「はじめから」へ戻る＝夜を出て夕方へ（影の地図・空の絵を作り直す）、
// (3) 区画を夕→夜→夕と 2 往復して、テクスチャ（WebGL の確保）が増え続けないか。node tools/fail3.js OUTDIR
const fs = require('fs'), path = require('path'); const { open, launch } = require('./harness');
const out = process.argv[2] || '/tmp/slice_fail3'; fs.mkdirSync(out, { recursive: true });
const HOOK = () => { const P = WebGL2RenderingContext.prototype, T = new Map(); let cur = {}, unit = 0;
  const B = { 0x8058: 4, 0x8C43: 4, 0x881A: 8, 0x8814: 16, 0x8229: 1, 0x822B: 2, 0x822D: 2, 0x822F: 4, 0x81A5: 2, 0x81A6: 4, 0x88F0: 4, 0x8CAC: 4, 0x8051: 3, 0x8C41: 3, 0x1908: 4, 0x1907: 3 };
  const CMP = new Set([0x93B0, 0x93D0, 0x8E8C, 0x8E8D, 0x9278, 0x9279, 0x83F3, 0x8C4F, 0x9274, 0x9275, 0x83F1]);
  const rec = (tg, lv, bytes) => { const t = cur[unit + ':' + (tg >= 0x8515 && tg <= 0x851A ? 0x8513 : tg)]; if (!t) return; const e = T.get(t) || {}; e[lv] = bytes; T.set(t, e); };
  const bt = P.bindTexture; P.bindTexture = function (tg, t) { cur[unit + ':' + tg] = t; return bt.apply(this, arguments); };
  const ac = P.activeTexture; P.activeTexture = function (u) { unit = u; return ac.apply(this, arguments); };
  const st = P.texStorage2D; P.texStorage2D = function (tg, lv, f, w, h) { let ww = w, hh = h; for (let l = 0; l < lv; l++) { rec(tg, l, CMP.has(f) ? Math.ceil(ww / 4) * Math.ceil(hh / 4) * 16 : ww * hh * (B[f] || 4)); ww = Math.max(1, ww >> 1); hh = Math.max(1, hh >> 1); } return st.apply(this, arguments); };
  const TK = (t) => (t === 0x140B || t === 0x8D61 ? 2 : t === 0x1406 ? 4 : 1);
  const ti = P.texImage2D; P.texImage2D = function (...a) { try { if (typeof a[3] === 'number' && typeof a[4] === 'number') rec(a[0], a[1], a[3] * a[4] * (a[2] === 0x1908 || a[2] === 0x1907 ? (a[2] === 0x1908 ? 4 : 3) * TK(a[7]) : (B[a[2]] || 4))); else if (a[5] && a[5].width) rec(a[0], a[1], a[5].width * a[5].height * 4); } catch (e) {} return ti.apply(this, a); };
  const ct = P.compressedTexImage2D; P.compressedTexImage2D = function (...a) { try { rec(a[0], a[1], (a[a.length - 1] || {}).byteLength || 0); } catch (e) {} return ct.apply(this, a); };
  const dt = P.deleteTexture; P.deleteTexture = function (t) { T.delete(t); return dt.apply(this, arguments); };
  window.__tex = () => { let s = 0; for (const e of T.values()) for (const v of Object.values(e)) s += v; return +(s / 1048576).toFixed(1); }; };
(async () => {
  const b = await launch(); const R = {};
  const run = async (p, n, stop) => p.evaluate(([n, stop]) => { const L = window.__slice, S = L.R.combat.debug(); for (let i = 0; i < n; i++) { L.tick(1 / 60, false); if (stop && S.mode === stop) break; } L.tick(0, true); return { mode: S.mode, duel: S.duel, theme: L.THEME.name, hp: S.hp, tex: window.__tex(), mem: L.mem(), calls: L.info.calls, tris: L.info.tris, wipe: L.WIPE.st }; }, [n, stop]);
  const until = async (p, cond, max = 6000) => { let r; for (let k = 0; k < max / 30; k++) { r = await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 30; i++) L.tick(1 / 60, false); const S = L.R.combat.debug(); return { mode: S.mode, duel: S.duel, theme: L.THEME.name, wipe: L.WIPE.st }; }); if (cond(r)) break; } return r; };
  for (const d of [2, 3]) {
    const { p, errs } = await open(b, 844, 390, 2, `bot=random&seed=3&duel=${d}`, { init: HOOK });
    const r0 = await run(p, 1, null); const r1 = await until(p, (r) => r.mode === 'over');
    for (let k = 0; k < 3; k++) await run(p, 30, null);
    await p.screenshot({ path: path.join(out, `lose_d${d}_result.jpg`), type: 'jpeg', quality: 80 });
    await p.mouse.click(600, 200); const r2 = await run(p, 90, null);
    await p.screenshot({ path: path.join(out, `lose_d${d}_retry.jpg`), type: 'jpeg', quality: 80 });
    R['lose_d' + d] = { start: r0, over: r1, afterTap: r2, errs: errs.slice() };
    if (d === 3) {   // 夜 → 夕方（「はじめから」と同じ用意）→ 夜 → 夕方：テクスチャが戻るか
      const seq = [];
      for (const n of [0, 2, 0]) { await p.evaluate(async (n) => { await window.__slice.prepare(n); }, n); const r = await run(p, 20, null); seq.push({ to: n, theme: r.theme, tex: r.tex, calls: r.calls, tris: r.tris, held: r.mem.enemiesHeld }); }
      await p.evaluate(() => { const L = window.__slice; L.R.combat.start(1); }); const r = await run(p, 240, null); seq.push({ restart: true, mode: r.mode, duel: r.duel, theme: r.theme, tex: r.tex });
      await p.screenshot({ path: path.join(out, 'back_to_dusk.jpg'), type: 'jpeg', quality: 80 });
      R.roundtrip = seq; R.roundtripErrs = errs.slice();
    }
    await p.close();
  }
  fs.writeFileSync(path.join(out, 'fail3.json'), JSON.stringify(R, null, 1)); console.log(JSON.stringify(R, null, 1)); await b.close();
})();
