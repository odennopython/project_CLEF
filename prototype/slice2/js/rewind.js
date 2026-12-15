// rewind.js：負けた一太刀の巻き戻しの絵（RV、docs/175。AU A3：柱 4「負けは学びに」）。本編（ステージ）で、倒れる直前の約 1.6 秒の小さな絵を持つ。
//   作りは飆（js/end.js）の巻き戻しと同じ（統括・PF 2026-12-13、docs/127 §8.27）：描いた直後（main.js の R.afterDraw）に、画の真ん中の半分を GPU の小さな描き先へ blitFramebuffer で縮めて写す（読み戻しなし）。
//   写すのは「次の一太刀で倒れうる時」（受けた量＋この挑戦で見た一番重い一太刀の 1.3 倍が 100 に届く時）だけ、遊びの 0.1 秒ごと。読むのは負けの画を出す時に 1 度だけ（R.rewind.frames()）。
//   本編は 16 枚×360×390（約 9MB。飆は 25 枚×300×325＝約 9.8MB）。負けの画の上の半分に大きく出すので、飆より 1 枚を大きく、枚数を少なく。
//   遊びのカメラのコマだけを写す（とどめ・落車の寄せ cam.cine と、景色の繋ぎ gliding の間は写さない）。見せる時は、カメラが跳んだ所（向き 25° 以上・0.25 秒以上の空き）で分け、斬られた時刻を含む続きだけを使う（docs/175）。予兆の始まり（'enemy:tell'）と斬られた時刻（'playerHit'）も持つ。WebGL2 が無い・?rew=0 の時は何もしない（負けの画は相手の姿も無しで出る）。
//   飆の間（R.end.on）は end.js の巻き戻しに任せる（重ねて写さない）。end.js の写しの道具は ED の持ち分のまま（後でこちらへ寄せられる口）
(() => {
  'use strict';
  const R = window.RIDE = window.RIDE || {}, Q = R.query = R.query || new URLSearchParams(location.search);
  // オーナー 2026-12-15「やられた時のリプレイするのやめて」（docs/01）：既定は切。?rew=1 で前の巻き戻し（比べる用）。切の時は写し（blitFramebuffer）を一切しない
  const ON = Q.get('rew') === '1' && Q.get('lose2') !== '0';
  const REW = { n: 16, w: 360, h: 390, buf: [], marks: [], maxHit: 0, lastP: 0, fallT: null, shots: 0, ei: -1, look: null };
  const RW = R.rewind = { on: false, frames: () => [], marks: () => [], stat: () => ({ on: false }) };
  const mkGPU = (N, GW, GH, src) => { let gl = null, ok = null; const slots = [];   // 写しの道具（share.js も使う＝R.rewind.gpu）。src(W, H)＝読む所 [x0, y0, x1, y1]（GL の下からの座標）
    const on = () => { if (ok !== null) return ok; ok = false; try { const L = window.__slice, r = L && L.renderer; gl = r && r.getContext && r.getContext(); if (!gl || typeof gl.blitFramebuffer !== 'function') return ok;
        const prb = gl.getParameter(gl.RENDERBUFFER_BINDING), pdf = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING);
        for (let i = 0; i < N; i++) { const rb = gl.createRenderbuffer(), fb = gl.createFramebuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, GW, GH); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb); gl.framebufferRenderbuffer(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb); slots.push({ rb, fb }); }
        const st = gl.checkFramebufferStatus(gl.DRAW_FRAMEBUFFER); gl.bindRenderbuffer(gl.RENDERBUFFER, prb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, pdf); ok = st === gl.FRAMEBUFFER_COMPLETE; } catch (e) { ok = false; } return ok; };
    const copy = (i, rr) => { const S = slots[i]; if (!S) return false; try { const pr = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), pd = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING), sc = gl.isEnabled(gl.SCISSOR_TEST), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
        if (sc) gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, S.fb);
        const r = (rr || src)(W, H); gl.blitFramebuffer(r[0], r[1], r[2], r[3], 0, 0, GW, GH, gl.COLOR_BUFFER_BIT, gl.LINEAR);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, pr); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, pd); if (sc) gl.enable(gl.SCISSOR_TEST); return true; } catch (e) { return false; } };
    const read = (i) => { const S = slots[i]; if (!S) return null; const c = document.createElement('canvas'); c.width = GW; c.height = GH; try { const pr = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), px = new Uint8Array(GW * GH * 4);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, S.fb); gl.readPixels(0, 0, GW, GH, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, pr);
        const im = new ImageData(GW, GH), row = GW * 4; for (let y = 0; y < GH; y++) im.data.set(px.subarray((GH - 1 - y) * row, (GH - y) * row), y * row);   // GL は下から上
        for (let k = 3; k < im.data.length; k += 4) im.data[k] = 255; c.getContext('2d').putImageData(im, 0, 0); } catch (e) { /* 読めなければ黒い絵 */ } return c; };
    return { on, copy, read }; };
  RW.gpu = mkGPU; RW.size = [REW.w, REW.h];   // 写しの道具は巻き戻しが切でも貸す（share.js の ?share=1 が使う。作るだけでは GPU の描き先は持たない）
  if (!ON) return;
  const sim = () => (R.combat && R.combat.sim ? R.combat.sim() : null), simT = () => { const S = sim(); return S ? S.rt : 0; };
  const danger = () => { const S = sim(), P = S && S.p; if (!P) return false; const d = P.P - REW.lastP; if (d > REW.maxHit && d < 100) REW.maxHit = d; REW.lastP = P.P; return P.P + 1.3 * Math.max(45, REW.maxHit) >= 100; };
  const scr = (o) => { const L = window.__slice; if (!o || !o.chest || !L || !L.camera) return null; const v = new L.camera.position.constructor(); o.chest(v); v.project(L.camera); return [(v.x + 1) / 2, (1 - v.y) / 2]; };   // 画面の 0〜1
  const scrH = (o) => { const L = window.__slice; if (!o || !o.chest || !L || !L.camera) return 0; const v = new L.camera.position.constructor(); o.chest(v); const w = v.clone(); w.y -= 1.24; v.project(L.camera); w.project(L.camera); return Math.abs(v.y - w.y) / 2 * 1.32; };   // 背丈（画面の高さの 0〜1）：胸から足までの 1.32 倍
  const GPU = mkGPU(REW.n, REW.w, REW.h, (W, H) => [0, Math.round(H * 0.25), W, Math.round(H * 0.75)]);   // 画の真ん中の半分
  const stage = () => !!(R.stages && R.stages.current && !R.stages.dojo && !(R.end && R.end.on));
  const cap = () => { const ph = R.state && R.state.phase; if (ph !== 'duel' && ph !== 'intro') return; const S = sim(); if (!S || !stage()) return; if (REW.fallT != null) return;
    if (S.ei !== REW.ei) { REW.ei = S.ei; REW.buf.length = 0; REW.marks.length = 0; }   // 戦いが替わったら持ち直す（前の相手の絵を出さない）
    if (S.mode === 'defeat') { REW.fallT = S.rt; return; } if (S.rv) return;   // 倒れた（負け）。命 ＋1 の待ち・起き上がりの間は写さない（体力が 100 のまま）
    const t = S.rt, last = REW.buf.length ? REW.buf[REW.buf.length - 1].t : -9; if (t - last < 0.095 || !danger()) return; const L = window.__slice, cm = L && L.cam; if (cm && (cm.cine || (R.seamOn && cm.gliding && cm.gliding()))) return; if (!GPU.on()) return;   // 寄せ・繋ぎの画は写さない（遊びのカメラだけ）
    const old = REW.buf.length >= REW.n ? REW.buf.shift() : null, q = L && L.camera ? L.camera.quaternion : null, f = { t, e: scr(L && L.enemy), h: scr(L && L.hero), eh: scrH(L && L.enemy), hh: scrH(L && L.hero), q: q ? [q.x, q.y, q.z, q.w] : null, slot: old ? old.slot : REW.buf.length };
    if (!GPU.copy(f.slot)) return; REW.buf.push(f); REW.shots++; };
  { const prev = R.afterDraw; R.afterDraw = (cv) => { if (prev) try { prev(cv); } catch (e) { /* */ } try { cap(cv); } catch (e) { /* 写せなくても遊べる */ } }; }
  if (R.bus) {
    R.bus.on('enemy:tell', () => { REW.marks.push({ t: simT(), k: 'tell' }); if (REW.marks.length > 40) REW.marks.shift(); });
    R.bus.on('playerHit', () => { REW.marks.push({ t: simT(), k: 'hit' }); if (REW.marks.length > 40) REW.marks.shift(); });
    R.bus.on('k', (ev) => { if (!ev) return; if (ev.type === 'fightStart' || ev.type === 'revive') { REW.fallT = null; if (ev.type === 'fightStart') { REW.buf.length = 0; REW.marks.length = 0; REW.ei = -1; } REW.lastP = 0; } });   // 命 ＋1 で起きた時も、持った絵は捨てずに続ける（倒れた時刻だけ外す）
    R.bus.on('title', () => { REW.buf.length = 0; REW.marks.length = 0; REW.fallT = null; REW.maxHit = 0; });
  }
  // 負けの画が読む：倒れる直前 1.6 秒の絵（2D の絵にして返す。1 枚 1 度）・予兆と斬られの時刻
  const realize = (f) => { if (!f.c && f.slot != null) f.c = GPU.read(f.slot); return f; };
  RW.on = true;
  const jump = (a, b) => { if (b.t - a.t > 0.25) return true; if (!a.q || !b.q) return false; const d = Math.abs(a.q[0] * b.q[0] + a.q[1] * b.q[1] + a.q[2] * b.q[2] + a.q[3] * b.q[3]); return 2 * Math.acos(Math.min(1, d)) > 25 * Math.PI / 180; };   // カメラが跳んだ（向きが 25° 以上・コマの空き）
  RW.frames = () => { const fr = REW.buf.filter((f) => REW.fallT == null || (f.t >= REW.fallT - 1.7 && f.t <= REW.fallT + 0.05)); if (!fr.length) return [];
    const seg = [[fr[0]]]; for (let i = 1; i < fr.length; i++) { if (jump(fr[i - 1], fr[i])) seg.push([]); seg[seg.length - 1].push(fr[i]); }
    const hit = REW.marks.filter((m) => m.k === 'hit').pop(), has = (s) => hit && s[0].t - 0.1 <= hit.t && hit.t <= s[s.length - 1].t + 0.1;
    const pick = seg.filter(has).pop() || seg.reduce((a, s) => (s.length > a.length ? s : a), seg[0]); REW.cut = seg.length - 1; return pick.map(realize); };   // 斬られた時刻を含む続き（無ければ一番長い続き）
  RW.marks = () => REW.marks.slice();
  RW.stat = () => ({ on: GPU.on(), shots: REW.shots, n: REW.buf.length, cut: REW.cut | 0, fallT: REW.fallT, t: REW.buf.map((f) => +f.t.toFixed(2)), maxHit: +REW.maxHit.toFixed(1) });
})();
