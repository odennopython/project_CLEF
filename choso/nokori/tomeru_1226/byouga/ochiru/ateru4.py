import sys
d=sys.argv[1]
def r(f,L):
    p=d+'/'+f; s=open(p,encoding='utf8').read()
    for a,b in L:
        assert s.count(a)==1,(f,s.count(a),a[:70]); s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
r('geo-worker.js',[
 ("const SOLID = new Map(); // 当たりを作る岩の形（粗さ1段目）","const SOLID = new Map(); // 当たりを作る岩の形（粗さ1段目）。ほどくのは閉じる裏方、溜めるのは閉じない裏方1本（engine.js の mkW が so を渡す）"),
 ("if (keep && pre && m.r) SOLID.set(keep, { P: P.slice(), I: idx(m.r) });","let so; if (keep && pre && m.r) so = { k: keep, P: P.slice(), I: idx(m.r) };"),
 ("SOLID.set(keep, { P: P.slice(), I: (S0 ?? I).slice() }); }","so = { k: keep, P: P.slice(), I: (S0 ?? I).slice() }; }"),
 ("postMessage({ id, P, N, U, M, I, g, out: L }, [P.buffer, N.buffer, U?.buffer, M.buffer, I.buffer, ...L.map(x => x.buffer)].filter(Boolean));","postMessage({ id, P, N, U, M, I, g, out: L, so }, [...new Set([P.buffer, N.buffer, U?.buffer, M.buffer, I.buffer, so?.P.buffer, so?.I.buffer, ...L.map(x => x.buffer)])].filter(Boolean));"),
 ("onmessage = ({ data: d }) => { if (d.url","onmessage = ({ data: d }) => { if (d.so) { SOLID.set(d.so.k, d.so); return; } if (d.url"),
])
r('engine.js',[
 ("let GX = null; const big = () => { GX ??= [0, 1].map(mkW); return GX[gid & 1]; };",
  "// 大きい部品の2本は、手が空いて5秒で閉じる。閉じないと、済んだ仕事のごみを 130MB ほど抱えたまま生き続ける（2026-12-26 に測った。iPhone で頁ごと落ちる元）。溜めておく物（小物の形・岩の当たり）は、閉じない1本だけが持つ\nlet GX = null, gn = 0, gz = 0; const big = () => { GX ??= [0, 1].map(mkW); gn++; clearTimeout(gz); return GX[gid & 1]; }, bigEnd = () => { if (--gn) return; clearTimeout(gz); gz = setTimeout(() => { if (gn || !GX) return; GX.forEach(w => w.terminate()); GX = null; }, 5000); };"),
 ("onmessage: ({ data: d }) => { gq.get(d.id)(d); gq.delete(d.id); }","onmessage: ({ data: d }) => { if (d.so) { worker().postMessage({ so: d.so }, [d.so.P.buffer, d.so.I.buffer]); d.so = null; } gq.get(d.id)(d); gq.delete(d.id); }"),
 ("const id = ++gid; gq.set(id, ok); (m.hl || m.url && !m.small || m.parts || m.err ? big() : worker())","const id = ++gid, B = m.hl || m.url && !m.small || m.err; gq.set(id, B ? d => { bigEnd(); ok(d); } : ok); (B ? big() : worker())"),
 # 影の色の板
 ("d.minFilter = d.magFilter = THREE.LinearFilter; return t; }",
  "d.minFilter = d.magFilter = THREE.LinearFilter; noColor(t); return t; }\n// 影の絵は奥行きしか使わない。three が必ず付ける色の板（2048² で1枚 4MB、3枚）を外し、実体を捨てる。書く手間も減る\nfunction noColor(t) { const r = RR; if (!r?.initRenderTarget) return; r.initRenderTarget(t); const gl = r.getContext(), q = r.properties.get(t.texture), f = r.properties.get(t).__webglFramebuffer; if (!q?.__webglTexture || !f || Array.isArray(f)) return; r.state.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, q.__webglTexture, 0); else { gl.deleteTexture(q.__webglTexture); q.__webglTexture = gl.createTexture(); } r.state.bindFramebuffer(gl.FRAMEBUFFER, null); r.state.unbindTexture?.(); }"),
 ("new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); RR = r;",
  "new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false /* 画面そのものには最後の1枚を貼るだけ。奥行きの板（12MB）は要らない */ }); RR = r;"),
 # 文脈を失った時
 ("canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => location.reload());",
  "canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); try { if (!document.hidden) { localStorage.setItem('choso.was', '画の置き場が消えた（' + (localStorage.getItem('choso.boot') ?? '') + '）'); localStorage.setItem('choso.fell2', +(localStorage.getItem('choso.fell2') ?? 0) + 1); } } catch { } const go = () => location.reload(); document.hidden ? document.addEventListener('visibilitychange', () => document.hidden || setTimeout(go, 1500)) : setTimeout(go, 4000); /* 戻らない端末もある */ }); canvas.addEventListener('webglcontextrestored', () => location.reload());"),
 # 描く先の作り直し
 ("if (this.scale > lo + .01) { a.cap = lo; a.capT = performance.now() + 120000; this.setScale(lo, true); } else down();","if (this.scale > lo + .01 && !((a.tr ?? -1) >= 0)) { a.cap = lo; a.capT = performance.now() + 600000; this.setScale(lo, true); } /* .90 を試すのは一度だけ：描く先を丸ごと作り直す（約150MB）ので、くり返すと、置き場の足りない端末で頁ごと落ちる */ else down();"),
 ("this.setScale(Math.min(top, this.scale + .05), true);","this.setScale(top, true);"),
])
r('game.js',[
 ("setTimeout(() => { ls(NOW, null); ls('choso.was', null); ls('choso.fell2', null); ls('choso.fell', null); }, 12000); /* 題名まで来て12秒もったら、落ちた数は忘れる */",
  "{ /* 遊んでいる間に頁が消えた事も残す（前は題名から12秒で印を消していて、遊んでいる最中に落ちても、何度でも同じ重さで始まっていた）。裏へ回った間に端末が片付けたのは、数えない。10分もてば、落ちた数は忘れる */ const T0 = performance.now(), mark = () => document.hidden ? ls(NOW, null) : ls(NOW, `${mode === 'title' ? '題名' : '遊び'} ${Math.round((performance.now() - T0) / 1000)}秒${P?.pos ? `　${P.pos.x | 0},${P.pos.z | 0}` : ''}`); mark(); setInterval(mark, 5000); document.addEventListener('visibilitychange', mark); setTimeout(() => { ls('choso.fell2', LITE ? 1 : null); ls('choso.fell', null); }, 600000); }"),
 ("text: `出す ${R.oW}","text: `${ls0('choso.was') ? '前は「' + ls0('choso.was') + '」で消えた　' : ''}出す ${R.oW}"),
 ("  const ima = () => [","  const ls0 = k => { try { return localStorage.getItem(k); } catch { return null; } }; const ima = () => ["),
])
