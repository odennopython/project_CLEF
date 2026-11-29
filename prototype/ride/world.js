// world.js：直線の住宅街（建物・電柱・電線・落ち影・雲）。担当A。道は -z へ延び、世界が +z へ流れる（主人公は原点に固定）。
(() => {
  const R = window.RIDE, T = THREE, G = R.gfx, W = R.world;
  const CH = 36, NCH = 5;
  const WALLS = ['#f6e7cf', '#f2d3b2', '#d9e6f2', '#fbf6ec', '#efc9a8', '#e3ecf6'], ROAD = '#7a82a6', SIDE = '#c7c3d6';
  const box = (w, h, d, hex, o) => G.mesh(G.GEO.box, hex, Object.assign({ ink: 0 }, o));
  const bx = (w, h, d, hex, o) => { const m = box(1, 1, 1, hex, o); m.scale.set(w, h, d); return m; };
  function hull(pts) {
    pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = [];
    pts.forEach((p) => { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  function shadowOf(g, x0, x1, z0, z1, h, base) {   // 建物の落ち影：太陽の向きに平行移動した凸包
    const L = G.LIGHT, ox = -L.x / L.y * h, oz = -L.z / L.y * h, pts = [];
    [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].forEach(([x, z]) => { pts.push([x, z], [x + ox, z + oz]); });
    const sh = new T.Shape(); hull(pts).forEach((p, i) => (i ? sh.lineTo(p[0], -p[1]) : sh.moveTo(p[0], -p[1])));
    const m = new T.Mesh(new T.ShapeGeometry(sh), G.toon(base, { force: 0, flat: 0.45 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; g.add(m);
  }
  function chunk(rnd) {
    const g = new T.Group();
    const road = bx(15, 0.2, CH, ROAD, { brush: 0.16 }); road.position.set(0, -0.1, 0); g.add(road);
    [-1, 1].forEach((s) => { const w = bx(3.2, 0.34, CH, SIDE); w.position.set(s * 6.2, 0.07, 0); g.add(w); });
    for (let i = 0; i < 6; i++) { const d = bx(0.28, 0.02, 2.2, '#fbfbfb', { brush: 0 }); d.position.set(0, 0.011, -CH / 2 + 3 + i * 6); g.add(d); }
    [-1, 1].forEach((s) => {
      let z = -CH / 2;
      while (z < CH / 2 - 3) {
        const d = 5 + rnd() * 7, hgt = 5 + rnd() * 8, w = 6 + rnd() * 3, x0 = s > 0 ? 7.8 : -7.8 - w, hex = WALLS[Math.floor(rnd() * WALLS.length)];
        const b = bx(w, hgt, d, hex, { brush: 0.14 }); b.position.set(x0 + w / 2, hgt / 2, z + d / 2); g.add(b);
        const face = s > 0 ? x0 - 0.01 : x0 + w + 0.01, rows = Math.max(1, Math.floor(hgt / 3));
        for (let r = 0; r < rows; r++) for (let k = 0; k < Math.floor(d / 2.2); k++) { const win = bx(0.04, 1.1, 1.2, '#3a4a8a', { flat: 0.2, brush: 0 }); win.position.set(face, 1.8 + r * 3, z + 1.3 + k * 2.2); g.add(win); }
        const ledge = bx(w + 0.3, 0.25, d + 0.3, '#fff9ee', { brush: 0.05 }); ledge.position.set(b.position.x, hgt + 0.12, b.position.z); g.add(ledge);
        if (s > 0) shadowOf(g, x0, x0 + w, z, z + d, hgt, ROAD);
        z += d + 0.6 + rnd() * 1.2;
      }
    });
    for (const zz of [-CH / 2 + 6, CH / 2 - 12]) [-1, 1].forEach((s) => { const p = bx(0.22, 8.2, 0.22, '#5b4a44'); p.position.set(s * 4.7, 4.1, zz); g.add(p); const arm = bx(0.12, 0.12, 2.0, '#5b4a44'); arm.position.set(s * 4.7, 7.6, zz); g.add(arm); });
    [-1, 1].forEach((s) => [7.6, 7.0, 6.4].forEach((y, k) => { const wire = bx(0.035, 0.035, CH, '#27285c', { flat: 1, brush: 0 }); wire.position.set(s * 4.7 + (k - 1) * 0.5 * s, y, 0); g.add(wire); }));
    return g;
  }
  W.init = (scene) => {
    W.group = new T.Group(); scene.add(W.group); W.chunks = []; const rnd = R.util.rng(7);
    for (let i = 0; i < NCH; i++) { const c = chunk(rnd); c.position.z = -i * CH; W.group.add(c); W.chunks.push(c); }
    for (let i = 0; i < 6; i++) { const c = new T.Mesh(G.GEO.sph, G.toon('#ffffff', { flat: 0.35 })); c.scale.set(26 + rnd() * 20, 5 + rnd() * 3, 9); c.position.set(-120 + i * 55, 70 + rnd() * 25, -190); scene.add(c); }
  };
  W.distance = 0;
  W.update = (dt, speed) => { W.distance += speed * dt; W.chunks.forEach((c) => { c.position.z += speed * dt; if (c.position.z > CH) c.position.z -= NCH * CH; }); };
})();
