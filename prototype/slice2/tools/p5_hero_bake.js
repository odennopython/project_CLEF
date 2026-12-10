// P5（docs/130 §3）：主人公の画面の姿を、組み立ての時に焼く。node tools/p5_hero_bake.js
//   遊びと同じ景（ステージ 1）を読み、相手を隠して、主人公の正面寄り（斜め前・少し下から）にカメラを置いて 1 コマ描く。
//   遊びは縦持ちだけ描くので 390×844（倍率 2）で描き、上半身から足元までの縦長（640×880）を切り出す。出力：assets/hero/nagi.webp（webp 品質 76）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), cp = require('child_process');
const OUT = path.join(SLICE2, 'assets', 'hero'); fs.mkdirSync(OUT, { recursive: true });
const C = { x: Number(process.env.HX || 1.5), y: Number(process.env.HY || 1.0), z: Number(process.env.HZ || -4.8), ly: Number(process.env.LY || 0.85), fov: Number(process.env.FOV || 38) };
const tick = (p, k) => p.evaluate((k) => { const L = window.__slice; for (let i = 0; i < k; i++) L.tick(1 / 60, i === k - 1); }, k);
(async () => { const b = await launch();
  const { p, errs } = await open(b, 390, 844, 2, 'stage=1&q=high&card=1', {});
  await tick(p, 8); await p.waitForTimeout(1800); await tick(p, 60);
  await p.addStyleTag({ content: '#ui,.kz,.kz-card,.kz-snd,#splash,#hpbar{display:none!important}' });
  const info = await p.evaluate((c) => { const L = window.__slice, cam = L.camera, h = L.hero.root, r = h.getWorldPosition(new L.THREE.Vector3());
    if (L.enemy && L.enemy.root) L.enemy.root.visible = false;
    cam.fov = c.fov; cam.position.set(r.x + c.x, r.y + c.y, r.z + c.z); cam.lookAt(r.x, r.y + c.ly, r.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    L.post.render(L.scene, cam); return r.toArray().map((v) => +v.toFixed(2)); }, C);
  await p.waitForTimeout(200);
  const png = path.join(OUT, 'nagi.png'); await p.screenshot({ path: png });
  cp.execFileSync('python3', ['-c', `from PIL import Image; im=Image.open('${png}').convert('RGB'); w,h=im.size; im.crop(((w-640)//2,(h-880)//2,(w+640)//2,(h+880)//2)).save('${png.replace('.png', '.webp')}','WEBP',quality=76)`]); fs.unlinkSync(png);
  console.log('hero', JSON.stringify(info), 'errs=' + errs.length, fs.statSync(png.replace('.png', '.webp')).size + 'B'); await b.close(); })();
