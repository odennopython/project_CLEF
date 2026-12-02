// 予算の内訳（headless）：GPU のメモリ（WebGL の呼び出しを横取りして、生きているテクスチャ・描画先の確保量を数える）・三角形（描いた物ごと）・描画回数。
// node tools/budget.js [q] [frames（, 区切り）] [WxH]   例：node tools/budget.js "q=high&bot=human&seed=7" 700,2389 1688x780
// メモリは「確保した量」（texStorage・texImage・compressedTexImage・renderbufferStorage の大きさ×画素の大きさ×標本数）。ドライバの余白は含まない。
const { open, launch } = require('./harness');
const q = process.argv[2] || 'bot=human&seed=7', F = (process.argv[3] || '700,2389').split(',').map(Number), size = (process.argv[4] || '960x540').split('x').map(Number);
const HOOK = () => {
  const P = WebGL2RenderingContext.prototype, T = new Map(), RB = new Map(); let cur = {}, unit = 0, curRB = null; window.__gpu = { T, RB };
  const BPP = { 0x8058: 4, 0x8C43: 4, 0x881A: 8, 0x8814: 16, 0x8229: 1, 0x822B: 2, 0x822D: 2, 0x822F: 4, 0x822E: 4, 0x8230: 8, 0x81A5: 2, 0x81A6: 4, 0x88F0: 4, 0x8CAC: 4, 0x8CAD: 8, 0x8C3A: 4, 0x8051: 4, 0x1908: 4, 0x1907: 4, 0x1903: 1, 0x1909: 1, 0x190A: 2, 0x1902: 4, 0x8D48: 1, 0x8D62: 2, 0x93B0: 1, 0x93D0: 1, 0x8E8C: 1, 0x8E8D: 1, 0x9278: 1, 0x9279: 1, 0x83F3: 1, 0x8C4F: 1, 0x9274: 0.5, 0x9275: 0.5, 0x83F1: 0.5 };
  const CMP = new Set([0x93B0, 0x93D0, 0x8E8C, 0x8E8D, 0x9278, 0x9279, 0x83F3, 0x8C4F, 0x9274, 0x9275, 0x83F1]);
  const TYPEK = { 0x1401: 1, 0x140B: 2, 0x1406: 4, 0x8D61: 2, 0x1403: 2, 0x1405: 4 };
  const bpp = (ifmt, type) => { if (ifmt === 0x1908 || ifmt === 0x1907) return 4 * (TYPEK[type] || 1); return BPP[ifmt] || 4; };
  const _bind = P.bindTexture; P.bindTexture = function (t, tex) { cur[unit + ':' + t] = tex; return _bind.apply(this, arguments); };
  const _act = P.activeTexture; P.activeTexture = function (u) { unit = u; return _act.apply(this, arguments); };
  const rec = (target, level, w, h, bytes, fmt) => { const tex = cur[unit + ':' + (target >= 0x8515 && target <= 0x851A ? 0x8513 : target)]; if (!tex) return; let e = T.get(tex); if (!e) { e = { lv: {}, w: 0, h: 0, fmt: 0 }; T.set(tex, e); } e.lv[level] = bytes; if (level === 0) { e.w = w; e.h = h; e.fmt = fmt; } };
  const _st = P.texStorage2D; P.texStorage2D = function (t, levels, ifmt, w, h) { let ww = w, hh = h; for (let l = 0; l < levels; l++) { rec(t, l, ww, hh, (CMP.has(ifmt) ? Math.ceil(ww / 4) * Math.ceil(hh / 4) * 16 : ww * hh) * bpp(ifmt), ifmt); ww = Math.max(1, ww >> 1); hh = Math.max(1, hh >> 1); } return _st.apply(this, arguments); };
  const _ti = P.texImage2D; P.texImage2D = function (t, level, ifmt) { let w, h, type; if (arguments.length >= 8 && typeof arguments[3] === 'number') { w = arguments[3]; h = arguments[4]; type = arguments[7]; } else { const s = arguments[arguments.length - 1]; w = s.width || s.videoWidth || 0; h = s.height || s.videoHeight || 0; type = arguments[4]; } rec(t, level, w, h, w * h * bpp(ifmt, type), ifmt); return _ti.apply(this, arguments); };
  const _ct = P.compressedTexImage2D; P.compressedTexImage2D = function (t, level, ifmt, w, h, b, data) { rec(t, level, w, h, data ? data.byteLength : 0, ifmt); return _ct.apply(this, arguments); };
  const _cs = P.compressedTexSubImage2D; P.compressedTexSubImage2D = function () { return _cs.apply(this, arguments); };
  const _gm = P.generateMipmap; P.generateMipmap = function (t) { const tex = cur[unit + ':' + t], e = tex && T.get(tex); if (e && e.lv[0] && Object.keys(e.lv).length === 1) { let w = e.w, h = e.h, l = 1; const b0 = e.lv[0] / (e.w * e.h); while (w > 1 || h > 1) { w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); e.lv[l++] = w * h * b0; } } return _gm.apply(this, arguments); };
  const _dt = P.deleteTexture; P.deleteTexture = function (tex) { T.delete(tex); return _dt.apply(this, arguments); };
  const _brb = P.bindRenderbuffer; P.bindRenderbuffer = function (t, rb) { curRB = rb; return _brb.apply(this, arguments); };
  const _rs = P.renderbufferStorage; P.renderbufferStorage = function (t, ifmt, w, h) { if (curRB) RB.set(curRB, { w, h, s: 1, fmt: ifmt, bytes: w * h * bpp(ifmt) }); return _rs.apply(this, arguments); };
  const _rsm = P.renderbufferStorageMultisample; P.renderbufferStorageMultisample = function (t, s, ifmt, w, h) { if (curRB) RB.set(curRB, { w, h, s, fmt: ifmt, bytes: w * h * bpp(ifmt) * Math.max(1, s) }); return _rsm.apply(this, arguments); };
  const _drb = P.deleteRenderbuffer; P.deleteRenderbuffer = function (rb) { RB.delete(rb); return _drb.apply(this, arguments); };
};
(async () => {
  const b = await launch();
  // harness の open は新しいページを作るので、作ったページに横取りを入れる
  const orig = b.newPage.bind(b); b.newPage = async (o) => { const p = await orig(o); await p.addInitScript(HOOK); return p; };
  const { p, errs, loadMs } = await open(b, size[0], size[1], 1, 'autostart&' + q);
  const out = { q, size: size.join('x'), loadMs, frames: [], errs };
  for (const f of F) {
    const r = await p.evaluate((f) => {
      const L = window.__slice, THREE = L.THREE, R = L.renderer;
      while ((L.f || 0) < f - 1) { L.f = (L.f || 0) + 1; L.tick(1 / 60, false); }
      // 名前：three の Texture → WebGLTexture を引く
      const names = new Map(), props = R.properties;
      const nameTex = (t, n) => { if (!t || !t.isTexture) return; const p = props.get(t); if (p && p.__webglTexture && !names.has(p.__webglTexture)) names.set(p.__webglTexture, n); };
      L.scene.traverse((o) => { if (!o.material) return; for (const m of [].concat(o.material)) { if (m.uniforms) for (const k in m.uniforms) nameTex(m.uniforms[k].value, (m.name || m.type) + '.' + k); if (m.map) nameTex(m.map, (m.name || m.type) + '.map'); } });
      for (const k in L.U) nameTex(L.U[k].value, 'U.' + k);
      for (const k in L.post.comp) nameTex(L.post.comp[k].value, 'post.' + k);
      // 三角形：描いた物ごと（onBeforeRender は視錐台で残った物だけ呼ばれる）
      const tri = {}; const lab = (o) => { let p = o, path = []; while (p && p !== L.scene) { if (p === L.hero.root) return 'hero'; if (p === L.enemy.root) return 'enemy'; if (L.hero.cloth && p === L.hero.cloth.group) return 'hero'; if (L.fx && p === L.fx.group) return 'fx'; if (L.inst.includes(p)) return 'city' + L.inst.indexOf(p) + ':' + (Object.keys(L.world.meshes).find((k) => L.world.meshes[k].geometry === o.geometry) || o.name); p = p.parent; } return o.userData.board ? 'boards' : (Object.keys(L.world.meshes).find((k) => L.world.meshes[k] === o) || (o.renderOrder === 10 ? 'dome' : 'other:' + (o.name || o.type))); };
      const hooks = []; L.scene.traverse((o) => { if (!o.isMesh && !o.isLine && !o.isPoints) return; const prev = o.onBeforeRender; hooks.push([o, prev]); const nm = lab(o); o.onBeforeRender = function (r, s, c, g, m, grp) { const ix = g.index ? g.index.count : g.attributes.position.count; const cnt = grp ? grp.count : Math.min(ix, g.drawRange.count); const k = nm + (o.userData.isLine || (m.side === THREE.BackSide && m.uniforms && m.uniforms.uOutline) ? '(line)' : ''); tri[k] = (tri[k] || 0) + (o.isMesh ? cnt / 3 : 0); tri.__calls = (tri.__calls || 0) + 1; }; });
      L.f++; L.tick(1 / 60, true); const info = L.info;
      for (const [o, prev] of hooks) o.onBeforeRender = prev;
      // メモリ
      const G = window.__gpu, rows = []; let texB = 0, rtB = 0;
      const rtTex = new Set(); // 描画先のテクスチャ：three の WebGLRenderTarget
      const FMT = { 0x8058: 'RGBA8', 0x8C43: 'SRGB8_A8', 0x881A: 'RGBA16F', 0x8229: 'R8', 0x81A5: 'D16', 0x81A6: 'D24', 0x88F0: 'D24S8', 0x93B0: 'ASTC4x4', 0x93D0: 'SRGB_ASTC4x4', 0x9278: 'ETC2_RGBA', 0x9279: 'SRGB_ETC2_RGBA', 0x8E8C: 'BC7', 0x8E8D: 'SRGB_BC7', 0x83F3: 'DXT5', 0x8C4F: 'SRGB_DXT5', 0x1908: 'RGBA', 0x1907: 'RGB', 0x1903: 'RED' };
      for (const [tex, e] of G.T) { const by = Object.values(e.lv).reduce((a, x) => a + x, 0); const n = names.get(tex) || ''; rows.push({ n, w: e.w, h: e.h, lv: Object.keys(e.lv).length, fmt: FMT[e.fmt] || ('0x' + e.fmt.toString(16)), MB: +(by / 1048576).toFixed(2) }); }
      const rbs = []; for (const [, e] of G.RB) rbs.push({ w: e.w, h: e.h, s: e.s, fmt: FMT[e.fmt] || ('0x' + e.fmt.toString(16)), MB: +(e.bytes / 1048576).toFixed(2) });
      rows.sort((a, b) => b.MB - a.MB);
      // 描画先（画面の大きさに比例する物）と、絵（素材）を分ける：名前に post. が付く・大きさが画面と同じ/1/2^k・半精度 → 描画先
      const W = L.size[0], H = L.size[1];
      const isRT = (r) => r.fmt === 'RGBA16F' || (r.fmt === 'RGBA8' && r.lv === 1 && ((r.w === W && r.h === H) || r.w === 1));
      for (const r of rows) { r.rt = isRT(r); if (r.rt) rtB += r.MB; else texB += r.MB; }
      const rbB = rbs.reduce((a, r) => a + r.MB, 0);
      return { f, calls: info.calls, tris: info.tris, tri, texMB: +texB.toFixed(1), rtTexMB: +rtB.toFixed(1), rbMB: +rbB.toFixed(1), rows: rows.filter((r) => r.MB >= 0.25), rbs, mem: L.mem(), q: L.Q ? L.Q.name : null };
    }, f);
    out.frames.push(r);
  }
  console.log(JSON.stringify(out, null, 1)); await b.close();
})();
