// shell.js（P2、docs/128 §9）：殻のページの中身。遊び（index.html）を iframe で抱え、ステージ・ホームの行き来を iframe の入れ替えで行う（読み直しの代わり）。
//   流れ（B2＝順に、docs/128 §8）：遊びが KZShell.leave(o) を呼ぶ
//     → 遊びの最後の画（o.still）を一番上に置く（切れ目が見えない）→ 殻の描き手（街の無い道：道・空・遠くの灯・主人公の絵 o.hero）を下で走らせ始める
//     → 前の iframe の WebGL の文脈を捨てて外す（GPU の峰を 1 ステージ分に保つ）→ 最後の画を 0.6 秒で道へ溶かす
//     → 次の iframe を隠して読み込む → 遊びが KZShell.ready() を呼んだら 0.8 秒で溶かして入れ替え、殻の描き手の文脈を捨てる。
//   空は前の時刻（o.from）から次の時刻（o.to）へ、読み込みの見込みの秒（8.7 秒、docs/128 §8.2）をかけて移る。走りの音（roll.mp3）は殻が鳴らす。
//   道の描き手の three は、最初の入れ替えの前に後ろで読み込む（起動の邪魔をしない）。
const Q = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
const S = { cur: null, next: null, road: null, busy: false, t0: 0, log: [], audio: null };
window.KZShell = S;

// 空の色（上・中・地平）。各ステージの時刻（S1 夏の昼・S2 夕暮れ・S3 宵の口・S4 雨の夜・S5 夜明け前、環は夜）に合わせた殻の道の空。home.js の SKY（画面の地の色）とは別
const SKY = { 1: ['#2f6fd0', '#79ace6', '#d8ebf6'], 2: ['#3b3a78', '#c27383', '#f6b47c'], 3: ['#161a48', '#4f4580', '#c88c90'], 4: ['#090d1b', '#17203a', '#33405c'], 5: ['#232a60', '#7f70a6', '#f2b998'], ring: ['#0e0b22', '#211c45', '#4a3c6e'] };
const stageOf = (url) => { const u = new URL(url, location.href), p = u.searchParams; if (p.has('ring')) return 'ring'; const n = p.get('stage'); return n && SKY[n] ? n : null; };

// ── iframe ──
const gameUrl = (search) => { const p = new URLSearchParams(search); p.delete('shell'); const s = p.toString(); return 'index.html' + (s ? '?' + s : ''); };
const mkFrame = (url, wait) => { const f = document.createElement('iframe'); f.setAttribute('allow', 'autoplay; fullscreen'); f.setAttribute('title', '風切'); f.src = url; if (wait) f.className = 'wait'; f.style.zIndex = wait ? '4' : '1'; document.body.appendChild(f); return f; };
const dropFrame = (f) => { if (!f) return; try { const d = f.contentDocument; if (d) for (const c of d.querySelectorAll('canvas')) { let gl = null; try { gl = c.getContext('webgl2') || c.getContext('webgl'); } catch (e) { /* */ } const x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } } catch (e) { /* 別の生まれの文書は触れない */ }
  try { f.src = 'about:blank'; } catch (e) { /* */ } f.remove(); };
S.cur = mkFrame(gameUrl(location.search), false);

// ── 走りの音（殻が鳴らす。iframe を外すと遊びの音は止まる） ──
const audio = { ctx: null, buf: null, src: null, g: null };
const audioPrep = () => { if (audio.ctx) return; try { audio.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  fetch('assets/audio/sfx/roll.mp3').then((r) => r.arrayBuffer()).then((b) => audio.ctx.decodeAudioData(b)).then((b) => { audio.buf = b; }).catch(() => { /* 無音でも進む */ }); };
const audioOn = () => { const a = audio; if (!a.ctx || !a.buf || a.src) return; try { a.ctx.resume(); } catch (e) { /* */ } const s = a.ctx.createBufferSource(), g = a.ctx.createGain(); s.buffer = a.buf; s.loop = true; s.loopStart = 0.1; s.loopEnd = 4.1; g.gain.value = 0; s.connect(g).connect(a.ctx.destination); s.start(0, 0.1 + Math.random() * 3.9); g.gain.setTargetAtTime(0.55, a.ctx.currentTime, 0.15); a.src = s; a.g = g; };
const audioOff = () => { const a = audio; if (!a.src) return; const s = a.src; a.g.gain.setTargetAtTime(0, a.ctx.currentTime, 0.25); setTimeout(() => { try { s.stop(); } catch (e) { /* */ } }, 1200); a.src = null; };

// ── 殻の描き手（街の無い道） ──
let THREE = null; const threeP = () => THREE ? Promise.resolve(THREE) : import('three').then((m) => (THREE = m));
const roadMake = (o) => { const T = THREE, cv = $('road'), dpr = Math.min(2, window.devicePixelRatio || 1);
  const r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, powerPreference: 'high-performance' }); r.setPixelRatio(dpr); r.setSize(innerWidth, innerHeight, false); r.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(54, innerWidth / innerHeight, 0.1, 600); cam.position.set(0, 3, -5); cam.lookAt(0, 1, 9);
  const col = (h) => new T.Color(h), A = (SKY[o.from] || SKY[1]).map(col), B = (SKY[o.to] || SKY[1]).map(col);
  // 空：上・中・地平の 3 色を高さで混ぜる球。地平の少し上に薄い光の帯
  const skyU = { cTop: { value: A[0].clone() }, cMid: { value: A[1].clone() }, cLow: { value: A[2].clone() }, uT: { value: 0 } };
  const sky = new T.Mesh(new T.SphereGeometry(400, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: skyU,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 cTop, cMid, cLow; uniform float uT; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.08 ? mix(cMid, cTop, smoothstep(0.08, 0.6, h)) : mix(cLow, cMid, smoothstep(-0.02, 0.08, h)); c += cLow * 0.25 * exp(-abs(h - 0.02) * 40.0); gl_FragColor = vec4(c, 1.0); }' }));
  scene.add(sky);
  // 道：アスファルトの粒と区切りの白線の描いた絵を流す。外は暗い地面（霧で地平へ溶かす）
  const tc = document.createElement('canvas'); tc.width = 256; tc.height = 512; const x = tc.getContext('2d'); x.fillStyle = '#2a2d3e'; x.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 2600; i++) { const v = 30 + Math.random() * 40; x.fillStyle = `rgb(${v},${v + 2},${v + 12})`; x.fillRect(Math.random() * 256, Math.random() * 512, 1.5, 1.5); }
  x.fillStyle = 'rgba(235,232,220,.78)'; x.fillRect(124, 0, 8, 220); x.fillStyle = 'rgba(235,232,220,.55)'; x.fillRect(6, 0, 5, 512); x.fillRect(245, 0, 5, 512);
  const tex = new T.CanvasTexture(tc); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(1, 30); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  const road = new T.Mesh(new T.PlaneGeometry(10, 300), new T.MeshBasicMaterial({ map: tex })); road.rotation.x = -Math.PI / 2; road.position.z = 140; scene.add(road);
  const gnd = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshBasicMaterial({ color: 0x121428 })); gnd.rotation.x = -Math.PI / 2; gnd.position.set(0, -0.02, 150); scene.add(gnd);
  scene.fog = new T.Fog(A[2].clone(), 30, 190);
  // 遠くの灯：道の両脇の柱の灯が手前へ流れてくる（街は無いが、走っている事が分かる）
  const N = 48, lamp = new T.InstancedMesh(new T.SphereGeometry(0.16, 8, 6), new T.MeshBasicMaterial({ color: 0xffe2b0, fog: true }), N), m4 = new T.Matrix4(), lz = [];
  for (let i = 0; i < N; i++) lz.push(i * 6); scene.add(lamp);
  // 主人公：遊びで焼いた後ろ姿の絵（同じ服・刀・板）を、道の上の板に貼る。足元を道に合わせ、少し揺らす
  let hero = null; if (o.hero) { const img = new Image(); img.onload = () => { const ht = new T.Texture(img); ht.colorSpace = T.SRGBColorSpace; ht.needsUpdate = true; const asp = img.width / img.height, H = o.heroH || 2.95, y0 = o.heroY0 != null ? o.heroY0 : -0.62;
      hero = new T.Mesh(new T.PlaneGeometry(H * asp, H), new T.MeshBasicMaterial({ map: ht, transparent: true, depthWrite: false })); hero.geometry.translate(0, H / 2 + y0, 0); hero.geometry.rotateY(Math.PI); hero.position.set(0, 0, 0);   /* 板の表をカメラ（後ろ）へ向ける。左右は遊びの画と同じ */ scene.add(hero); S.log.push({ hero: 'shown' }); }; img.onerror = () => S.log.push({ hero: 'error' }); img.src = o.hero; } else S.log.push({ hero: 'none' });
  const R = { r, scene, cam, t: 0, dur: o.dur || 6, on: true, raf: 0, skyU, heroM: () => hero };
  R.st = performance.now(); const loop = (now) => { if (!R.on) return; const dt = Math.min(0.05, (now - (R.last || now)) / 1000); R.last = now; R.t += dt; const k = Math.min(1, (performance.now() - R.st) / 1000 / R.dur), e = 1 - (1 - k) * (1 - k);   // 早めに移り始め、次の景の時刻へ寄せて終える
    skyU.cTop.value.copy(A[0]).lerp(B[0], e); skyU.cMid.value.copy(A[1]).lerp(B[1], e); skyU.cLow.value.copy(A[2]).lerp(B[2], e); scene.fog.color.copy(skyU.cLow.value);
    const sp = 14; tex.offset.y -= sp * dt / 10;   // 道の絵 1 枚＝10m
    for (let i = 0; i < N; i++) { lz[i] -= sp * dt; if (lz[i] < -6) lz[i] += N * 6; const side = i % 2 ? 1 : -1; m4.makeTranslation(side * 6.2, 4.2, lz[i]); lamp.setMatrixAt(i, m4); } lamp.instanceMatrix.needsUpdate = true;
    if (hero) { hero.position.x = Math.sin(R.t * 0.9) * 0.35; hero.position.y = Math.abs(Math.sin(R.t * 5.2)) * 0.03; hero.rotation.z = -Math.sin(R.t * 0.9) * 0.05; }
    cam.position.x = Math.sin(R.t * 0.9 - 0.4) * 0.2;
    r.render(scene, cam); R.raf = requestAnimationFrame(loop); };
  R.raf = requestAnimationFrame(loop);
  R.stop = () => { R.on = false; cancelAnimationFrame(R.raf); try { r.dispose(); const x = r.getContext().getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) { /* */ } };
  return R; };

// ── 入れ替え ──
S.leave = (o) => { if (S.busy) return false; S.busy = true; S.t0 = performance.now(); const from = o.from || stageOf(S.cur.src) || '1', to = o.to || stageOf(o.url) || from;
  const still = $('still'); still.style.zIndex = '3'; if (o.still) { still.src = o.still; still.style.transition = 'none'; still.style.opacity = '1'; }
  try { history.replaceState(null, '', 'shell.html' + (new URL(o.url, location.href).search || '')); } catch (e) { /* */ }
  audioPrep(); audioOn();
  threeP().then(() => { const road = $('road'); road.style.zIndex = '2'; S.road = roadMake({ from, to, hero: o.hero, heroH: o.heroH, heroY0: o.heroY0, dur: o.dur });
    road.style.opacity = '1';
    requestAnimationFrame(() => { dropFrame(S.cur); S.cur = null; S.log.push({ dropped: +((performance.now() - S.t0) / 1000).toFixed(2) });   // 前の文脈を捨ててから次を作る
      requestAnimationFrame(() => { still.style.transition = ''; still.style.opacity = '0'; setTimeout(() => { still.removeAttribute('src'); still.style.zIndex = '0'; }, 700); });   // 写しは 1 枚。溶けたら捨てる
      S.next = mkFrame(o.url, true); S.waitT = setTimeout(() => S.ready(), 45000); }); })
    .catch(() => { dropFrame(S.cur); S.cur = null; S.next = mkFrame(o.url, false); S.busy = false; });   // 道が描けない時は、ふつうに入れ替える
  return true; };
S.ready = () => { if (!S.next || !S.busy) return; clearTimeout(S.waitT); const f = S.next; S.next = null; S.log.push({ ready: +((performance.now() - S.t0) / 1000).toFixed(2) });
  f.classList.remove('wait'); audioOff();
  // 溶け終えてから道を捨てる。道は先に一番下へ下げて見えなくする（文脈を捨てた canvas は白く出る）
  setTimeout(() => { const road = $('road'); road.style.transition = 'none'; road.style.opacity = '0'; road.style.zIndex = '0'; if (S.road) { S.road.stop(); S.road = null; } requestAnimationFrame(() => { road.style.transition = ''; f.style.zIndex = '1'; });
    S.cur = f; S.busy = false; S.log.push({ swapped: +((performance.now() - S.t0) / 1000).toFixed(2) }); }, 900); };
S.frame = () => S.cur || S.next;
// 道の three は、最初の遊びが立ち上がった後に後ろで読む（最初の入れ替えで待たない）
setTimeout(() => { threeP().catch(() => {}); audioPrep(); }, 12000);
