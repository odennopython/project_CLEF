// 眩しさを毎コマ測る（docs/78 §12）。node tools/glare.js [query='autostart&bot=human&seed=7&q=high'] [秒=60] [名前=base] [描く間隔(コマ)=2]
//  描いたコマごとに最終の画面（8bit）を読み、白飛び（輝度 ≥ 0.92）・明るい（≥ 0.80）画素の割合と平均輝度を出す。画面の上 14%（言葉と体力の帯）は UI が DOM なので canvas には写らない＝そのまま測る。
//  出力：shots/glare_<名前>.json（毎コマの列と要約）、白飛びが大きいコマと一定間隔のコマの画像 shots/glare_<名前>_*.png
//  要約：普段のコマ（強い出来事から 0.35 秒より後）の白飛びの中央値・95%・最大、強い瞬間の最大、出来事の後に白飛びが普段の水準（中央値 +1.5pt）へ戻るまでの秒（最大）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
(async () => { const b = await launch(); const q = process.argv[2] || 'autostart&bot=human&seed=7&q=high', sec = +(process.argv[3] || 60), name = process.argv[4] || 'base', every = +(process.argv[5] || 2);
  const { p, errs } = await open(b, 390, 844, 1, q, process.env.MOTION ? { init: `try { localStorage.setItem('slice.motion', JSON.stringify({ flash: '${process.env.MOTION}', shake: 'on' })); } catch (e) {}` } : {});
  const SKIP = +(process.env.SKIP || 0); if (SKIP) await p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, false); }, Math.round(SKIP * 60));   // SKIP 秒は描かずに進める（途中の場面だけ測る）
  const rows = []; let t = SKIP, lastEv = 0, shotN = 0, lastShot = -99, lastPeak = -99; const STRONG = /^(parry|perfect|cut|issen|stomp|deflected|hit|mikiri|break|victory|block|fightEnd)/;
  while (t < sec) {
    const r = await p.evaluate(([every, lastEv]) => { const L = window.__slice, C = L.R.combat, out = []; for (let i = 0; i < every; i++) { L.tick(1 / 60, i === every - 1); const S = C.sim(); if (S) { if (S.events.length < lastEv) lastEv = 0; while (lastEv < S.events.length) { const e = S.events[lastEv++]; out.push(e.type + (e.type === 'tell' ? ':' + e.name : e.type === 'swing' ? ':' + e.kind : '')); } } }
      const gl = L.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let white = 0, bright = 0, sum = 0, wLow = 0, nLow = 0; const n = w * h, yCut = Math.floor(h * 0.55);   // 下 55%（路面と人物の帯）は別に数える
      for (let i = 0; i < n; i++) { const l = (0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2]) / 255; sum += l; if (l >= 0.92) white++; if (l >= 0.80) bright++; if (((i / w) | 0) < yCut) { nLow++; if (l >= 0.92) wLow++; } }
      const S = C.sim(), pc = L.post.comp, fxs = {}; L.fx.group.children.forEach((m, i) => { if (m.visible) fxs[i + ':' + m.renderOrder] = 1; });
      return { out, lastEv, white: white / n, bright: bright / n, mean: sum / n, wLow: wLow / nLow, mode: S && S.mode, ei: S ? S.ei : -1, phase: L.R.state.phase, wipe: L.WIPE.st, theme: L.THEME.name, kick: +pc.uKick.value.toFixed(3), uWhite: +pc.uWhite.value.toFixed(2), expo: +pc.expo.value.toFixed(3), fRay: +pc.fRay.value.toFixed(3), fFlare: +pc.fFlare.value.toFixed(3), fBloom: +pc.fBloom.value.toFixed(3), cap: L.post.capRead ? +L.post.capRead().toFixed(4) : null, cnt: L.fx.count ? L.fx.count() : null, sparks: L.fx.stat.sparks, wind: L.fx.wind ? L.fx.wind.stat.quads : 0, fx: Object.keys(fxs).join(' '), tier: L.R.state.tier, sun: +L.FE.sun.toFixed(2) }; }, [every, lastEv]);
    lastEv = r.lastEv; t += every / 60; const row = Object.assign({ t: +t.toFixed(3) }, r); delete row.lastEv; rows.push(row);
    const peak = r.white > 0.08 && t - lastPeak > 0.6, periodic = t - lastShot >= (+(process.env.EVERY || 6));
    if ((peak || periodic) && shotN < +(process.env.MAXSHOT || 40)) { const f = `glare_${name}_${String(shotN++).padStart(2, '0')}_t${t.toFixed(1)}_${peak ? 'peak' : 'norm'}_w${(r.white * 100).toFixed(0)}.png`; await p.screenshot({ path: path.join(SLICE2, 'shots', f) }); if (peak) lastPeak = t; else lastShot = t; }
    if (r.phase === 'clear') break;
  }
  // 要約
  const evT = []; for (const r of rows) if (r.out.some((e) => STRONG.test(e))) evT.push(r.t);
  const strongAt = (tt) => evT.some((e) => tt >= e - 0.02 && tt - e <= 0.35), live = rows.filter((r) => r.wipe === 'off' && (r.phase === 'play' || r.phase === 'fight' || r.mode));
  const norm = live.filter((r) => !strongAt(r.t)), strong = live.filter((r) => strongAt(r.t)), qt = (a, k, f) => { const s = a.map((r) => r[k]).sort((x, y) => x - y); return s.length ? +(s[Math.min(s.length - 1, Math.floor(s.length * f))] * 100).toFixed(2) : null; };
  const byTheme = {}; for (const th of [...new Set(live.map((r) => r.theme))]) { const nn = norm.filter((r) => r.theme === th), ss = strong.filter((r) => r.theme === th); byTheme[th] = { 普段コマ: nn.length, 白飛び中央: qt(nn, 'white', 0.5), 白飛び95: qt(nn, 'white', 0.95), 白飛び最大: qt(nn, 'white', 1), 下55の白飛び95: qt(nn, 'wLow', 0.95), 明るい中央: qt(nn, 'bright', 0.5), 明るい95: qt(nn, 'bright', 0.95), 平均輝度中央: qt(nn, 'mean', 0.5), 強コマ: ss.length, 強の白飛び最大: qt(ss, 'white', 1), 強の白飛び中央: qt(ss, 'white', 0.5), '普段で白飛び>3%の割合': nn.length ? +(nn.filter((r) => r.white > 0.03).length / nn.length * 100).toFixed(1) : null }; }
  // 戻り：出来事の後、白飛びが「その区画の普段の中央値 +1.5pt」以下に戻るまでの秒
  let backMax = 0, backAt = null; const backs = []; for (const e of evT) { const i0 = rows.findIndex((r) => r.t >= e); if (i0 < 0) continue; const th = rows[i0].theme, base = (byTheme[th] ? byTheme[th].白飛び中央 : 0) / 100 + 0.015; let back = 0, j = i0; for (; j < rows.length && rows[j].t - e < 3; j++) { if (rows[j].white > base) back = rows[j].t - e + every / 60; else if (rows[j].t - e > 0.1) break; } backs.push(+back.toFixed(2)); if (back > backMax) { backMax = back; backAt = { t: e, ev: rows[i0].out.join(',') }; } }
  backs.sort((a, b) => a - b);
  const capS = live.map((r) => r.cap).filter((v) => v != null).sort((a, b) => a - b), peak = await p.evaluate(() => { const L = window.__slice; return L.fx.peak ? { peak: L.fx.peak, cap: L.fx.CAP, cleared: L.fx.cleared } : null; });
  const sum = { q, 安全弁の量: capS.length ? { 中央: capS[capS.length >> 1], p95: capS[Math.floor(capS.length * 0.95)], 最大: capS[capS.length - 1] } : null, 効果の数: peak, sec: +t.toFixed(1), frames: rows.length, byTheme, 出来事: evT.length, 戻り中央: backs[backs.length >> 1], 戻り95: backs[Math.floor(backs.length * 0.95)], 戻り最大: +backMax.toFixed(2), 戻り最大の所: backAt, err: await p.evaluate(() => document.getElementById('err').textContent), errs };
  fs.writeFileSync(path.join(SLICE2, 'shots', `glare_${name}.json`), JSON.stringify({ sum, rows }));
  console.log(JSON.stringify(sum, null, 1)); await b.close(); })();
