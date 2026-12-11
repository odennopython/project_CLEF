// P4（docs/130）：ステージの地図の景を、組み立ての時に焼く。node tools/p4_bake.js [1,2,3,4,5,ring]
//   遊びと同じ景を読み込み、主人公・相手を隠して、帯に向いた横長の構図（高めの斜めのカメラ）で 1 コマ描く。
//   遊びは縦持ちだけ描く（横長の画面では「縦に持って」になる）ので、390×844（倍率 2）で描いて、真ん中の横長の帯（780×480）を切り出す。
//   出力：assets/map/s<n>.webp（780×480、webp 品質 74。python3 の PIL で切り出しと変換）。カメラの値は下の CAM（ステージごとに調整できる）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), cp = require('child_process');
const OUT = path.join(SLICE2, 'assets', 'map'); fs.mkdirSync(OUT, { recursive: true });
const ONLY = process.argv[2] ? process.argv[2].split(',') : ['1', '2', '3', '4', '5', 'ring'];
const W = 780, H = 480, VW = 390, VH = 844, CY = 0.47;   // CY＝切り出す帯の真ん中の高さ（画の高さに対する割合）
// up＝高さ、back＝後ろへ引く、side＝横へ、ahead＝見る所（前方）、lookY＝見る所の高さ、fov
//   構図（統括の判定 2 回目）：目の高さに近いカメラで、空を上 1/3 以上入れ、各景の目印を 1 つ画の主にする（S1 提灯の坂と青空、S2 西日と鳥居、S3 川と鉄橋と宵の空、S4 雨の街の灯り、S5 防波堤と灯台）。主人公は入れない
//   ring：エンドレスの景は「夜明けの海の上の環」。ステージ 5 を読み、海の方へ向けて撮る（scene・lookX）
const CAM = { d: { up: 2.2, back: 7, side: 0, ahead: 60, lookY: 3.4, lookX: 0, fov: 66 },
  1: { cy: 0.4, lookY: 4.4 },   // 提灯の上の青い空を多く
  2: { cy: 0.44 },
  3: { lookX: -28 },   // 川の側（左）へ振る
  6: { up: 3.4, lookY: 0.2, lookX: -16, ahead: 70, cy: 0.42 },   // S6：石段の上から、下る道と谷の町、その先の夕の海（谷は −x）
  ring: { scene: 5, up: 5, back: 0, ahead: 120, lookX: -60, lookY: 4 } };
const PROG = JSON.stringify({ v: 1, cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }, st: {}, skills: {}, shown: { cut: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } });
const tick = (p, k) => p.evaluate((k) => { const L = window.__slice; for (let i = 0; i < k; i++) L.tick(1 / 60, i === k - 1); }, k);
(async () => { const b = await launch();
  for (const n of ONLY) {
    const init = `(() => { try { if (!sessionStorage.getItem('__k')) { localStorage.clear(); localStorage.setItem('kazekiri.progress.v1', ${JSON.stringify(PROG)}); localStorage.setItem('kazekiri.seen.card','1'); sessionStorage.setItem('__k','1'); } } catch (e) {} })()`;
    const c = Object.assign({}, CAM.d, CAM[n] || {});
    const { p, errs } = await open(b, VW, VH, 2, 'stage=' + (c.scene || n) + '&q=high&card=1', { init });
    await tick(p, 8); await p.waitForTimeout(1800); await tick(p, 90);
    await p.addStyleTag({ content: '#ui,.kz,.kz-card,.kz-snd,#splash{display:none!important}' });
    await p.evaluate((c) => { const L = window.__slice, cam = L.camera, r = L.ride.position;
      for (const ch of [L.hero, L.enemy]) if (ch && ch.root) ch.root.visible = false;
      cam.fov = c.fov; cam.aspect = innerWidth / innerHeight; cam.position.set(r.x + c.side, c.up, r.z + c.back); cam.lookAt(r.x + c.lookX, c.lookY, r.z - c.ahead); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      L.post.render(L.scene, cam); }, c);
    await p.waitForTimeout(200);
    const png = path.join(OUT, `s${n}.png`); await p.screenshot({ path: png });
    cp.execFileSync('python3', ['-c', `from PIL import Image; im=Image.open('${png}').convert('RGB'); cy=int(im.height*${c.cy || CY}); im.crop((0,cy-${H / 2},${W},cy+${H / 2})).save('${png.replace('.png', '.webp')}','WEBP',quality=74)`]); fs.unlinkSync(png);
    console.log(n, 'errs=' + errs.length, fs.statSync(png.replace('.png', '.webp')).size + 'B'); await p.context().close(); }
  await b.close(); })();
