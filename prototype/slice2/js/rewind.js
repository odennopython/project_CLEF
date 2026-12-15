// rewind.js：GPU の写しの道具だけ（RV、docs/183）。
//   負けた一太刀の巻き戻し（docs/175）は 2026-12-15 に丸ごと消した（オーナー「やられた時のリプレイするのやめて」「負けた時のリプレイが消えないバグがあるわ、この要素もう消していいよ」、docs/01）。
//   写し（描いた後の blitFramebuffer）・16 枚の描き先・負けの画面の絵は無い。残すのは、とどめを残す口（js/share.js、?share=1）が使う道具 R.rewind.gpu だけ：
//   mkGPU(枚数, 幅, 高さ, 読む所) → { on(), copy(i, rr), read(i) }。描き先は on() を呼んだ時に初めて作る（作るだけでは GPU を持たない）
(() => {
  'use strict';
  const R = window.RIDE = window.RIDE || {};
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
  R.rewind = { gpu: mkGPU };
})();
