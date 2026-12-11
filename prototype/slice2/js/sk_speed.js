// sk_speed.js：速さの質感（docs/121。質感 A の持ち分）。ambient.js から呼ばれる（毎コマ）。共有のファイルへは R.sk の値と R.bus の出来事だけでつなぐ。
//   切り替え：URL の ?sk= に層の名前を並べると、その層を切る（例 ?sk=accel,wind。?sk=all で全部）。開発者モード（js/dev.js の欄）にも同じ切り替えを出す。
//   層（この回）：
//     accel  加速・減速の画：流速の変わり目（次の相手へ滑り出す・段が上がる・止めで落ちる）で、画角が広がり／狭まり、カメラがわずかに遅れる。一定の速さでは 0 に戻る＝「差」だけに付く。
//            画角の足しは cam.js が R.sk.fovAdd を読む 1 行。カメラの遅れはここで、cam.js が置いた後に視線の向きへ少し引く。画面の揺れの設定（標準／弱め／なし）に従う。
//     wake   車輪の跡：板の後ろの車輪から、濡れた路面では水のしぶき、乾いた路面では薄い土ぼこりが上がり、路面に落ちて後ろへ流れる。流速が速いほど量が増え、跡が長くなる。
//            主人公と相手の両方。跳んでいる間は出ない。点の描画 1 回・三角形 0。風の線ではなく粒（オーナーの禁止：風の線を残す演出）。
//   音は作らない（docs/121 §4.1：音はコードで合成しない）。流速（R.roll.v）と流速の変わり（R.sk.a）、鳥の飛び立ち（'sk:flush'）は出してあるので、音の実装の担当が録音の素材で鳴らす。
//   臨場の層（flush）は sk_presence.js。
//   公開の口：R.sk.on(名前)・R.sk.set(名前, 入り切り)・R.sk.fovAdd（度）・R.sk.a（流速の変わり m/秒²、なました値）・R.sk.row()（測り用）
import * as THREE from 'three';
import { NOON, STAGE, STAGE2, STAGE3, STAGE4, STAGE5, U } from './mat.js';
import { TR_ON, GLSL_TERRAIN } from './terrain.js';   // 高低差のある面（S6・S7）：粒も地面の高さへ上げる（上げないと屋根・石段の下に埋もれて見えなかった。docs/142 §16）

const R = window.RIDE = window.RIDE || {};
const SK = R.sk = R.sk || {};
const Q = R.query || new URLSearchParams(location.search);
SK.LAYERS = SK.LAYERS || [];
// 切る層の名の集まりは、他の部隊（質感 B・C）と同じ口を使う：R.skCut（Set）・R.skOff(名)＝切ってあるか（sk_heavy.js の skInit と同じ形。先に読まれた方が作る）
SK.offs = R.skCut || (R.skCut = new Set(String(Q.get('sk') || '').split(',').map((s) => s.trim()).filter(Boolean)));
if (!R.skOff) R.skOff = (n) => SK.offs.has('all') || SK.offs.has(n);
SK.on = (n) => !SK.offs.has(n) && !SK.offs.has('all');
SK.set = (n, on) => { if (on) { SK.offs.delete(n); SK.offs.delete('all'); } else SK.offs.add(n); if (R.bus) R.bus.emit('sk:set', { name: n, on: !!on }); };
SK.reg = (name, label, kind) => { if (!SK.LAYERS.some((l) => l.name === name)) SK.LAYERS.push({ name, label, kind }); };
SK.reg('accel', '加速・減速で画角とカメラが動く', '速さ');
SK.reg('wake', '車輪のしぶき・土ぼこり', '速さ');
SK.reg('band', '路面を横切る影の帯（電柱・欄干・提灯の列の影）', '速さ');
SK.reg('shade', '陰の中の路面の明暗（継ぎ目・標示・蓋・水たまりの映り）を上げる', '速さ');
SK.reg('bits', '路面の落ち葉・紙が流れ、板の近くで舞い上がる', '速さ');
SK.fovAdd = 0; SK.a = 0; SK.lag = 0;

// 開発者モードの欄（dev.js が操作盤を作る時に R.devExt を順に呼ぶ）
(R.devExt = R.devExt || []).push(({ sec, line, el, root }) => {
  sec('質感の層（速さ・臨場。?sk= と同じ）');
  const r = line(), bs = {};
  const draw = () => { for (const l of SK.LAYERS) bs[l.name].textContent = (SK.on(l.name) ? '入 ' : '切 ') + l.name; };
  for (const l of SK.LAYERS) { const b = el('button', 'b', l.name, () => { SK.set(l.name, !SK.on(l.name)); draw(); }); b.title = l.kind + '：' + l.label; bs[l.name] = b; r.appendChild(b); }
  const info = el('pre'); info.textContent = SK.LAYERS.map((l) => `${l.name}（${l.kind}）：${l.label}`).join('\n'); root.appendChild(info); draw();
});

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// 点の合成：色は足し（濡れたしぶき）と重ね（土ぼこり）を同じ描画で。画面の alpha は書かない（後処理の空の抜けを壊さない。ambient.js と同じ）
const MIX = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true, depthWrite: false };

export function makeSkSpeed(A, ride) {
  const L = () => window.__slice || {};
  const S = { t: 0, vPrev: null, aRaw: 0, fov: 0, lag: 0, stat: { wake: 0, emit: 0 } };
  // ── 車輪の跡（wake）──
  // 路面の濡れ（0＝乾き、1＝雨）。S2 は打ち水と水たまりの通り、S3 は河川敷の土
  const wetOf = () => (STAGE4 ? 1 : STAGE5 ? clamp((R.s5 && isFinite(R.s5.rain) ? R.s5.rain : 1) * 0.8 + 0.2, 0.2, 1) : STAGE2 ? 0.45 : 0);
  const COLW = STAGE4 ? [0.80, 0.86, 0.95] : STAGE5 ? [0.46, 0.55, 0.68] : STAGE2 ? [0.95, 0.62, 0.42] : [0.7, 0.7, 0.7];   // しぶき（足し）：その場の灯りの色
  const COLD = NOON ? [0.80, 0.78, 0.72] : STAGE4 ? [0.78, 0.82, 0.92] : STAGE5 ? [0.52, 0.60, 0.72] : STAGE3 ? [0.52, 0.44, 0.46] : STAGE2 ? [0.62, 0.44, 0.38] : [0.55, 0.52, 0.55];   // 土ぼこり（重ね）
  // SP（docs/142 §16）：乾いた路面の土ぼこりは段で濃く（S2・S6・S7 の止め絵で段が読めなかった）。S6＝石畳の砂ぼこり（夕日を拾う砂色）、S7＝瓦のこすれ（月明かりの灰青の粉）。色は段の仕組みが入っている時だけ（?spd=0 では前の色）
  const DUSTK = STAGE4 || STAGE5 ? 0 : STAGE === '6' || STAGE === '7' ? 3.2 : 1.8, COLD_SP = STAGE === '6' ? [0.92, 0.76, 0.60] : STAGE === '7' ? [0.58, 0.62, 0.74] : null;
  const BRW = STAGE4 ? 2.2 : STAGE5 ? 0.9 : 0.4, SZW = STAGE4 ? 1.6 : STAGE5 ? 1.2 : 1;   // しぶきの明るさ：灯りの多い夜の街で 1、暗い防波堤・夕の打ち水は控える
  // 路面の細かい物（bits、docs/121 A-2）：落ち葉・紙・貝のかけらが路面に散っていて、路面と同じ速さで流れる＝見下ろしの画でも、画を横切る物の数（縁の頻度）が増える。
  //   乗り手の板が 0.55m より近くを通ると、舞い上がって横へ散る（自分の行為に世界が応える）。しぶきと同じ点の描画に入れる＝描く回数は増えない
  const NG = STAGE4 || STAGE5 ? 26 : 48, GWIN = 50, GBACK = 9;
  // 色はその場の路面と光に沈む色（枯れ葉の茶・濡れた暗い緑）。明るさは路面より少し上まで（A-2 の黄緑は紙吹雪・ゴミに見えた＝統括の判定。docs/121 A-3）
  const COLG = NOON ? [[0.36, 0.26, 0.13], [0.18, 0.26, 0.11]] : STAGE2 ? [[0.38, 0.26, 0.17], [0.30, 0.16, 0.11]] : STAGE3 ? [[0.26, 0.20, 0.11], [0.16, 0.18, 0.10]] : STAGE4 ? [[0.24, 0.26, 0.31], [0.28, 0.23, 0.13]] : STAGE5 ? [[0.28, 0.31, 0.35], [0.19, 0.21, 0.25]] : [[0.24, 0.18, 0.10], [0.14, 0.15, 0.08]];
  const N = 208 + NG, pos = new Float32Array(N * 3), dat = new Float32Array(N * 4), P = [];   // dat：x 大きさ（m）、y 濃さ、z 種（0 しぶき 1 土ぼこり）、w 予備
  for (let i = 0; i < N; i++) P.push({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 1, size: 0.03, kind: 0, gr: false });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aD', new THREE.BufferAttribute(dat, 4));
  const uRes = { value: new THREE.Vector2(390, 844) };
  const m = new THREE.ShaderMaterial(Object.assign({ uniforms: { uRes, uW: { value: new THREE.Color(...COLW) }, uD: { value: new THREE.Color(...COLD) }, uG1: { value: new THREE.Color(...COLG[0]) }, uG2: { value: new THREE.Color(...COLG[1]) }, uLeaf: { value: STAGE2 || STAGE5 ? 0 : 1 }, ...(TR_ON && window.RIDE.terrain ? window.RIDE.terrain.uniforms : {}) },
    vertexShader: GLSL_TERRAIN + "attribute vec4 aD; uniform vec2 uRes; varying vec4 vD; void main(){" + (TR_ON ? " vec4 wp = modelMatrix * vec4(position, 1.0); wp.y += terrH(wp.z) - uTerrP.w; vec4 mv = viewMatrix * wp;" : " vec4 mv = modelViewMatrix * vec4(position, 1.0);") + " gl_Position = projectionMatrix * mv; float px = aD.x * uRes.y / max(0.5, -mv.z) * projectionMatrix[1][1] * 0.5; gl_PointSize = aD.y < 0.004 ? 0.0 : clamp(px, 1.5, aD.z > 1.5 ? 20.0 : aD.z > 0.5 ? 34.0 : (4.5 * " + (STAGE4 ? '1.5' : '1.0') + ")); vD = aD; vD.y *= smoothstep(3.0, 5.5, -mv.z); }",   // カメラから 3〜5.5m より近い粒は消す（寄った画で人物の前に大きく写り、隠れ率を上げた。docs/121 A-4）
    fragmentShader: `uniform vec3 uW, uD, uG1, uG2; uniform float uLeaf; varying vec4 vD; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r2 = dot(q, q); if (r2 > 1.0) discard;
      if (vD.z > 1.5) { float c = cos(fract(vD.w) * 37.0), sn = sin(fract(vD.w) * 37.0); vec2 r = vec2(c * q.x - sn * q.y, (sn * q.x + c * q.y) * 2.3); float w = 0.95 * pow(max(0.0, 1.0 - abs(r.x)), 0.75); float a = (uLeaf > 0.5 ? smoothstep(w, w * 0.6, abs(r.y)) * step(abs(r.x), 0.98) : smoothstep(1.0, 0.7, max(abs(r.x), abs(r.y) * 0.8))) * vD.y; if (a < 0.02) discard;   /* 葉：両端の尖った形と中の筋。紙・貝：角のある片（A-3 の後の直し。点の描画のまま形だけ変えた） */
        float rib = uLeaf > 0.5 ? 1.0 - 0.3 * smoothstep(0.12, 0.03, abs(r.y)) : 1.0; vec3 col = rib * mix(uG1, uG2, step(0.5, fract(floor(vD.w) * 0.37 + 0.2))) * (0.8 + 0.4 * fract(floor(vD.w) * 0.61)) * (vD.x > 0.16 ? 1.35 : 1.0);   /* 舞っている間（大きさで見分ける）は光を拾って明るい */ gl_FragColor = vec4(col * a, a); return; }   // 路面の細かい物：平たい小さな片
      if (vD.z < 0.5) { float a = exp(-r2 * 2.6) * vD.y; gl_FragColor = vec4(uW * a, 0.0); }                     // しぶき：小さな明るい粒（足し）
      else { float a = exp(-r2 * 3.2) * (1.0 - r2) * vD.y; gl_FragColor = vec4(uD * a, a); } }`,                       // 土ぼこり：柔らかい薄い塊（重ね。色は掛けてある）
  }, MIX));
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 14; pts.name = 'sk_wake'; A.group.add(pts);
  let cur = NG, sd = 12091; const rnd = (a, b) => a + ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296) * (b - a);   // 自前の乱数（撮り直しで同じ画になる。模擬の乱数は触らない）
  const spawn = (x, z, v, wet, k) => { const p = P[cur]; cur = cur + 1 >= N ? NG : cur + 1; p.on = true; p.age = 0; p.gr = false; p.nq = false; p.x = x + rnd(-0.07, 0.07); p.y = 0.04; p.z = z + rnd(-0.05, 0.1);
    if (rnd(0, 1) < wet * 0.7) { p.kind = 0; p.vx = rnd(-1.1, 1.1); p.vy = rnd(0.6, 2.3) + 0.1 * v; p.vz = v * rnd(0.2, 0.85); p.life = rnd(0.3, 0.6); p.size = rnd(0.022, 0.045) * k * SZW; p.a = rnd(0.5, 1.1) * BRW * (1 + 0.8 * tierK()); }   // SP：しぶきは段で明るく（夜の雨で量だけでは読めなかった）   // しぶきの粒（小さく多く。大きいと玉に見えた＝撮って確認）
    else { const mist = wet > 0.3, sp = !!R.spdOn && !mist; p.kind = 1; p.f3 = sp; if (sp) p.x += rnd(-0.23, 0.23); p.vx = sp ? rnd(-1.1, 1.1) : rnd(-0.4, 0.4);   /* SP（docs/142 §24）：乾いた土ぼこりは横へ広く散る（真後ろのカメラで縦一列の点線に見えた） */ p.vy = rnd(0.2, 0.6) * (mist ? 1.4 : 1); p.vz = v * rnd(0.45, 0.8); p.life = p.f3 ? rnd(0.3, 0.55) : rnd(0.45, 0.8); p.size = (mist ? rnd(0.20, 0.34) : rnd(0.10, 0.18)) * k; p.a = (mist ? rnd(0.08, 0.14) * (STAGE4 ? 1.2 : 1) : rnd(0.09, 0.15) * (STAGE3 ? 0.45 : 1)) * (1 + DUSTK * tierK()); }   /* S3 の暗い路面では、土ぼこりが薄い丸の列に見えた（A-5 の撮りで確認）＝半分以下に */   // 水煙／土ぼこり（乾いた路面は薄く、粒を多く重ねて塊に見せない）
    S.stat.emit++; };
  // 風の刀（叢雲、jfx.js）の口：刃の向きへ土ぼこりの塊を吹き上げる（色の付いた線の代わりに、風に動かされる物で風を見せる。統括 2026-12-11）。x・y・z は乗り物の座標
  SK.puff = (x, y, z, dx, dz, n, sp) => { for (let i = 0; i < n; i++) { const p = P[cur]; cur = cur + 1 >= N ? NG : cur + 1; const s = sp * rnd(0.45, 1.1);
    p.on = true; p.age = 0; p.gr = false; p.nq = true; p.kind = 1; p.x = x + rnd(-0.25, 0.25); p.y = y + rnd(0.0, 0.25); p.z = z + rnd(-0.25, 0.25); p.vx = dx * s + rnd(-0.6, 0.6); p.vy = rnd(0.4, 1.4); p.vz = dz * s + rnd(-0.6, 0.6);
    p.life = rnd(0.6, 1.0); p.size = rnd(0.3, 0.55); p.a = rnd(0.42, 0.6); S.stat.emit++; } };
  const acc = { h: 0, e: 0 };
  let dustSet = false; const tierK = () => { const sp = R.spdUi && R.spdUi.sway; if (sp && !dustSet && COLD_SP) { dustSet = true; m.uniforms.uD.value.setRGB(...COLD_SP); } return sp ? sp() : 0; };   // SP（docs/142 §13）：速さの段（0〜1）。しぶき・土ぼこりと舞う落ち葉を段で増やす。?spd=0 では 0＝前と同じ
  // 大きい瞬間（斬り・とどめ・崩し切り・居合切り）の後の 1.5 秒は、しぶきを 1/4 に、葉は舞い上げない（その間は刃の光が主役。隠れ率の上限を守る。docs/121 A-4）
  if (R.bus) R.bus.on('k', (e) => { if (e && (e.type === 'cut' || e.type === 'issen' || e.type === 'kuzushi' || e.type === 'iaigiri' || e.type === 'deflected' || e.type === 'hit' || e.type === 'parry' || e.type === 'perfect')) S.quiet = Math.max(S.quiet || 0, e.type === 'parry' || e.type === 'perfect' || e.type === 'hit' || e.type === 'deflected' ? 0.6 : 1.5); if (!/skq/.test(Q.get('off') || '')) S.qk = Math.min(S.qk === undefined ? 1 : S.qk, 0.3); });   /* 出来事のコマで、飛んでいる粒をすぐ 0.3 倍に（なじませると +1 コマ目にまだ 0.024 残った） */   /* 弾き・弾かれ・被弾の後も 0.6 秒（刃と刃の光が主役の間） */
  const emitFor = (c, key, v, rdt, wet, k) => {   // c＝人物（root＝乗り物の座標の位置、ext.jy＝跳びの高さ、ext.by＝板の向き）
    if (!c || !c.root || !c.root.visible || c.disposed) return; const X = c.ext || {}, air = (X.jy || 0) > 0.04 || !!X.flip; if (air || v < 1.5) return;
    const rate = (wet > 0.3 ? 30 + 58 * wet : 26) * Math.pow(v / 7, 1.6) * k * (1 + 0.12 * clamp(S.aRaw, 0, 9)) * (S.quiet > 0 ? 0.25 : 1) * (1 + 2.2 * tierK());   // 加速の間は多く上がる（蹴り出し・段が上がった瞬間）   // 1 秒あたりの粒。速いほど多い
    acc[key] += rate * rdt;   // 出る所は板の下（車輪のあたり）。飛ぶ向きは板の向きに依らず、路面の流れる向き（後ろ）
    if (R.spdOn) { let n = Math.floor(acc[key]); acc[key] -= n; const fr = n; n = 0; for (let i = 0; i < fr; i++) if (rnd(0, 1) < 0.72) n += rnd(0, 1) < 0.4 ? 2 : 1;   /* SP（docs/142 §24）：出す間隔をそろえない（溜めて 1 ずつ出すと等間隔の点線になった）。平均はほぼ同じ（0.72×1.4≈1） */
      for (let i = 0; i < n; i++) spawn(c.root.position.x + rnd(-0.12, 0.12), c.root.position.z + rnd(-0.1, 0.45), v, wet, (key === 'h' ? 1 : 0.9) * (1 + 0.7 * tierK())); return; }
    while (acc[key] >= 1) { acc[key] -= 1; spawn(c.root.position.x + rnd(-0.12, 0.12), c.root.position.z + rnd(0, 0.3), v, wet, (key === 'h' ? 1 : 0.9) * (1 + 0.7 * tierK())); } };
  // 路面の細かい物の毎コマ：路面と一緒に後ろへ流し、後ろへ抜けたら先へ置き直す。乗り手の板の近くでは舞い上げる
  let bitsInit = false;
  // 置き場：風で溜まる所＝道の端（中央から 3.6〜5.3m）に 55%、路面の継ぎ目の上に 45%（継ぎ目は路面の絵と同じ式 R.roadSeams。世界の z ＝乗り物の z ＋ ride.position.z）
  const PILE = [];   // 4 枚ずつの溜まり：同じ所に寄せて置く＝板が通ると、まとまって舞い上がる
  const place = (p, z, i) => {   /* z＝null なら今の溜まりの所へ、数なら新しい溜まりを z に作る */ const pi = i >> 2; p.y = 0.015; p.air = false; p.size = rnd(0.09, 0.15); p.w = Math.floor(rnd(0, 100)) + rnd(0, 1); p.vx = p.vy = p.vz = 0;
    if (z !== null) { let cx = (rnd(0, 1) < 0.5 ? -1 : 1) * rnd(3.6, 5.3), cz = z;
      if (rnd(0, 1) < 0.5 && R.roadSeams) { const rz = ride.position.z, sm = R.roadSeams(z + rz - 1.2, z + rz + 1.2); if (sm.length) { const q = sm[0]; cz = q.z - rz; cx = rnd(Math.max(-4.8, q.x0), Math.min(4.8, q.x1)); PILE[pi] = { x: cx, z: cz, seam: true }; } }
      if (!PILE[pi] || PILE[pi].z !== cz) PILE[pi] = { x: cx, z: cz, seam: false }; }
    const c = PILE[pi]; p.x = c.x + rnd(-0.45, 0.45); p.z = c.z + (c.seam ? rnd(-0.07, 0.07) : rnd(-0.4, 0.4)); };
  const riders = () => { const Ls = L(), out = [], h = R.hero || Ls.hero, e = Ls.enemy; for (const c of [h, e]) if (c && c.root && c.root.visible && !c.disposed && !((c.ext && c.ext.jy) > 0.04)) out.push(c.root.position); return out; };
  const bitsStep = (rdt, v, gz) => {
    const on = SK.on('bits'), Ls = L(), hero = R.hero || Ls.hero; S.stat.bits = 0; S.stat.kick = S.stat.kick || 0;
    if (!on || !hero) { for (let i = 0; i < NG; i++) dat[i * 4 + 1] = 0; return; }
    const hz = hero.root.position.z, paused = R.state && R.state.paused, rs = paused ? [] : riders();
    if (!bitsInit) { bitsInit = true; for (let i = 0; i < NG; i++) { const p = P[i]; p.on = true; p.kind = 2; place(p, (i & 3) === 0 ? hz + GBACK - rnd(0, GWIN) : null, i); } }
    if (!paused) for (const c of PILE) if (c) c.z += v * rdt;   // 溜まりの中心も路面と一緒に流れる
    for (let i = 0; i < NG; i++) { const p = P[i], k3 = i * 3, k4 = i * 4;
      if (!paused) {
        if (p.air) { p.vy -= 4.2 * rdt; p.vx *= 1 - Math.min(1, rdt * 1.2); p.vz += (v - p.vz) * Math.min(1, rdt * 1.8); p.x += (p.vx + Math.sin(p.w * 40) * 0.6) * rdt; p.y += p.vy * rdt; p.z += p.vz * rdt; p.w = Math.floor(p.w) + ((p.w % 1) + rdt * 0.9) % 1;   /* 軽い物：ゆっくり落ち、回りながら横へ揺れる */ if (p.y <= 0.015) { p.y = 0.015; p.air = false; } }
        else { p.z += v * rdt; for (const r of rs) { const dx = p.x - r.x, dz = p.z - r.z; if (!(S.quiet > 0) && dz > -0.35 && dz < 0.8 && Math.abs(dx) < 0.95 + 0.9 * tierK()) { p.air = true; p.vx = (dx >= 0 ? 1 : -1) * rnd(1.4, 3.4) * (1 + 0.4 * tierK()); p.vy = rnd(2.2, 4.2) * (1 + 0.3 * tierK()); p.vz = v * rnd(0.2, 0.55); S.stat.kick++; break; }   /* 板の 0.95m より近くで舞い上がる（A-3：こちらを主役に。高さ 0.6〜2m） */ } }
        if (p.z > hz + GBACK) place(p, !PILE[i >> 2] || PILE[i >> 2].z > hz - 20 ? hz + GBACK - GWIN + rnd(0, 3) : null, i); }   /* 溜まりの 1 枚目が後ろへ抜けたら溜まりごと先へ。残りは同じ溜まりへ */
      pos[k3] = p.x; pos[k3 + 1] = p.y; pos[k3 + 2] = p.z - gz; dat[k4] = p.size * (p.air ? 1.9 : 1); dat[k4 + 1] = 0.9 * clamp((p.z - (hz + GBACK - GWIN)) / 6, 0, 1); dat[k4 + 2] = 2; dat[k4 + 3] = p.w; S.stat.bits++; } };
  const wakeStep = (rdt, v, on) => {
    const Ls = L(), gz = A.group.position.z; let n = 0;
    if (on && rdt > 0 && !(R.state && R.state.paused)) { const wet = wetOf(), S0 = R.combat && R.combat.sim && R.combat.sim(), md = S0 ? S0.mode : '';
      if (md !== 'title' && md !== 'defeat') { emitFor(R.hero || Ls.hero, 'h', v, rdt, wet, 1); const en = Ls.enemy; if (en && md !== 'victory' && md !== 'falling') emitFor(en, 'e', v, rdt, wet, 1); } }
    bitsStep(rdt, v, gz); S.qk = S.qk === undefined ? 1 : S.qk + ((S.quiet > 0 && !/skq/.test(Q.get('off') || '') ? 0.3 : 1) - S.qk) * (1 - Math.exp(-rdt / 0.04)); const qk = S.qk;   // 大きい瞬間の後は、もう飛んでいる粒も 0.3 倍まで薄める（0.1 秒でなじむ。斬り以外のコマで舞い物が 0.022〜0.029 あった。docs/121 A-6）
    for (let i = NG; i < N; i++) { const p = P[i], k3 = i * 3, k4 = i * 4; if (!p.on) { dat[k4 + 1] = 0; continue; }
      p.age += rdt; if (p.age >= p.life) { p.on = false; dat[k4 + 1] = 0; continue; }
      const u = p.age / p.life; let a;
      if (p.kind === 0) { if (!p.gr) { p.vy -= 9.8 * rdt; p.x += p.vx * rdt; p.y += p.vy * rdt; p.z += p.vz * rdt; if (p.y <= 0.02) { p.y = 0.02; p.gr = true; p.life = Math.min(p.life, p.age + 0.16); } } else p.z += v * rdt;   // 落ちた粒は路面と一緒に後ろへ
        a = p.a * (1 - u * u); }
      else { const kd = 1 - Math.exp(-rdt * 5); p.vz += (v * 0.9 - p.vz) * kd; p.vx *= 1 - kd * 0.6; p.vy *= 1 - kd * 0.5; p.x += p.vx * rdt; p.y += p.vy * rdt; p.z += p.vz * rdt; a = p.a * Math.min(1, u * 8) * (1 - u) * (1 - u) * (p.f3 ? 1 - u : 1); }   // SP：早く薄れる（(1−u)³。画の下端まで残らない）
      pos[k3] = p.x; pos[k3 + 1] = p.y; pos[k3 + 2] = p.z - gz; dat[k4] = p.kind ? p.size * (1 + 1.6 * u) : p.size; dat[k4 + 1] = a * (p.nq ? 1 : qk); dat[k4 + 2] = p.kind; n++; }
    g.attributes.position.needsUpdate = g.attributes.aD.needsUpdate = true; pts.visible = n > 0 || S.stat.bits > 0; S.stat.wake = n; };

  // ── 加速・減速の画（accel）──
  const _d = new THREE.Vector3();
  const accelStep = (rdt, v) => {
    const Ls = L(), cam = Ls.cam, camera = Ls.camera, S0 = R.combat && R.combat.sim && R.combat.sim(), md = S0 ? S0.mode : 'title';
    if (S.vPrev === null) S.vPrev = v; const aRaw = rdt > 0 ? (v - S.vPrev) / rdt : 0; S.vPrev = v;
    S.aRaw += (clamp(aRaw, -30, 30) - S.aRaw) * (1 - Math.exp(-rdt / 0.14)); SK.a = S.aRaw;
    const mot = cam && cam.motK ? cam.motK('shake') : 1, red = R.cfg && R.cfg.motion && R.cfg.motion.reduce ? 0 : 1;
    // どの画で効かせるか：次の相手へ滑り出す画（主人公の後ろから。相手の望遠＝cam.arr の間は触らない）は強く、戦いの間は弱く。決めの画（cine）・寄せの画・タイトル・負けでは 0
    const chase = md === 'arrive' && cam && !cam.arr,   /* 勝った後の画（cine）のまま滑り出す間も含む */ fight = !!S0 && !['title', 'intro', 'arrive', 'victory', 'falling', 'defeat'].includes(md) && cam && !cam.cine;
    const w = !SK.on('accel') || !cam ? 0 : (chase ? 1 : 0) * (0.4 + 0.6 * mot) * red;
    const a = clamp(S.aRaw, -5, 9); let tf = w * (a > 0 ? 1.25 * a : 0.7 * a); let tl = w > 0 ? clamp(a, 0, 9) * (chase ? 0.075 : 0.04) * w : 0;   // 加速 +9 で画角 +11°（追う画）。戦いの間は 0（A-1 で段が上がる 0.3 秒に +3° を入れたが、並べないと分からず、統括の判定で外した。docs/121 A-2）
    let xo = null; if (SK.ext) { const x = SK.ext(rdt, md, mot * red); if (x) { xo = x.off || null; if (x.mute) { tf *= 1 - x.mute; tl *= 1 - x.mute; } tf += x.fov; tl += x.lag; } }   /* mute：SP の寄りの間は加速の層を止める（開きと寄りが打ち消し合った） */   // SP（docs/142、js/speed_ui.js）の口：段が上がる拍・風乗り・段が下がる時の画角とカメラの遅れを足す
    // 画が切り替わったコマ（元の画角が 1 コマで 5° より大きく跳んだ＝カット）は、その場で 0 に落として新しい画に足しを残さない（cam.js はこのコマを前の足しのまま置いているので、ここで引く）
    if (camera) { const base = camera.fov - S.fov; if (S.baseFov !== undefined && Math.abs(base - S.baseFov) > 5 && S.fov !== 0) { camera.fov = base; camera.updateProjectionMatrix(); S.fov = 0; S.lag = 0; } S.baseFov = base; }
    if (S.wasChase && !chase && cam && (cam.arr || cam.cine)) { S.fov = 0; S.lag = 0; } S.wasChase = chase;   // 相手の望遠の画・決めの画へ切り替わったコマで 0 に（他の担当の画に足しを残さない）
    S.fov += (tf - S.fov) * (1 - Math.exp(-rdt / (Math.abs(tf) > Math.abs(S.fov) ? 0.09 : 0.42)));   // 開く時は速く、戻る時はゆっくり＝追い付く感じ
    S.lag += (tl - S.lag) * (1 - Math.exp(-rdt / (Math.abs(tl) > Math.abs(S.lag) ? 0.12 : 0.5)));
    if (Math.abs(S.fov) < 1e-3) S.fov = 0; if (Math.abs(S.lag) < 1e-4) S.lag = 0;
    SK.fovAdd = S.fov; SK.lag = S.lag;
    if (xo && camera) { camera.position.x += xo[0]; camera.position.y += xo[1]; camera.position.z += xo[2]; camera.updateMatrixWorld(true); }   // SP：主人公へ向かう線の上を寄る（主人公の画の位置は変わらず大きくなる）
    if (S.lag !== 0 && camera) {   /* SP：負＝視線の向きへ寄る（speed_ui.js の上がる拍） */ camera.getWorldDirection(_d); camera.position.addScaledVector(_d, -S.lag); camera.updateMatrixWorld(true); }   // cam.js が置いた後に、視線の向きへ少し引く（主人公が一瞬前へ出る）
  };

  // 影の帯（band）：昼のステージだけ。[濃さ, 間隔 m, 幅 m, 斜め]。S3＝欄干の柱と電柱、S2＝幟と提灯、S1＝提灯の列。夜（S4・S5）は日の影が無いので 0
  const BAND = STAGE3 ? [-0.45, 2.8, 0.62, 0.45] : STAGE2 ? [-0.35, 4.2, 0.65, -0.3] : NOON ? [0.14, 5.0, 0.5, 0.25] : [0, 4, 0.5, 0];   // 夕（S2・S3）は陰った路面に差す光の帯、昼（S1）は日向に落ちる影の帯
  // 帯の毎コマ：(1) 宵で消す＝夕の進み（U.uEve 0→1。S2・S3 は戦いの時間で宵へ進む）が 0.45〜0.85 の間に光の帯を 0 へ（日が沈めば差す光は無い）。
  //   (2) 予兆から打ちの間（模擬の mode が attack で、まだ決着していない）は、相手の位置を中心に半径 1.5m で帯を 50% まで和らげる。0.15 秒でなじませ、済んだら戻す
  const _e = new THREE.Vector3(); let tellK = 0;
  const bandStep = (rdt) => { if (!U.uSkBand) return;
    const eve = U.uEve ? U.uEve.value : 0, sun = BAND[0] < 0 ? 1 - clamp((eve - 0.45) / 0.4, 0, 1) : 1;
    U.uSkBand.value.set(SK.on('band') ? BAND[0] * sun : 0, BAND[1], BAND[2], BAND[3]); S.stat.band = +(U.uSkBand.value.x).toFixed(3);
    if (U.uSkCon) U.uSkCon.value = SK.on('shade') ? (STAGE3 ? 1.5 : STAGE2 ? 1 : NOON ? 0.6 : 0) : 0;   // 陰の路面の明暗（夜は 0＝影の地図が無い）
    const S0 = R.combat && R.combat.sim && R.combat.sim(), a = S0 && S0.action, on = !!(S0 && S0.mode === 'attack' && a && !a.resolved), en = L().enemy;
    tellK += ((on ? 1 : 0) - tellK) * (1 - Math.exp(-rdt / 0.05)); if (tellK < 1e-3) tellK = 0;   // 時定数 0.05 秒＝0.15 秒で 95%
    if (en && en.root && U.uSkTell) { en.root.getWorldPosition(_e); U.uSkTell.value.set(_e.x, _e.z, 1.5, tellK); } S.stat.tellK = +tellK.toFixed(2); };
  const api = {
    update(rdt) { bandStep(rdt);
      S.t += rdt; if (S.quiet > 0) S.quiet -= rdt; const v = R.roll && isFinite(R.roll.v) ? R.roll.v : 0; accelStep(rdt, v); wakeStep(rdt, v, SK.on('wake')); },
    setRes(w, h) { uRes.value.set(w, h); },
  };
  SK.row = () => ({ a: +S.aRaw.toFixed(2), fovAdd: +S.fov.toFixed(2), lag: +S.lag.toFixed(3), wake: S.stat.wake, band: S.stat.band, tellK: S.stat.tellK, bits: S.stat.bits, kick: S.stat.kick, birds: SK.birdStat ? SK.birdStat() : null });
  SK.speed = S;
  return api;
}
