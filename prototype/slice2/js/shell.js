// shell.js（P2、docs/128 §9）：殻のページの中身。遊び（index.html）を iframe で抱え、ステージ・ホームの行き来を iframe の入れ替えで行う（読み直しの代わり）。
//   流れ（B2＝順に、docs/128 §8）：遊びが KZShell.leave(o) を呼ぶ
//     → 遊びの最後の画（o.still）を一番上に置く（切れ目が見えない）→ 殻の描き手（海沿いの道、§10）と主人公（遊びで焼いた走りのコマ o.bake）を下で走らせ始める
//     → 前の iframe の WebGL の文脈を捨てて外す（GPU の峰を 1 ステージ分に保つ）→ 最後の画を 0.6 秒で道へ溶かす
//     → 次の iframe を隠して読み込む → 遊びが KZShell.ready() を呼んだら 0.8 秒で溶かして入れ替え、殻の描き手の文脈を捨てる。
//   空は前の時刻（o.from）から次の時刻（o.to）へ、読み込みの見込みの秒（8.7 秒、docs/128 §8.2）をかけて移る。走りの音（roll.mp3）は殻が鳴らす。
//   道の描き手の three は、最初の入れ替えの前に後ろで読み込む（起動の邪魔をしない）。
const Q = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
const S = { cur: null, next: null, road: null, busy: false, t0: 0, log: [], audio: null };
window.KZShell = S;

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

// ── 殻の描き手（docs/128 §10：街の外れの海沿いの道） ──
//   右に海と水平線（遠くに岬と街の灯）、ガードレール。左に歩道と電柱・電線（手前へ流れ過ぎる＝速さが一番伝わる）。道に中央線は引かない（街の道）。
//   色は時刻ごとの組（空・海・陸・日）を、前のステージから次のステージへ移す。人物は遊びで焼いた走りの 16 コマ（#hero、2D で画面の上に描く）
const PAL = {   // 空（上・中・地平）、海（手前・沖）、陸（土手・歩道）、日の色と高さ、遠くの灯の強さ
  1: { sky: ['#3d7fdc', '#86b8ec', '#e4f1f8'], sea: ['#2a6cae', '#8cbde4'], land: ['#5b7258', '#a7a9b4'], sun: ['#fff6dc', 0.55], lights: 0.0, ink: '#2a3348', road: '#8e9ab4', cloud: ['#ffffff', '#b9c8e4'] },
  2: { sky: ['#3b3a78', '#c27383', '#f6b47c'], sea: ['#3a3466', '#d08a7c'], land: ['#4a3b4e', '#8a7478'], sun: ['#ffcf8a', 0.06], lights: 0.5, ink: '#2b2238', road: '#a08a92', cloud: ['#ffd2a6', '#8a5a7a'] },
  3: { sky: ['#161a48', '#4f4580', '#c88c90'], sea: ['#1c1d44', '#6a5a84'], land: ['#2c2840', '#56506a'], sun: ['#f0b6a0', -0.04], lights: 0.85, ink: '#17152a', road: '#5e5a74', cloud: ['#c99aa6', '#3a3060'] },
  4: { sky: ['#090d1b', '#17203a', '#33405c'], sea: ['#0b1020', '#27324a'], land: ['#1a1f2c', '#38405a'], sun: ['#9fb4d8', -0.2], lights: 1.0, ink: '#0b0d16', road: '#3a4258', cloud: ['#4a5672', '#141a2c'] },
  5: { sky: ['#232a60', '#7f70a6', '#f2b998'], sea: ['#2a2c5c', '#c49a9c'], land: ['#3a3650', '#7a7086'], sun: ['#ffd2a8', 0.0], lights: 0.6, ink: '#1e1a34', road: '#7a7290', cloud: ['#f6c8b0', '#5a4e86'] },
  ring: { sky: ['#0e0b22', '#211c45', '#4a3c6e'], sea: ['#100d26', '#3a3060'], land: ['#1c1830', '#3c3652'], sun: ['#c9b0ff', -0.1], lights: 0.9, ink: '#0f0c1e', road: '#403a58', cloud: ['#5a4a86', '#1a1430'] } };
const SKY = Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, v.sky]));
let THREE = null; const threeP = () => THREE ? Promise.resolve(THREE) : import('three').then((m) => (THREE = m));
const roadMake = (o) => { const T = THREE, cv = $('road'), dpr = Math.min(2, window.devicePixelRatio || 1), SP = 14;
  const r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, powerPreference: 'high-performance' }); r.setPixelRatio(dpr); r.setSize(innerWidth, innerHeight, false); r.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(54, innerWidth / innerHeight, 0.1, 900); cam.position.set(0.4, 2.7, -5); cam.lookAt(0.9, 1.4, 12);
  const A = PAL[o.from] || PAL[1], B = PAL[o.to] || PAL[1], C = (h) => new T.Color(h);
  const U = { uT: { value: 0 }, uK: { value: 0 }, sTop: { value: C(A.sky[0]) }, sMid: { value: C(A.sky[1]) }, sLow: { value: C(A.sky[2]) }, sTop2: { value: C(B.sky[0]) }, sMid2: { value: C(B.sky[1]) }, sLow2: { value: C(B.sky[2]) },
    seaN: { value: C(A.sea[0]) }, seaF: { value: C(A.sea[1]) }, seaN2: { value: C(B.sea[0]) }, seaF2: { value: C(B.sea[1]) }, sunC: { value: C(A.sun[0]) }, sunC2: { value: C(B.sun[0]) }, sunH: { value: A.sun[1] }, sunH2: { value: B.sun[1] }, fogC: { value: new T.Color() } };
  const mixC = (a, b, k) => a.clone().lerp(b, k);
  // 空：上・中・地平を高さで混ぜる。日の円と光の暈（日の高さが地平より下なら、地平の光の帯だけ）
  const sky = new T.Mesh(new T.SphereGeometry(700, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 sTop,sMid,sLow,sTop2,sMid2,sLow2,sunC,sunC2; uniform float uK,sunH,sunH2; varying vec3 vP;
      void main(){ vec3 t = mix(sTop,sTop2,uK), m = mix(sMid,sMid2,uK), l = mix(sLow,sLow2,uK), sc = mix(sunC,sunC2,uK); float sh = mix(sunH,sunH2,uK), h = vP.y;
        vec3 c = h > 0.06 ? mix(m, t, smoothstep(0.06, 0.55, h)) : mix(l, m, smoothstep(-0.01, 0.06, h));
        vec3 sd = normalize(vec3(0.62, sh, 0.78)); float d = max(dot(vP, sd), 0.0); c += sc * (pow(d, 900.0) * 1.6 + pow(d, 24.0) * 0.32) * step(-0.02, sh);
        c += l * 0.22 * exp(-abs(h - 0.01) * 50.0); gl_FragColor = vec4(c, 1.0); }` }));
  sky.rotation.y = Math.PI; scene.add(sky);   // 球の継ぎ目を後ろへ（前に向くと空に縦の細い線が出た）
  // 海：手前の色から沖の色へ。日の方角に光の筋、波のきらめき（手前へ流れる）
  const sea = new T.Mesh(new T.PlaneGeometry(1400, 1400, 1, 1), new T.ShaderMaterial({ uniforms: U, depthWrite: true,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 seaN,seaF,seaN2,seaF2,sunC,sunC2,sLow,sLow2; uniform float uK,uT,sunH,sunH2; varying vec3 vW;
      void main(){ float dist = length(vW.xz - vec2(0.0, -5.0)); float f = smoothstep(10.0, 420.0, dist); vec3 c = mix(mix(seaN,seaN2,uK), mix(seaF,seaF2,uK), f);
        float z = vW.z + uT * ${SP.toFixed(1)}; float w = sin(vW.x * 0.55 + z * 0.21 + uT * 1.3) * sin(vW.x * 0.13 - z * 0.47 - uT * 0.9); float gl = smoothstep(0.86, 0.99, w) * (1.0 - f * 0.7);
        float sh = mix(sunH,sunH2,uK); vec2 sdir = normalize(vec2(0.62, 0.78)); float ang = dot(normalize(vW.xz - vec2(0.0,-5.0)), sdir); float path = smoothstep(0.985, 1.0, ang) * step(-0.02, sh);
        c += mix(sunC,sunC2,uK) * (gl * 0.35 + path * (0.25 + gl * 0.8)); c = mix(c, mix(sLow,sLow2,uK), smoothstep(250.0, 650.0, dist) * 0.85); gl_FragColor = vec4(c, 1.0); }` }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(0, -1.4, 200); scene.add(sea);
  // 道：アスファルトの粒と継ぎ目・補修の跡（中央線は無い）。両の端に細い白の縁線（擦れて薄い）。左に歩道の縁石と歩道
  const tc = document.createElement('canvas'); tc.width = 256; tc.height = 512; const x = tc.getContext('2d'); x.fillStyle = '#9a9aa2'; x.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 4200; i++) { const v = 120 + Math.random() * 70; x.fillStyle = `rgba(${v},${v},${v + 4},.55)`; x.fillRect(Math.random() * 256, Math.random() * 512, 1.6, 1.6); }
  for (let i = 0; i < 5; i++) { x.fillStyle = 'rgba(40,44,60,.10)'; const w = 20 + Math.random() * 60; x.fillRect(Math.random() * (256 - w), Math.random() * 480, w, 10 + Math.random() * 40); }   // 補修の跡
  x.fillStyle = 'rgba(22,24,32,.5)'; x.fillRect(0, 300, 256, 3);   // 継ぎ目
  x.fillStyle = 'rgba(225,222,212,.42)'; x.fillRect(4, 0, 4, 512); x.fillRect(248, 0, 4, 512);
  const tex = new T.CanvasTexture(tc); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(1, 24); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  const roadM = new T.MeshBasicMaterial({ map: tex, color: C(A.road) }); const road = new T.Mesh(new T.PlaneGeometry(7, 480), roadM); road.rotation.x = -Math.PI / 2; road.position.set(0, 0, 230); scene.add(road);
  const walkM = new T.MeshBasicMaterial({ color: C(A.land[1]) }); const walk = new T.Mesh(new T.PlaneGeometry(2.2, 480), walkM); walk.rotation.x = -Math.PI / 2; walk.position.set(-4.6, 0.15, 230); scene.add(walk);
  const curbM = new T.MeshBasicMaterial({ color: 0x9a9aa6 }); const curb = new T.Mesh(new T.BoxGeometry(0.18, 0.16, 480), curbM); curb.position.set(-3.55, 0.08, 230); scene.add(curb);
  // 陸の側の土手（左の奥へ上がる斜面）と、海の側の護岸（道から海へ落ちる壁）
  // 陸（画面の右＝世界の -x）：歩道の外の平らな地面（海を覆う）と、奥の低い山並みの影（道に沿って長い。霧で遠くは空へ溶ける）
  const bankM = new T.MeshBasicMaterial({ color: C(A.land[0]) }); const bank = new T.Mesh(new T.PlaneGeometry(300, 900), bankM); bank.rotation.x = -Math.PI / 2; bank.position.set(-155.7, 0.1, 400); scene.add(bank);
  const hillM = new T.MeshBasicMaterial({ color: C(A.land[0]).multiplyScalar(0.8), fog: true, side: T.DoubleSide }); { const sh = new T.Shape(); sh.moveTo(0, 0); const n = 180; for (let i = 0; i <= n; i++) { const u = i / n; sh.lineTo(u * 900, 10 + 6 * Math.sin(u * 9.0) + 3 * Math.sin(u * 21.0 + 1.3) + 1.2 * Math.sin(u * 47.0)); } sh.lineTo(900, 0); sh.lineTo(0, 0);
    const hill = new T.Mesh(new T.ShapeGeometry(sh), hillM); hill.rotation.y = -Math.PI / 2; hill.position.set(-38, 0, -50); scene.add(hill); }
  const wallM = new T.MeshBasicMaterial({ color: C(A.land[1]).multiplyScalar(0.7) }); const wall = new T.Mesh(new T.PlaneGeometry(480, 1.5), wallM); wall.rotation.y = -Math.PI / 2; wall.position.set(4.3, -0.7, 230); scene.add(wall);
  // 流れる物：電柱と電線（30m ごと）、ガードレールの支柱（2.5m ごと）。同じ形の繰り返しを、繰り返しの長さで巻き戻す＝継ぎ目なく流れる
  const inkM = new T.MeshBasicMaterial({ color: C(A.ink) }), wireM = new T.LineBasicMaterial({ color: C(A.ink) }), railM = new T.MeshBasicMaterial({ color: 0xdedfe6 }), postM = new T.MeshBasicMaterial({ color: 0xb9bac6 });
  const SPAN = 30, NS = 10, poles = new T.Group(); scene.add(poles);
  for (let k = 0; k < NS; k++) { const z = k * SPAN, pz = new T.Mesh(new T.CylinderGeometry(0.13, 0.17, 9.5, 8), inkM); pz.position.set(-5.4, 4.75, z); poles.add(pz);
    const arm = new T.Mesh(new T.BoxGeometry(2.2, 0.12, 0.12), inkM); arm.position.set(-5.0, 8.7, z); poles.add(arm); const arm2 = new T.Mesh(new T.BoxGeometry(1.4, 0.1, 0.1), inkM); arm2.position.set(-5.2, 7.8, z); poles.add(arm2);
    const tr = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.9, 10), inkM); tr.position.set(-5.75, 6.6, z); if (k % 3 === 0) poles.add(tr);   // 柱上の変圧器（3 本に 1 つ）
    for (const [wx, wy, sag] of [[-6.0, 8.78, 0.55], [-5.0, 8.78, 0.6], [-4.05, 8.78, 0.55], [-5.7, 7.86, 0.7], [-4.7, 7.86, 0.75]]) { const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(new T.Vector3(wx, wy - sag * 4 * u * (1 - u), z + u * SPAN)); } poles.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), wireM)); } }
  const PST = 2.5, NP = 120, rail = new T.Group(); scene.add(rail);
  for (let k = 0; k < NP; k++) { const pz = new T.Mesh(new T.BoxGeometry(0.1, 0.75, 0.1), postM); pz.position.set(3.95, 0.38, k * PST); rail.add(pz); }
  for (const y of [0.62, 0.38]) { const b = new T.Mesh(new T.BoxGeometry(0.06, 0.18, 480), railM); b.position.set(3.9, y, 230); scene.add(b); }
  // 遠く：右の沖の岬の影と、湾の向こうの街の灯（時刻で強さが変わる）、水平線の船の灯
  const headM = new T.MeshBasicMaterial({ color: C(A.land[0]).multiplyScalar(0.55), fog: true, side: T.DoubleSide }); { const sh = new T.Shape(); sh.moveTo(0, 0); const n = 40; for (let i = 0; i <= n; i++) { const u = i / n; sh.lineTo(u * 420, 14 * Math.sin(u * 3.0) * (1 - u) + 6 * Math.sin(u * 13) * (1 - u) + 3); } sh.lineTo(420, 0); sh.lineTo(0, 0);
    const head = new T.Mesh(new T.ShapeGeometry(sh), headM); head.position.set(80, -1.4, 520); head.rotation.y = Math.PI * 0.92; scene.add(head); }
  const NL = 220, lg = new T.BufferGeometry(), lp = new Float32Array(NL * 3); for (let i = 0; i < NL; i++) { const u = Math.random(); lp[i * 3] = 60 + u * 380; lp[i * 3 + 1] = -1.2 + Math.random() * (2 + 8 * (1 - u)); lp[i * 3 + 2] = 470 + Math.random() * 60 - u * 120; } lg.setAttribute('position', new T.BufferAttribute(lp, 3));
  const lightsM = new T.PointsMaterial({ color: 0xffd9a0, size: 2.2, sizeAttenuation: false, transparent: true, opacity: A.lights, depthWrite: false }); scene.add(new T.Points(lg, lightsM));
  // 電柱の影：日の側から道を斜めに横切る細い帯（電柱と一緒に流れる）。夜は出さない
  const shM = new T.MeshBasicMaterial({ color: 0x101428, transparent: true, opacity: 0.0, depthWrite: false }); for (let k = 0; k < NS; k++) { const sg = new T.PlaneGeometry(0.42, 13); sg.rotateX(-Math.PI / 2); const sm = new T.Mesh(sg, shM); sm.rotation.y = 1.05; sm.position.set(0.4, 0.02, k * SPAN + 3.0); poles.add(sm);   /* 地面に寝かせてから向きを回す（x と z の回転を一度に掛けると、立ってしまった） */ }
  // 雲：やわらかい積雲の絵（描いた円の重なり、下を陰に）を遠くに板で置き、ゆっくり流す。色は時刻の組で塗る
  const cloudTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); const blobs = []; for (let i = 0; i < 26; i++) blobs.push([60 + Math.random() * 390, 120 + Math.random() * 70 - Math.abs(i - 13) * 3, 30 + Math.random() * 55]);
    for (const [bx, by, br] of blobs) { const gr = g.createRadialGradient(bx, by - br * 0.3, br * 0.2, bx, by, br); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.88, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill(); }
    const id = g.getImageData(0, 0, 512, 256), d = id.data; for (let y = 0; y < 256; y++) for (let xx = 0; xx < 512; xx++) { const i = (y * 512 + xx) * 4, k = Math.min(1, Math.max(0, (y - 110) / 110)); d[i] = d[i + 1] = d[i + 2] = Math.round(255 * (1 - 0.55 * k)); } g.putImageData(id, 0, 0);   // 下ほど陰（色は板の材質で掛ける）
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })();
  const cloudM = new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { map: { value: cloudTex }, cHi: { value: C(A.cloud[0]) }, cLo: { value: C(A.cloud[1]) } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D map; uniform vec3 cHi, cLo; varying vec2 vU; void main(){ vec4 t = texture2D(map, vU); vec3 c = mix(cLo, cHi, t.r); gl_FragColor = vec4(c, t.a * 0.95); }' });
  const clouds = new T.Group(); scene.add(clouds); { const rnd = ((a) => () => (a = (a * 16807) % 2147483647) / 2147483647)(7); for (let i = 0; i < 11; i++) { const far = rnd(), w = 50 + rnd() * 150 * (0.5 + far), m = new T.Mesh(new T.PlaneGeometry(w, w * (0.38 + rnd() * 0.2)), cloudM); m.rotation.y = Math.PI; m.position.set(-320 + rnd() * 640, 18 + far * 60 + rnd() * 50, 260 + far * 400); clouds.add(m); } }   // 大きさ・高さ・遠さを散らす（決まった種で毎回同じ空）
  scene.fog = new T.Fog(C(A.sky[2]), 60, 620);
  const R = { r, scene, cam, t: 0, dur: o.dur || 5.5, on: true, raf: 0, U, sky, clouds };
  R.st = performance.now(); const loop = (now) => { if (!R.on) return; const dt = Math.min(0.05, (now - (R.last || now)) / 1000); R.last = now; R.t += dt; const k = Math.min(1, (performance.now() - R.st) / 1000 / R.dur), e = k * k * (3 - 2 * k);   // 時刻は実の秒で。始めは前の時刻のまま（最後の画から溶ける間）
    U.uK.value = e; U.uT.value = R.t; scene.fog.color.copy(C(A.sky[2]).lerp(C(B.sky[2]), e));
    walkM.color.copy(C(A.land[1]).lerp(C(B.land[1]), e)); bankM.color.copy(C(A.land[0]).lerp(C(B.land[0]), e)); hillM.color.copy(bankM.color).multiplyScalar(0.8); wallM.color.copy(walkM.color).multiplyScalar(0.7); headM.color.copy(bankM.color).multiplyScalar(0.55);
    inkM.color.copy(C(A.ink).lerp(C(B.ink), e)); wireM.color.copy(inkM.color); lightsM.opacity = A.lights + (B.lights - A.lights) * e; roadM.color.copy(C(A.road).lerp(C(B.road), e));
    cloudM.uniforms.cHi.value.copy(C(A.cloud[0]).lerp(C(B.cloud[0]), e)); cloudM.uniforms.cLo.value.copy(C(A.cloud[1]).lerp(C(B.cloud[1]), e)); clouds.position.x = R.t * 1.2;
    shM.opacity = 0.32 * Math.max(0, 1 - (A.lights + (B.lights - A.lights) * e) * 1.6);
    const d = R.t * SP; tex.offset.y = -d / 20; poles.position.z = -(d % SPAN); rail.position.z = -(d % PST);
    cam.position.x = 0.4 + Math.sin(R.t * 0.8) * 0.12; cam.position.y = 2.7 + Math.sin(R.t * 5.1) * 0.015;
    r.render(scene, cam); R.raf = requestAnimationFrame(loop); };
  R.raf = requestAnimationFrame(loop);
  R.stop = () => { R.on = false; cancelAnimationFrame(R.raf); try { r.dispose(); const x2 = r.getContext().getExtension('WEBGL_lose_context'); if (x2) x2.loseContext(); } catch (e2) { /* */ } };
  return R; };
// ── 主人公（遊びで焼いた走りの 16 コマ。画面の上に 2D で描く）：最後の画の中の位置と大きさから始め、0.9 秒で道の既定の所（真ん中の下寄り）へ寄せる ──
const heroMake = (o) => { const cv = $('hero'), dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high';
  const at = o.atlas, n = o.n || 16, cw = o.cw || 256, ch = o.ch || 512, body = 1.75 / (o.h || 2.95), feet = (-(o.y0 != null ? o.y0 : -0.62)) / (o.h || 2.95);   // 1 コマの中で、体の高さの割合・足元の下からの割合
  const r0 = o.rect || { cx: 0.5, top: 0.48, bot: 0.8 }, r1 = { cx: 0.47, top: 0.555, bot: 0.86 };
  const H = { on: true, t: 0, raf: 0 }; const loop = (now) => { if (!H.on) return; const dt = Math.min(0.05, (now - (H.last || now)) / 1000); H.last = now; H.t += dt;
    const u = Math.min(1, H.t / 0.9), e = u * u * (3 - 2 * u), cx = r0.cx + (r1.cx - r0.cx) * e, top = r0.top + (r1.top - r0.top) * e, bot = r0.bot + (r1.bot - r0.bot) * e;
    const fh = (bot - top) / body * cv.height, fw = fh * cw / ch, fx = cx * cv.width - fw / 2 + Math.sin(H.t * 0.8) * 0.012 * cv.width, fy = bot * cv.height + feet * fh - fh;
    x.clearRect(0, 0, cv.width, cv.height); const i = Math.floor(H.t * 12) % n;
    x.fillStyle = 'rgba(10,10,24,.28)'; x.beginPath(); x.ellipse(fx + fw / 2, bot * cv.height + fh * 0.005, fw * 0.28, fh * 0.025, 0, 0, Math.PI * 2); x.fill();   // 足元の影
    if (at) x.drawImage(at, i * cw, 0, cw, ch, fx, fy, fw, fh);
    H.raf = requestAnimationFrame(loop); };
  H.raf = requestAnimationFrame(loop); cv.style.opacity = '1';
  H.stop = () => { H.on = false; cancelAnimationFrame(H.raf); cv.style.opacity = '0'; setTimeout(() => { x.clearRect(0, 0, cv.width, cv.height); cv.width = cv.height = 1; }, 900); };
  return H; };

// ── 入れ替え ──
S.leave = (o) => { if (S.busy) return false; S.busy = true; S.t0 = performance.now(); const from = o.from || stageOf(S.cur.src) || '1', to = o.to || stageOf(o.url) || from;
  const still = $('still'); still.style.zIndex = '3'; if (o.still) { still.src = o.still; still.style.transition = 'none'; still.style.opacity = '1'; }
  try { history.replaceState(null, '', 'shell.html' + (new URL(o.url, location.href).search || '')); } catch (e) { /* */ }
  audioPrep(); audioOn();
  // 焼いた走りのコマは、前の iframe を外す前に殻の canvas へ写す（前の文書の物を持ち続けない）
  let atlas = null; if (o.bake && o.bake.canvas) { try { atlas = document.createElement('canvas'); atlas.width = o.bake.canvas.width; atlas.height = o.bake.canvas.height; atlas.getContext('2d').drawImage(o.bake.canvas, 0, 0); } catch (e) { atlas = null; } }
  S.log.push({ hero: atlas ? 'baked' : 'none' });
  threeP().then(() => { const road = $('road'); road.style.zIndex = '2'; $('hero').style.zIndex = '2'; S.road = roadMake({ from, to, dur: o.dur });
    S.hero = heroMake({ atlas, n: o.bake && o.bake.n, cw: o.bake && o.bake.cw, ch: o.bake && o.bake.ch, h: o.bake && o.bake.h, y0: o.bake && o.bake.y0, rect: o.bake && o.bake.rect });
    road.style.opacity = '1'; $('vig').style.opacity = '1';
    requestAnimationFrame(() => { dropFrame(S.cur); S.cur = null; S.log.push({ dropped: +((performance.now() - S.t0) / 1000).toFixed(2) });   // 前の文脈を捨ててから次を作る
      requestAnimationFrame(() => { still.style.transition = ''; still.style.opacity = '0'; setTimeout(() => { still.removeAttribute('src'); still.style.zIndex = '0'; }, 700); });   // 写しは 1 枚。溶けたら捨てる
      S.next = mkFrame(o.url, true); S.waitT = setTimeout(() => S.ready(), 45000); }); })
    .catch(() => { dropFrame(S.cur); S.cur = null; S.next = mkFrame(o.url, false); S.busy = false; });   // 道が描けない時は、ふつうに入れ替える
  return true; };
S.ready = () => { if (!S.next || !S.busy) return; clearTimeout(S.waitT); const f = S.next; S.next = null; S.log.push({ ready: +((performance.now() - S.t0) / 1000).toFixed(2) });
  f.style.visibility = 'visible'; f.style.opacity = '0'; f.classList.remove('wait'); requestAnimationFrame(() => { f.style.opacity = ''; }); audioOff();   // 見せてから透明度を上げる（visibility は移り変わらない）
  // 溶け終えてから道を捨てる。道は先に一番下へ下げて見えなくする（文脈を捨てた canvas は白く出る）
  setTimeout(() => { const road = $('road'); road.style.transition = 'none'; road.style.opacity = '0'; road.style.zIndex = '0'; if (S.road) { S.road.stop(); S.road = null; } if (S.hero) { S.hero.stop(); S.hero = null; } $('vig').style.opacity = '0'; requestAnimationFrame(() => { road.style.transition = ''; f.style.zIndex = '1'; });
    S.cur = f; S.busy = false; S.log.push({ swapped: +((performance.now() - S.t0) / 1000).toFixed(2) }); }, 900); };
S.frame = () => S.cur || S.next;
// 道の three は、最初の遊びが立ち上がった後に後ろで読む（最初の入れ替えで待たない）
setTimeout(() => { threeP().catch(() => {}); audioPrep(); }, 12000);
