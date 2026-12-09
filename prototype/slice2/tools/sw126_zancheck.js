// 残心の寄り（docs/126 §12）の入り・止め・戻りの毎コマで、カメラが人物・板・ボスの中を通らないことを数で確かめる。node tools/sw126_zancheck.js [刀の id,…] [ステージ,…]
//   毎コマ：カメラの位置から、主人公の骨・主人公の板・ボスの骨・ボスの板までの最も近い距離（m）。骨は体の芯なので、体の厚み（腕・脚で 0.1 m、胴で 0.2 m ほど）を差し引いて読む。
//   併せて：寄りが掛かっているコマ数、止めのコマでの刃の幅（等倍の画素＝倍率 2）と刃の高さ（画の中心 0、下端 −1）。
const { open, launch } = require('./harness');
const IDS = (process.argv[2] || 'mumei,kunikuzushi').split(','), STS = (process.argv[3] || '1,4').split(',');
(async () => { const b = await launch(); let worst = 9;
  for (const st of STS) for (const id of IDS) { const { p, errs } = await open(b, 390, 844, 1, `stage=${st}&set=boss&autostart&seed=7&q=low&noteach&fresh&nosave=1&swtry=${id}`);
    await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 1500; i++) { L.tick(1 / 60, false); const S = L.R.combat.sim(); if (S && S.mode === 'stalk') break; } for (let i = 0; i < 20; i++) L.tick(1 / 60, false); const S = L.R.combat.sim(); if (S.E && S.E.phases) S.phase = S.E.phases; S.devKill(); });
    const r = await p.evaluate(() => { const L = window.__slice, h = L.hero, e = L.enemy, V = h.root.position.constructor, tmp = new V(), out = { n: 0, full: 0, hero: 9, hboard: 9, boss: 9, bboard: 9, wMin: 1e9, wMax: 0, yMin: 9, yMax: -9, near: L.camera.near, at: {} };
      const bones = (c) => { const a = []; c.root.traverse((o) => { if (o.isBone) a.push(o); }); return a; }, hb = bones(h), eb = bones(e);
      const dB = (list, cp) => { let m = 9; for (const o of list) { const d = o.getWorldPosition(tmp).distanceTo(cp); if (d < m) m = d; } return m; };
      const dO = (o, cp) => { if (!o) return 9; let m = 9; o.updateWorldMatrix(true, true); o.traverse((c) => { if (c.geometry) { if (!c.geometry.boundingSphere) c.geometry.computeBoundingSphere(); const s = c.geometry.boundingSphere, q = tmp.copy(s.center).applyMatrix4(c.matrixWorld); m = Math.min(m, q.distanceTo(cp) - s.radius * c.matrixWorld.getMaxScaleOnAxis()); } }); return m; };
      for (let f = 1; f <= 170; f++) { L.tick(1 / 60, false); const z = window.RIDE.swords.sujiState(); if (!(z.zanK > 0)) continue;   // 寄りが掛かっているコマだけ（カメラは post で置かれ、次のコマの pre で戻る＝ここで読むのは描かれる位置）
        const cp = L.camera.getWorldPosition(new V()); out.n++; const dh = dB(hb, cp), de = dB(eb, cp), d1 = dO(h.board, cp), d2 = dO(e.board, cp);
        if (dh < out.hero) { out.hero = dh; out.at.hero = f; } if (de < out.boss) { out.boss = de; out.at.boss = f; } if (d1 < out.hboard) out.hboard = d1; if (d2 < out.bboard) out.bboard = d2;
        if (z.zanK >= 1) { out.full++; out.wMin = Math.min(out.wMin, z.zanW * 2); out.wMax = Math.max(out.wMax, z.zanW * 2); out.yMin = Math.min(out.yMin, z.zanY); out.yMax = Math.max(out.yMax, z.zanY); } }
      for (const k of ['hero', 'hboard', 'boss', 'bboard', 'wMin', 'wMax']) out[k] = +out[k].toFixed(2); return out; });
    worst = Math.min(worst, r.hero, r.hboard, r.boss, r.bboard); console.log(`S${st} ${id}`, JSON.stringify(r), errs.length ? 'errs ' + errs.length : ''); await p.context().close(); }
  console.log('最も近い距離（全て）', worst, 'm'); await b.close(); })();
