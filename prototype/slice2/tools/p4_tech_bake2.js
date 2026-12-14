// A5（docs/172 §2.3、統括 2026-12-14）：技の一覧のタイルを、その技の決まった瞬間の短い動く見本に焼く。node tools/p4_tech_bake2.js [技,…]
//   前（tools/p4_tech_bake.js）は遊びのカメラ（主人公の後ろの高い所）の画を切ったので、8 枚が同じ道・同じ構図・小さな主人公になり、見分けが付かなかった。
//   ここでは焼く時だけ、カメラを主人公と木人の横（主人公の斜め後ろ）の低い所へ寄せ、二人が画いっぱいに入る構図で撮る。技の形（跳ぶ・低く抜ける・回る・遠くから寄る…）が影で読める。
//   見本の言葉（止め→光の輪→大きな指と尾→技→金の輪、docs/149 §15）は同じ。字は隠す。仮の時計で見本の止めと css の動きを揃えるのは p4_tech_bake.js と同じ。
//   OUT=dir で書き出す所を替えられる（試し）。N コマ（既定 30＝12 コマ／秒で 2.5 秒）。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), cp = require('child_process');
const OUT = process.env.OUT || path.join(SLICE2, 'assets', 'tech'), TMP = path.join(require('os').tmpdir(), 'p4tech2' + process.pid); fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });
const ALL = ['hajiki', 'ippaku', 'kiri', 'issen', 'mawari', 'kazenori', 'kuzushi', 'iaigiri'];
const ONLY = process.argv[2] ? process.argv[2].split(',') : ALL;
const OK = { hajiki: ['parry', 'perfect'], ippaku: ['perfect'], kiri: ['cut'], issen: ['issen'], mawari: ['mawari'], kazenori: ['kazenori'], kuzushi: ['kuzushi'], iaigiri: ['iaigiri'] };
const FPS = 12, STEP = 60 / FPS, PRE = +(process.env.PRE || 0.25), N = +(process.env.N || 24), W = 500, H = 844, CLIP = { x: 0, y: 172, width: 500, height: 500 };   // 遊びの画は縦長に固定なので、縦長の画の真ん中の正方形を切る
// 技ごとの見方：その技の形がいちばん読める所から撮る（8 枚が一目で違うように。docs/149 §19）
//   sd＝横、bk＝後ろ（主人公の後ろから木人の方を見る向きが正）、bias＝見る点（0＝主人公、1＝木人）、zoom＝離れ、up＝カメラの高さ（見る点から）、ly＝見る点の高さ、yf＝跳んだ高さを追う割合、fov
const CAMS = {   // 横へ回し過ぎると道の脇の柱・柵に入る（試して確かめた）ので、どれも主人公の後ろ寄り（sd 0.6 まで）で、高さ・寄り・見る点で分ける。主人公の全身と刃先は必ず画の内（入らなければ引く）
  hajiki: { sd: 0.55, bk: 0.83, bias: 0.35, zoom: 0.8 },                                         // 斜め後ろ：弾いて火花が散る
  ippaku: { sd: 0.5, bk: 0.85, bias: 0.55, zoom: 0.6, ly: 1.15, up: 0.25, fov: 46 },              // 刃の合う所へ寄る：一拍の白い閃きと、大きな木人
  kiri: { sd: 0.55, bk: 0.8, bias: 0.3, zoom: 0.8, up: -0.65, ly: 1.2, yf: 0.9, fov: 62 },         // 低い所から見上げる：跳んで上から斬り下ろす
  issen: { sd: 0.3, bk: 0.95, bias: 0.3, zoom: 0.72, up: 0.05, ly: 0.8, fov: 54 },                 // 低い後ろ：低く踏み込んで抜ける光の筋
  mawari: { sd: 0.35, bk: 0.6, up: 4.0, ly: 0.9, bias: 0.4, zoom: 1.1, fov: 54, lerp: 0.85 },      // 高い所から：木人の向こうへ回り込む
  kazenori: { sd: 0.45, bk: 0.9, up: 0.9, ly: 1.0, bias: 0.3, zoom: 0.8, fov: 56, lerp: 0.85 },    // 斜め後ろの胸の高さ：遠くから一息に寄る（全身と遠→近）
  kuzushi: { sd: -0.6, bk: 0.75, bias: 0.35, zoom: 0.72, up: 1.0, ly: 0.9, fov: 50 },              // 反対の斜め後ろの上：押し続けて溜め、崩す
  iaigiri: { sd: 0.4, bk: 0.92, bias: 0.25, zoom: 0.68, up: 0.1, ly: 0.9, fov: 46 },               // 主人公のすぐ後ろの低い所：溜めて抜く
};
const HIDE = '#ui>:not(#kzDojo),#hpbar,.kz,#kzDojo .dj-top,#kzDojo .dj-say,#kzDojo .dj-bar,#kzDojo .dj-lbl{visibility:hidden!important}#kzDojo .dj-ok{display:none!important}#kzDojo .dj-wr::before{border-width:2px!important;opacity:.6;box-shadow:none!important}#kzDojo .dj-cue.dU{top:70%}#kzDojo .dj-cue.dD{top:58%}#kzDojo .dj-cue.dL,#kzDojo .dj-cue.dR{top:66%}';
const INIT = `(()=>{const pn=performance.now.bind(performance);let V=null;performance.now=()=>V===null?pn():V;
  window.__vt={on(){V=pn();},adv(ms){V+=ms;for(const a of document.getAnimations()){if(a.__v===undefined){a.__v=0;a.pause();a.currentTime=0;}else{a.__v+=ms;a.pause();a.currentTime=a.__v;}}}};})()`;
async function prep(p, id, camOn) {
  await p.addStyleTag({ content: HIDE });
  await p.evaluate(([ok, camOn, camv]) => { window.__CAMV = camv; window.__t = 0; window.__hit = -1; window.__cue = -1; window.__vt.on();
    window.RIDE.bus.on('k', (ev) => { if (ev && ok.includes(ev.type) && window.__hit < 0) window.__hit = window.__t; });
    const L = window.__slice, T = L.THREE, cam = L.camera, pr = L.post, orig = pr.render.bind(pr), C = window.__camS = { m: null, look: null };
    // 焼く時だけのカメラ：二人の真ん中を、二人を結ぶ線の横（主人公の斜め後ろ）から、低く見る。真ん中は少しずつ追う（跳ぶ・抜ける時に画が跳ねない）
    pr.render = (sc, c) => { if (!camOn || c !== cam) return orig(sc, c); sc.traverse((o) => { if (o.isMesh && /^mokujin/.test(o.name || (o.parent && o.parent.name) || '')) o.frustumCulled = false; });   // 木人は、遊びのカメラ以外から見ると、外れ判定（境の球）で消えることがあった（焼く時だけ切る） const S = L.R.combat.sim(); if (!S) return orig(sc, c);
      const fo = window.RIDE.enemy || L.enemy, P = L.hero.root.getWorldPosition(new T.Vector3()), mk = L.scene.getObjectByName('mokujin-body'), E = mk ? mk.getWorldPosition(new T.Vector3()).setY(0) : fo && fo.root ? fo.root.getWorldPosition(new T.Vector3()) : P.clone();   // 見えている木人は iai.js の 'mokujin'（相手の体の大半は隠れている）
      const d = Math.max(0.5, Math.hypot(E.x - P.x, E.z - P.z)), fx = (E.x - P.x) / d, fz = (E.z - P.z) / d; let sx = -fz, sz = fx; if (sx < 0) { sx = -sx; sz = -sz; }
      const V = window.__CAMV || {}, SD = V.sd != null ? V.sd : 0.62, BK = V.bk != null ? V.bk : 0.78, B = V.bias != null ? V.bias : 0.45, ZM = V.zoom || 1, UP = V.up != null ? V.up : 0.55, YF = V.yf != null ? V.yf : 0.5;
      const m = new T.Vector3(P.x + (E.x - P.x) * B, Math.max(P.y, 0) * YF + (V.ly != null ? V.ly : 0.95), P.z + (E.z - P.z) * B), FV = +(V.fov || 52), HF = Math.atan(Math.tan(FV * Math.PI / 360) * cam.aspect), LAT = d * SD / Math.hypot(SD, BK), D = 3.6 * ZM;   // 画は縦長で横の見える角が狭い（fov 52 で横 32°）。二人の横の開きと余白が横の角に収まる遠さより近づかない
      // 主人公の頭・両足・両手・刃先が、切る正方形の中に入るまで引く（統括 2026-12-14：全身と刃先を画の内に）。正方形は縦長の画の真ん中＝ndc の y は ±0.592
      const HB = L.hero.vrm && L.hero.vrm.humanoid, bw = (n, dy) => { const b = HB && HB.getRawBoneNode(n); return b ? b.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, dy || 0, 0)) : null; };
      const tip = L.hero.tip ? L.hero.tip(new T.Vector3()) : null, pts = [bw('head', 0.22), bw('leftFoot', -0.08), bw('rightFoot', -0.08), bw('leftHand'), bw('rightHand'), tip].filter(Boolean);
      { const hc = pts.reduce((a, q) => a.add(q), new T.Vector3()).multiplyScalar(1 / Math.max(1, pts.length)); m.set(hc.x + (E.x - hc.x) * B, hc.y + (V.ly != null ? V.ly - 0.95 : 0) + (1.0 - hc.y) * B * 0.5, hc.z + (E.z - hc.z) * B); }   // 見る点は主人公の体の真ん中から木人の方へ B だけ寄せる（全身と刃先で合わせる＝木人は縁に掛かってよい）
      const k = V.lerp || 0.35; if (!C.m) { C.m = m.clone(); C.dir = null; } else C.m.lerp(m, k);
      const dir = new T.Vector3(sx * SD - fx * BK, 0, sz * SD - fz * BK); if (!C.dir) C.dir = dir.clone(); else C.dir.lerp(dir, k);
      const s0 = cam.position.clone(), q0 = cam.quaternion.clone(), f0 = cam.fov; cam.fov = FV; cam.updateProjectionMatrix();
      const place = (dd) => { cam.position.set(C.m.x + C.dir.x * dd, C.m.y + UP, C.m.z + C.dir.z * dd); cam.lookAt(C.m); cam.updateMatrixWorld(true); let w = 0; for (const q of pts) { const n = q.clone().project(cam); w = Math.max(w, Math.abs(n.x) / 0.94, Math.abs(n.y) / 0.56, n.z > 1 ? 9 : 0); } return w; };
      let dd = D; for (let i = 0; i < 12 && place(dd) > 1; i++) dd *= 1.12;   // 入らなければ引く
      C.D = C.D == null || dd > C.D ? dd : C.D + (dd - C.D) * k; place(C.D);   // 引く時はすぐ、寄る時はゆっくり
      { let out = []; const nm = ['頭', '左足', '右足', '左手', '右手', '刃先']; pts.forEach((q, i) => { const n = q.clone().project(cam); if (Math.abs(n.x) > 1 || Math.abs(n.y) > 0.592) out.push(nm[i] || i); }); window.__cut = out; window.__fit = { D: +C.D.toFixed(2), D0: +D.toFixed(2), pts: pts.map((q) => q.toArray().map((x) => +x.toFixed(2))), m: C.m.toArray().map((x) => +x.toFixed(2)) }; }
      window.RIDE.dojo.world(); if (window.__DBG) { let n = 0, v = 0; fo.root.traverse((o) => { if (o.isMesh) { n++; let vis = true; for (let q = o; q; q = q.parent) if (!q.visible) vis = false; if (vis) v++; } }); const all = []; L.scene.traverse((o) => { if (o.name === 'mokujin-body') { let vis = true, ch = []; for (let q = o; q; q = q.parent) { ch.push((q.name || q.type) + (q.visible ? '' : '!')); if (!q.visible) vis = false; } const w = o.getWorldPosition(new T.Vector3()); const pp = w.clone().setY(1).project(cam); all.push({ vis, ch: ch.join('<').slice(0, 160), w: w.toArray().map((x) => +x.toFixed(1)), ndc: [+pp.x.toFixed(2), +pp.y.toFixed(2), +pp.z.toFixed(2)], sc: o.getWorldScale(new T.Vector3()).toArray().map((x) => +x.toFixed(2)) }); } }); window.__dbg = { E: E.toArray().map((x) => +x.toFixed(1)), all }; } orig(sc, c);
      cam.position.copy(s0); cam.quaternion.copy(q0); cam.fov = f0; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); };
    window.__step = (n, drawLast) => { const c = document.querySelector('#kzDojo .dj-cue'); for (let i = 0; i < n; i++) { window.__t++; L.tick(1 / 60, drawLast && i === n - 1); if (!camOn) window.RIDE.dojo.world(); window.__vt.adv(1000 / 60); if (window.__cue < 0 && c && c.classList.contains('demo') && c.classList.contains('on')) window.__cue = window.__t; } return [window.__cue, window.__hit]; }; }, [OK[id], camOn, CAMS[id] || {}]);
}
(async () => { const b = await launch(); const out = {}; const camOn = process.env.CAM !== '0';
  for (const id of ONLY) {
    const q = `q=mid&stage=1&dojo=${id}&dm=watch&autostart=1&seed=7&skills=all`;
    let { p, errs } = await open(b, W, H, 1, q, { init: INIT }); await prep(p, id, camOn);
    let r = [-1, -1]; for (let f = 0; f < 1500 && r[1] < 0; f += 6) r = await p.evaluate(() => window.__step(6, false));
    const [cue, hit] = r; if (hit < 0 || cue < 0 || cue > hit) { console.log(id, 'miss cue=' + cue + ' hit=' + hit, errs.length); await p.context().close(); continue; }
    const s0 = Math.max(0, cue - Math.round(PRE * 60));
    await p.reload(); await p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 300000 }); await prep(p, id, camOn);
    await p.evaluate((n) => { for (let i = 0; i < n; i += 6) window.__step(Math.min(6, n - i), i + 6 >= n); }, s0);
    const files = [];
    // 止め（時間が止まっている間）は 2 倍の間で撮る＝止め・光の輪・指は短く（実 1.4 秒 → タイルで約 0.5 秒）、技の動きにコマを回す
    let ansK = -1, hitK = -1; const cuts = [];
    for (let k = 0; k < N; k++) { const hold = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return !!(S && S.hold); }); if (k) await p.evaluate((s) => window.__step(s, true), hold ? STEP * 2 : STEP); else await p.evaluate(() => window.__step(1, true));
      const st = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return [!!(S && S.hold), window.__hit]; }); if (ansK < 0 && hold && !st[0]) ansK = k; if (hitK < 0 && st[1] >= 0) hitK = k;
      if (process.env.FIT && k % 6 === 0) console.log(id, k, JSON.stringify(await p.evaluate(() => window.__fit)));
      if (process.env.DBG && k === 8) { console.log(id, 'dbg', JSON.stringify(await p.evaluate(() => { window.__DBG = 1; window.__step(1, true); return window.__dbg; }))); }
      const cut = await p.evaluate(() => window.__cut || []); if (cut.length) cuts.push(k + ':' + cut.join('・'));
      const f = path.join(TMP, `${id}_${k}.png`); await p.screenshot({ path: f, clip: CLIP }); files.push(f); }
    const r2 = await p.evaluate(() => [window.__cue, window.__hit]);
    const py = `from PIL import Image\nfs=${JSON.stringify(files)}\nS=160\ns=Image.new('RGB',(S*len(fs),S))\nfor i,f in enumerate(fs): s.paste(Image.open(f).convert('RGB').resize((S,S),Image.LANCZOS),(i*S,0))\ns.save('${path.join(OUT, id + '.webp')}','WEBP',quality=72)`;
    cp.execFileSync('python3', ['-c', py]); if (process.env.KEEP) files.forEach((f, i) => fs.copyFileSync(f, path.join(OUT, id + '_' + i + '.png'))); files.forEach((f) => fs.unlinkSync(f)); out[id] = N;
    console.log(id, 'cue@' + cue, 'hit@' + hit, 'ansK=' + ansK, 'hitK=' + hitK, 'replay=' + r2.join('/'), 'cut=' + cuts.length + '/' + N + (cuts.length ? '[' + cuts.join(' ') + ']' : ''), 'errs=' + errs.length, fs.statSync(path.join(OUT, id + '.webp')).size + 'B'); await p.context().close(); }
  await b.close(); })();
