// 隠れ率の内訳に名の無い物を探す（docs/137 ST7 §29）。node tools/occ_who.js [足す引数='stage=7'] [最大コマ=6000] [調べるコマの数=8]
//  qa_occ.js と同じく、大きい瞬間（とどめ・斬り・崩し・弾き・被弾）の後の毎コマを描き、隠れ率（L.occ の ratioD）が 0.1 を越えたコマで、
//  fx.group と舞い物（amb.group）の子を 1 つずつ隠して測り直し、下がった量（その子の分）を名前・型・頂点数で出す
const { open, launch } = require('./harness');
(async () => { const b = await launch(), q0 = process.argv[2] || 'stage=7', MAX = +(process.argv[3] || 6000), NS = +(process.argv[4] || 8);
  const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=7&fresh&q=high&noteach&${q0}`);
  await p.evaluate((w) => { window.__want = w; const L = window.__slice; L._ev = []; L.R.bus.on('k', (e) => { if (e && e.type) L._ev.push(e.type); }); }, process.env.WANT || 'cut');
  const BIG = { issen: 100, cut: 30, kuzushi: 40, parry: 24, perfect: 40, hit: 24, iaigiri: 30, deflected: 24 };
  let f = 0, left = 0, last = '', since = 0; const found = [];
  while (f < MAX && found.length < NS) {
    while (await p.evaluate(() => Object.keys(window.__slice.building || {}).length > 0)) await new Promise((ok) => setTimeout(ok, 250));
    const r = await p.evaluate(([n, left0, BIG]) => { const L = window.__slice, W = L._w = L._w || { last: '', since: 0 }; let left = left0, hit = null, k = 0; const evs = [];
      for (; k < n; k++) { const draw = left > 0; L.tick(1 / 60, draw); const ev = L._ev.splice(0); W.since++; for (const e of ev) { evs.push([k, e]); if (BIG[e]) { left = Math.max(left, BIG[e]); W.last = e; W.since = 0; } } if (left > 0) left--;
        if (draw) { let o = null; try { o = L.occ(); } catch (e) { /* */ } if (o && o.charPx > 300 && o.ratioD > 0.1 && W.last === (window.__want || 'cut') && W.since >= 1 && W.since <= 6) { hit = Object.assign(o, { ev: W.last + '+' + W.since }); k++; break; } } }
      return { k, left, hit, evs, phase: L.R.state.phase }; }, [60, left, BIG]);
    for (const [k, e] of r.evs) { if (BIG[e]) { last = e; since = 0; } } f += r.k; since += r.k; left = r.left;
    if (r.hit) { const parts = await p.evaluate(() => { const L = window.__slice, base = L.occ().ratioD, out = [];
        const groups = [['fx', L.fx.group], ['amb', L.amb && L.amb.group]];
        for (const [gn, g] of groups) { if (!g) continue; for (const c of g.children) { if (!c.visible) continue; c.visible = false; const v = L.occ().ratioD; c.visible = true; const d = +(base - v).toFixed(4);
          if (d > 0.002) { let nv = 0; c.traverse((o) => { if (o.geometry && o.geometry.attributes && o.geometry.attributes.position) nv += o.geometry.attributes.position.count; }); const nm = Object.entries(L.fx.parts ? L.fx.parts() : {}).find(([, x]) => x === c);
            const mt = c.material || {}; out.push({ g: gn, name: c.name || (nm ? nm[0] : ''), type: c.type, mat: mt.type ? (mt.type + (mt.blending === 2 ? '+add' : '')) : '', nv, d, uni: mt.uniforms ? Object.keys(mt.uniforms).slice(0, 12) : null, fs: mt.fragmentShader ? mt.fragmentShader.replace(/\s+/g, ' ').slice(0, 260) : null, pos: c.position.toArray().map((v) => +v.toFixed(2)), scl: c.scale.toArray().map((v) => +v.toFixed(2)), ro: c.renderOrder, ud: Object.keys(c.userData || {}) }); } } }
        return { base, out: out.sort((a, b) => b.d - a.d) }; });
      found.push({ f, ev: r.hit.ev, base: parts.base, by: r.hit.by, who: parts.out }); }
    if (r.phase === 'clear' || r.phase === 'over') break; }
  console.log(JSON.stringify({ q: q0, frames: f, found, errs: errs.slice(0, 5) }, null, 1)); await b.close(); })();
