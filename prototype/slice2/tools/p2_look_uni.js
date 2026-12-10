// P2（docs/128 §13）：各ステージの始めの画の「光の値」と「空」を取る。殻の入れ替えで、前の遊びが道を走る間に、行き先のステージの時刻へ本当に移すため（色の寄せではなく）。
//   node tools/p2_look_uni.js → js/look_uni.js（ステージごとの光の値：共有の uniform・ENV・後処理の段の値・露出）と、assets/sky/<n>.webp（空の全周の絵、正距円筒 1024×512）
//   空は、空の球（dome）だけを立方体のカメラで撮り、正距円筒へ写す（後処理は掛けない＝道の上でも後処理を通して描く）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const SKIP_U = /^(uTime|uCloudT|uNagi|uCut|uDbg|uTex|uShadow|uSeam|uOut|uFlash|uS3W|uS3F|uTanz|uSk|uWindLvl|uGust|uWrap)/;
(async () => { const b = await launch(), out = {};
  for (const st of ['1', '2', '3', '4', '5', 'ring']) { const { p } = await open(b, 390, 844, 1, (st === 'ring' ? 'ring=1' : `stage=${st}`) + '&card=1&q=high&seed=7');
    const r = await p.evaluate(async ({ SK, TH }) => { const L = window.__slice, THREE = L.THREE || (await import('three')); for (let i = 0; i < 90; i++) L.tick(1 / 60, i === 89); if (TH && L.THEME.name !== TH) { L.setTheme(TH); for (let i = 0; i < 90; i++) { L.tick(1 / 60, i === 89); if (i % 30 === 0) await new Promise((r) => setTimeout(r, 50)); } } const rx = new RegExp(SK);
      const val = (v) => (v == null ? null : typeof v === 'number' ? +v.toFixed(5) : v.isColor ? [v.r, v.g, v.b].map((x) => +x.toFixed(5)) : (v.isVector2 || v.isVector3 || v.isVector4) ? v.toArray().map((x) => +x.toFixed(5)) : null);
      const U = {}; for (const [k, u] of Object.entries(L.U)) { if (rx.test(k)) continue; const x = val(u.value); if (x != null) U[k] = x; }
      const E = {}; for (const [k, v] of Object.entries(L.ENV)) { const x = val(v); if (x != null) E[k] = x; }
      const P = {}; const mc = L.post.xf; for (const [k, u] of Object.entries(mc)) { if (/^(uXf|sun|hzY|asp|uTime|uShock|uEdgeW|uCap|t[A-Z])/.test(k)) continue; const x = val(u.value); if (x != null) P[k] = x; }
      // 空の全周：dome だけを立方体のカメラで
      const scene = L.renderer && L.scene ? L.scene : null; let dome = null; L.scene.traverse((o) => { if (o.userData && o.userData.dome) dome = o; });
      const s5b = L.U.uS5b && L.U.uS5b.value.w; if (L.U.uS5b) L.U.uS5b.value.w = 0;   /* 灯台の灯と光の帯は空の絵に焼かない（道の上で動かない白い円盤に見えた。docs/128 §16） */
      const sky = new THREE.Scene(); const parent = dome.parent; sky.add(dome); dome.position.set(0, 0, 0); const crt = new THREE.WebGLCubeRenderTarget(256), cc = new THREE.CubeCamera(1, 5000, crt); cc.position.set(0, 1.6, 0); cc.update(L.renderer, sky); parent.add(dome); if (L.U.uS5b) L.U.uS5b.value.w = s5b;
      const W = 1024, H = 512, eq = new THREE.ShaderMaterial({ uniforms: { c: { value: crt.texture } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: 'uniform samplerCube c; varying vec2 vU; void main(){ float lo = (vU.x - 0.5) * 6.2831853, la = (vU.y - 0.5) * 3.1415927; vec3 d = vec3(cos(la) * sin(lo), sin(la), -cos(la) * cos(lo)); gl_FragColor = vec4(textureCube(c, vec3(-d.x, d.y, d.z)).rgb, 1.0); }' });
      const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), eq), qs = new THREE.Scene(); qs.add(q); const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }); const cam = new THREE.Camera();
      L.renderer.setRenderTarget(rt); L.renderer.render(qs, cam); const px = new Uint16Array(W * H * 4); L.renderer.readRenderTargetPixels(rt, 0, 0, W, H, px); L.renderer.setRenderTarget(null);
      const f16 = (h) => { const s = (h & 0x8000) ? -1 : 1, e = (h >> 10) & 0x1f, m = h & 0x3ff; return e === 0 ? s * Math.pow(2, -14) * (m / 1024) : e === 31 ? 0 : s * Math.pow(2, e - 15) * (1 + m / 1024); };
      // 絵はリニアの HDR。1 枚の 8bit に入れるため、/4 してからガンマ（殻の道で *4 して戻す）
      const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H); for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) { const s = ((H - 1 - y) * W + i) * 4, o = (y * W + i) * 4; for (let k = 0; k < 3; k++) im.data[o + k] = Math.round(255 * Math.pow(Math.min(1, Math.max(0, f16(px[s + k]) / 4)), 1 / 2.2)); im.data[o + 3] = 255; }
      x.putImageData(im, 0, 0); return { U, E, P, expo: +L.post.shotGrade.expo.toFixed(4), sky: c.toDataURL('image/png') }; }, { SK: SKIP_U.source, TH: st === '4' ? 'night' : null });   // ステージ4は最初の一戦の始めで雨の夜へ切り替わる（stage4.js）。タイトルの画はまだ夕方なので、ここで夜にしてから撮る
    const png = path.join(SLICE2, 'assets', 'sky', `_${st}.png`), webp = path.join(SLICE2, 'assets', 'sky', `${st}.webp`); fs.writeFileSync(png, Buffer.from(r.sky.split(',')[1], 'base64'));
    execFileSync('python3', ['-c', `from PIL import Image; Image.open('${png}').convert('RGB').save('${webp}', 'WEBP', quality=86)`]); fs.unlinkSync(png); delete r.sky; out[st] = r; console.log(st, Object.keys(r.U).length, Object.keys(r.E).length, Object.keys(r.P).length, r.expo); await p.close(); }
  fs.writeFileSync(path.join(SLICE2, 'js', 'look_uni.js'), '// P2（docs/128 §13）：各ステージの始めの画の光の値（tools/p2_look_uni.js が作る。手で直さない）\nexport const LOOK_UNI = ' + JSON.stringify(out) + ';\n');
  await b.close(); })();
