// hull_bake.js（docs/121 A-17）：人物の線の殻（lod.js の lineHull）を焼いて、assets/vrm/hull/<A|B|C>.bin に書く。起動の中の簡略化（CPU ×4 で約 4 秒）をなくす。
//   node tools/hull_bake.js [ステージ=1,2,3,4,5] [画質=high,low]
//   各ステージを開き（焼いた物は使わない＝?nohullbake）、主人公と、そのステージの全部の戦いの相手を順に作って（L.prepare）、作った殻を全部ためる。入力の指紋が同じ物は 1 つにまとめる。
//   VRM・服の作り・lod.js の設定を変えたら焼き直す（焼いた物の指紋が合わなくなるだけで、合わない物は起動の中で作る＝絵は壊れない）。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const STAGES = (process.argv[2] || '1,2,3,4,5').split(','), QS = (process.argv[3] || 'high,low').split(',');
(async () => {
  const b = await launch(), all = {};
  for (const st of STAGES) for (const q of QS) {
    const { p, errs } = await open(b, 390, 844, 1, `stage=${st}&autostart&seed=1&fresh&q=${q}&nohullbake${process.env.X || ''}`, { init: 'window.__hullRec = true;' });
    const got = await p.evaluate(async () => { const L = window.__slice, H = (await import('/slice2/js/lod.js')).HULL, nF = (L.R.combat.FIGHTS || []).length || 40;
      for (let n = 0; n < nF; n++) { try { await L.prepare(n); } catch (e) { break; } }
      const b64 = (ta) => { const u8 = new Uint8Array(ta.buffer, ta.byteOffset, ta.byteLength); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
      return { n: nF, recs: H.rec.map((r) => { const g = r.out, idx = g.index.array; return { k: r.k, key: r.key, body: r.body, m: g.attributes.position.count, n: idx.length, big: idx instanceof Uint32Array, st: g.userData.lod,
        src: b64(g.userData.src), pos: b64(g.attributes.position.array), nor: b64(g.attributes.normal.array), col: r.body || !g.attributes.color ? null : b64(new Float32Array(g.attributes.color.array)), uv: r.body || !g.attributes.uv ? null : b64(new Float32Array(g.attributes.uv.array)), idx: b64(idx) }; }) }; });
    let add = 0; for (const r of got.recs) { if (!all[r.key]) all[r.key] = new Map(); if (!all[r.key].has(r.k)) { all[r.key].set(r.k, r); add++; } }
    console.log(`S${st} q=${q}：戦い ${got.n}、殻 ${got.recs.length}（新しい ${add}）`, errs.length ? errs.slice(0, 2) : '');
    await p.close();
  }
  await b.close();
  const dir = path.join(SLICE2, process.env.VDIR || 'assets/vrm', 'hull'); fs.mkdirSync(dir, { recursive: true });
  for (const [key, M] of Object.entries(all)) { if (key === '?') continue;
    const J = [], parts = []; let off = 0; const put = (s) => { if (s == null) return null; const bf = Buffer.from(s, 'base64'); const o = off; parts.push(bf); off += bf.length; const pad = (4 - (off % 4)) % 4; if (pad) { parts.push(Buffer.alloc(pad)); off += pad; } return o; };
    for (const r of M.values()) J.push({ k: r.k, m: r.m, n: r.n, big: r.big, body: r.body, st: r.st, o: { src: put(r.src), pos: put(r.pos), nor: put(r.nor), col: put(r.col), uv: put(r.uv), idx: put(r.idx) } });
    const js = Buffer.from(JSON.stringify(J)), hd = Buffer.alloc(4); hd.writeUInt32LE(js.length); const pad = Buffer.alloc((4 - ((4 + js.length) % 4)) % 4);
    const out = Buffer.concat([hd, js, pad, ...parts]); fs.writeFileSync(path.join(dir, key + '.bin'), out); console.log(`${key}.bin：${J.length} 個、${(out.length / 1024).toFixed(0)}kB`); }
})();
