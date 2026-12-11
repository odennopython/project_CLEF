// 3戦目の区画：雨の夜（prototype/lab/js/night.js の写し。docs/74 §8 → 縦切りへ docs/75 §14）。夕方と同じ街の形を使い、光・空・材質・小物だけを置き換える。
// 縦切りで変えた所：(1) 区画の切り替えで入る・出る（enter／leave：夕方の uniform を覚えて戻す）、(2) 繰り返す区間（offsets）の灯りから選ぶ・軒先の滴も区間へ折り返す、(3) 映り込みの描画では効果と舞い物を描かない、(4) dispose
// 基準：『言の葉の庭』の雨、『天気の子』の雨の都会の夜（ネオンと濡れた路面）、『秒速5センチメートル』の夜の踏切と街灯
import * as THREE from 'three';
import { U, NL, GLSL_SKY, outageAt } from './mat.js';
import { Pair, JP } from './paint.js';

// ---- ネオンと電飾の袖看板（夜だけの絵。1024×512＝約2.8MB） ----
export const NEON = { W: 1024, H: 512, cells: [], dark: { x: 900, y: 8, w: 116, h: 496 } };
const SIGNS = [
  { t: 'スナック', t2: '雫', kind: 'neon', c: '#ff4fa8', col: [1.0, 0.22, 0.58] },
  { t: 'あまやどり', t2: 'BAR', kind: 'neon', c: '#3ff0ff', col: [0.18, 0.85, 1.0] },
  { t: 'カラオケ', kind: 'box', bg: '#f7f3ea', fg: '#d8262e', col: [1.0, 0.86, 0.80] },
  { t: '喫茶', t2: '時雨', kind: 'neon', c: '#ffa040', col: [1.0, 0.52, 0.18] },
  { t: 'ラーメン', kind: 'box', bg: '#ffd84a', fg: '#c0201c', col: [1.0, 0.80, 0.30] },
  { t: 'コインランドリー', kind: 'box', bg: '#eaf4ff', fg: '#1f5fbf', col: [0.75, 0.88, 1.0] },
  { t: '麻雀', t2: '東風', kind: 'neon', c: '#5dff8a', col: [0.30, 1.0, 0.48] },
];
export const LAMP = { k: 1 };   // 街灯の強さの倍率（殻の道で夜から朝へ移る時に main.js が下げる。docs/128 §15）
export function makeNeon() {
  const P = new Pair(NEON.W, NEON.H), g = P.a, e = P.e, wm = 0.6, hm = 2.2;
  NEON.cells.length = 0;
  SIGNS.forEach((s, i) => {
    const x = i * 128, cell = { x, y: 0, w: 128, h: 512, col: s.col }; NEON.cells.push(cell);
    P.cell(x, 0, 128, 512, wm, hm); const n = [...s.t].length;
    if (s.kind === 'box') {   // 内照式の箱看板：面全体が光る、文字は少し暗い
      g.fillStyle = '#2a2a30'; g.fillRect(0, 0, wm, hm); g.fillStyle = s.bg; g.fillRect(0.04, 0.04, wm - 0.08, hm - 0.08);
      e.fillStyle = 'rgba(255,255,255,0.82)'; e.fillRect(0.04, 0.04, wm - 0.08, hm - 0.08);
      const fs = Math.min(0.42, (hm - 0.2) / n); g.font = `800 ${fs}px ${JP}`; e.font = g.font; g.textAlign = e.textAlign = 'center'; g.textBaseline = e.textBaseline = 'middle';
      [...s.t].forEach((ch, k) => { const y = 0.1 + (hm - 0.2) * (k + 0.5) / n; g.fillStyle = s.fg; g.fillText(ch, wm / 2, y); e.fillStyle = 'rgba(80,80,80,1)'; e.fillText(ch, wm / 2, y); });
      // 汚れと雨の筋（新品に見せない）
      for (let k = 0; k < 14; k++) { const sx = 0.05 + ((k * 0.37) % 1) * (wm - 0.1); g.fillStyle = 'rgba(40,30,30,0.10)'; g.fillRect(sx, 0.04, 0.012, hm * (0.2 + ((k * 0.61) % 1) * 0.6)); }
    } else {   // ネオン管：暗い板に、色のにじみ＋白に近い芯
      g.fillStyle = '#17121c'; g.fillRect(0, 0, wm, hm); g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 0.01; g.strokeRect(0.02, 0.02, wm - 0.04, hm - 0.04);
      const tube = (draw, lw) => {
        for (const [ctx, glowC, coreC, blur] of [[g, s.c, '#fff4fa', 22], [e, 'rgba(200,200,200,1)', '#ffffff', 26]]) {
          ctx.save(); ctx.shadowColor = glowC; ctx.shadowBlur = blur; ctx.strokeStyle = glowC; ctx.lineWidth = lw * 2.2; ctx.lineJoin = 'round'; draw(ctx, 'stroke'); ctx.restore();
          ctx.save(); ctx.strokeStyle = coreC; ctx.lineWidth = lw; draw(ctx, 'stroke'); ctx.restore(); }
      };
      tube((ctx) => { ctx.strokeRect(0.07, 0.07, wm - 0.14, hm - 0.14); }, 0.012);
      const top = s.t2 ? hm * 0.70 : hm - 0.25, fs = Math.min(0.36, (top - 0.2) / n);
      tube((ctx) => { ctx.font = `700 ${fs}px ${JP}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; [...s.t].forEach((ch, k) => ctx.strokeText(ch, wm / 2, 0.18 + (top - 0.2) * (k + 0.5) / n)); }, 0.014);
      if (s.t2) { const n2 = [...s.t2].length, f2 = Math.min(0.36, 0.5 / Math.max(1, n2 * 0.6)); tube((ctx) => { ctx.font = `800 ${n2 > 1 ? f2 * 0.8 : 0.36}px ${JP}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeText(s.t2, wm / 2, hm * 0.84); }, 0.016); }
    }
  });
  P.cell(NEON.dark.x, 0, 124, 512, 0.6, 2.2); g.fillStyle = '#222128'; g.fillRect(0, 0, 0.6, 2.2);
  P.end(); const t = P.texture(); return t;
}

// ---- 灯りの色・半径・霧の中の光の量 ----
const KIND = {
  lamp: (i) => (i % 3 === 1 ? { c: [1.0, 0.58, 0.25], k: 30 } : { c: [0.78, 0.94, 1.0], k: 30 }),   // 街灯：水銀灯〜LED の白緑と、古いナトリウムの橙を混ぜる
  vend: () => ({ c: [0.80, 0.92, 1.0], k: 4.0, R: 5, s: 0.22 }),
  shop: () => ({ c: [1.0, 0.70, 0.42], k: 6, R: 7, s: 0.2 }),
  izakaya: () => ({ c: [1.0, 0.36, 0.20], k: 8, R: 6, s: 0.4 }),
  clinic: () => ({ c: [0.62, 0.95, 0.90], k: 2.5, R: 5, s: 0.15 }),
  cross: () => ({ c: [1.0, 0.07, 0.04], k: 6, R: 5, s: 0.7 }),
  signal: () => ({ c: [1.0, 0.07, 0.04], k: 9, R: 8, s: 0.5 }),
  walk: () => ({ c: [1.0, 0.10, 0.06], k: 4, R: 4, s: 0.8 }),
  neon: (i, L) => ({ c: L.col, k: 7, R: 5, s: 0.7 }),
  work: () => ({ c: [0.86, 0.94, 1.0], k: 6, R: 9, s: 0.3 }),    // ステージ4：工事灯（白い投光器。停電しても残る）
  amber: () => ({ c: [1.0, 0.52, 0.10], k: 4, R: 6, s: 0.5 }),   // ステージ4：警告灯・回転灯の橙
};

export function setupNight({ renderer, scene, world, offsets, hide, mirrorPre, mirrorPost }) {
  // 光と空気（夜）：直射は無し（雨雲）。陰は藍、下からは濡れた路面の照り返し、道の先の方角は街明かりの桃。夕方の値は覚えておき、出る時に戻す
  const KEYS = ['uSunCol', 'uSkyCol', 'uGndCol', 'uWarmCol', 'uFogDen', 'uEmis', 'uShadowOn', 'uWind'], saved = {};
  const enterU = () => { for (const k of KEYS) saved[k] = U[k].value.clone ? U[k].value.clone() : U[k].value;
    U.uSunCol.value.setRGB(0, 0, 0); U.uSkyCol.value.setRGB(0.022, 0.031, 0.088); U.uGndCol.value.setRGB(0.040, 0.028, 0.045); U.uWarmCol.value.setRGB(0.070, 0.028, 0.050);
    U.uFogDen.value = 0.0056; U.uEmis.value = 2.7; U.uShadowOn.value = 0; U.uWind.value.set(0.5, 0.2); };
  const leaveU = () => { for (const k of KEYS) { if (!(k in saved)) continue; if (U[k].value.copy) U[k].value.copy(saved[k]); else U[k].value = saved[k]; } };

  const all = world.lights.map((L, i) => { const d = KIND[L.kind](i, L); const lamp = L.kind === 'lamp';
    return { keep: !!L.keep, p: new THREE.Vector3(...L.p), R: lamp ? -17 : d.R, c: new THREE.Vector3(...d.c).multiplyScalar(d.k), s: lamp ? 0.55 : d.s, w: d.k * (lamp ? 2.0 : 1.0) }; });

  // ---- 雨の粒（1回の描画）：カメラの前の箱の中で降る筋＋軒先の滴。近くの灯りに照らされ、逆光ほど光る ----
  const NR = 3400, drips = [];   // 縦切り：5200→3400（三角形の予算。雨の箱は人物の前後だけなので密度は見た目で確かめた。docs/75 §14）
  { const rr = (() => { let a = 4711; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();
    for (const L of world.lots) { if (L.zc < -165 || L.zc > 30) continue; const out = (d) => L.xs - L.side * d, n = 4 + ((rr() * 4) | 0);
      for (let k = 0; k < n; k++) drips.push([out(0.42), L.h - 0.12, L.zc + (rr() - 0.5) * (L.w - 0.6)]);
      if (L.kind === 'shop') for (let k = 0; k < 5; k++) drips.push([out(1.32), 2.46, L.zc + (rr() - 0.5) * (L.w - 1.4)]); }
    for (const pl of world.poles) if (!pl.small) drips.push([pl.x + 0.8, 8.7, pl.z], [pl.x - 0.7, 7.8, pl.z]);   // 電柱の腕木から
  }
  const NT = NR + drips.length, seed = new Float32Array(NT * 16), corner = new Float32Array(NT * 8), anchor = new Float32Array(NT * 16), idx = new Uint32Array(NT * 6);
  { let a = 99; const r = () => (a = (a * 48271) % 2147483647) / 2147483647;
    for (let i = 0; i < NT; i++) { const s = [r(), r(), r(), r()], an = i < NR ? [0, 0, 0, 0] : [...drips[i - NR], 1];
      for (let k = 0; k < 4; k++) { seed.set(s, (i * 4 + k) * 4); anchor.set(an, (i * 4 + k) * 4); corner.set([k & 1 ? 1 : -1, k >> 1], (i * 4 + k) * 2); }
      idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6); } }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NT * 12), 3)); rg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4)); rg.setAttribute('aCorner', new THREE.BufferAttribute(corner, 2)); rg.setAttribute('aAnchor', new THREE.BufferAttribute(anchor, 4)); rg.setIndex(new THREE.BufferAttribute(idx, 1));
  const rainMat = new THREE.ShaderMaterial({
    uniforms: Object.assign({ uRes: { value: new THREE.Vector2(1280, 720) }, uBox: { value: new THREE.Vector3(22, 14, 44) }, uRideV: { value: 0 } }, U), transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      attribute vec4 aSeed; attribute vec2 aCorner; attribute vec4 aAnchor; uniform float uTime; uniform float uWindLvl; uniform vec3 uWDir4; uniform vec4 uNagi, uNagiPush; uniform float uNagiT; uniform vec2 uRes; uniform vec3 uBox; uniform vec3 uSkyCol; uniform vec2 uWrap; uniform float uRideV;
      varying vec3 vCol; varying float vA, vS, vT;
      ${GLSL_SKY}
      void main(){
        vec3 fwd = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
        vec3 p, vel; float a = 1.0, wid;
        if (aAnchor.w < 0.5) {
          float spd = 7.5 + 3.5 * aSeed.w; vel = vec3(0.55, -spd, 0.22) + uWDir4 * (7.5 * uWindLvl);   // 風が強いと雨が斜めに降る（ステージ4。凪の時は元のまま）
          vec3 c = cameraPosition + normalize(vec3(fwd.x, 0.0, fwd.z) + 1e-4) * (uBox.z * 0.42); c.y = cameraPosition.y + uBox.y * 0.22;
          p = aSeed.xyz * uBox * 7.0 + vel * uTime; p = c + mod(p - c + uBox * 0.5, uBox) - uBox * 0.5; wid = 0.0032;
          if (uNagi.w > 0.0) {   // 凪（docs/93 §7.3 P0-3）：二人の周り 6m の雨粒は、止まっていく時計で置き直す＝空中で止まる
            float fz = uNagi.w * (1.0 - smoothstep(4.5, 6.5, distance(p, uNagi.xyz)));
            if (fz > 0.0) { float te = mix(uTime, uNagiT, fz); p = aSeed.xyz * uBox * 7.0 + vel * te; p = c + mod(p - c + uBox * 0.5, uBox) - uBox * 0.5; vel *= 1.0 - fz; } }
          if (uNagiPush.w > 0.0) vel += uNagiPush.xyz * (14.0 * uNagiPush.w);   // 斬りで刃の向きへ流れる（筋が傾く）
          a *= smoothstep(-0.05, 0.3, p.y);
        } else {   // 軒先の滴：周期ごとに落ちる（重力）
          float T = 0.55 + aSeed.w * 1.4, tt = fract(uTime / T + aSeed.x) * T, fallT = sqrt(2.0 * aAnchor.y / 9.8);
          vec3 an = aAnchor.xyz; if (uWrap.y > 0.0) an.z += uWrap.y * floor((cameraPosition.z + 30.0 - an.z) / uWrap.y);   // 縦切り：繰り返す区間へ折り返す（カメラの前の一区間に置く）
          a = step(tt, fallT); p = an - vec3(0.0, 4.9 * tt * tt, 0.0); vel = vec3(0.0, -9.8 * tt - 0.6, 0.0); wid = 0.0065;
        }
        vec3 tail = p - (vel - normalize(vec3(fwd.x, 0.0, fwd.z) + 1e-4) * uRideV) * 0.040;    // シャッターの間に動く分＝筋の長さ。uRideV：主人公との相対の速さ（前から来る分。speed_ui.js が段で決める。?spd=0 では 0＝前と同じ）
        vec4 c0 = projectionMatrix * viewMatrix * vec4(p, 1.0), c1 = projectionMatrix * viewMatrix * vec4(tail, 1.0);
        a *= step(0.05, c0.w) * step(0.05, c1.w) * smoothstep(0.9, 2.2, c0.w);
        vec2 s0 = c0.xy / max(c0.w, 0.05) * uRes, s1 = c1.xy / max(c1.w, 0.05) * uRes;
        if (uRideV > 0.01) { float ls = length(s1 - s0), capS = 2.0 * 60.0 * uRes.y / 844.0; if (ls > capS) { s1 = s0 + (s1 - s0) * (capS / ls); c1.xy = s1 / uRes * max(c1.w, 0.05); } }   // 筋の長さの上限 60px を画の上で掛ける（s は画素の 2 倍の単位。世界の長さで縮めると、カメラに近い粒は遠近で 60px を越えて残った。統括 2026-12-11）。?spd=0（uRideV＝0）では通らない
        vec2 dir = normalize(s1 - s0 + vec2(1e-4)), nrm = vec2(-dir.y, dir.x);
        float px = wid * projectionMatrix[1][1] / max(c0.w, 0.05) * uRes.y * 0.5, w = max(px, 1.1); a *= clamp(px / 1.1, 0.0, 1.0);
        vec4 cp = mix(c0, c1, aCorner.y); cp.xy += nrm * aCorner.x * w * 0.5 / uRes * cp.w * 2.0; gl_Position = cp;
        vec3 Li = vec3(0.0), vd = normalize(p - cameraPosition);
        for (int i = 0; i < NL; i++){ vec4 L = uLP[i]; float R = abs(L.w) * 0.8; if (R < 0.01) continue; vec3 d = L.xyz - p; float l = length(d); if (l > R) continue;
          float k = (1.0 - l / R); k = k * k / (1.0 + l * l * 0.25); Li += uLC[i].rgb * k * (0.6 + 4.0 * pow(max(dot(vd, d / l), 0.0), 3.0)); }
        vCol = Li * (1.0 - 0.5 * clamp(uRideV / 30.0, 0.0, 1.0)) + uSkyCol * 1.4 + vec3(0.012, 0.012, 0.022);   // 灯に照らされた雨は、寝ている分だけ暗く（段 4 で 0.5 倍）。灯の前に同じ角度の橙の棒が平行に並んで、人工の線に読めた。空の前の雨（段の読み）は残す
        vA = a * exp(-c0.w * 0.03) * (aAnchor.w > 0.5 ? 0.9 : 0.5) * uRain; vS = aCorner.x; vT = aCorner.y;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vCol; varying float vA, vS, vT;
      void main(){ float e = 1.0 - smoothstep(0.35, 1.0, abs(vS)); gl_FragColor = vec4(vCol * vA * e * mix(1.0, 0.3, vT), 0.0); }`,
    defines: { NIGHT: 1 }, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  const rain = new THREE.Mesh(rg, rainMat); rain.frustumCulled = false; rain.renderOrder = 20; rain.visible = false; scene.add(rain);

  // ---- 路面の映り込み：路面を鏡にして街を下から描く（半分の解像度、ミップでにじませる） ----
  let reflRT = null, rw = 0, rh = 0; const vc = new THREE.PerspectiveCamera(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  const cand = [];   // 繰り返す区間ごとの灯り（毎コマ並べ替える）
  const N = {
    rain, reflBytes: 0, lightsAll: all.length, on: false,
    enter() { enterU(); rain.visible = true; N.on = true; },
    leave() { leaveU(); rain.visible = false; N.on = false; U.uRefl.value = null; if (reflRT) { reflRT.dispose(); reflRT = null; } for (let i = 0; i < NL; i++) U.uLP.value[i].set(0, -99, 0, 0); },
    dispose() { N.leave(); scene.remove(rain); rg.dispose(); rainMat.dispose(); },
    resize(w, h) { const nw = Math.max(2, w >> 1), nh = Math.max(2, h >> 1); if (reflRT && nw === rw && nh === rh) return;   /* 同じ大きさなら描画先を作り直さない（iOS は工具バーの出入りで resize が続けて来る） */ rw = nw; rh = nh; if (reflRT) reflRT.dispose(); reflRT = null; rainMat.uniforms.uRes.value.set(w, h); if (!N.on) return;
      reflRT = new THREE.WebGLRenderTarget(rw, rh, { type: THREE.HalfFloatType, depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
      N.reflBytes = rw * rh * (8 * 1.333 + 4); rainMat.uniforms.uRes.value.set(w, h); },
    pre(scene, camera) {
      // 灯り：カメラに近く前にある物から NL 個（遠い灯りは霧に沈むので効かない）
      camera.getWorldDirection(tmp); const cp = camera.position;
      if (!reflRT) N.resize(rw * 2, rh * 2);
      cand.length = 0; const offs = offsets ? offsets() : [0];
      for (const oz of offs) for (const L of all) { const z = L.p.z + oz; if (z > cp.z + 40 || z < cp.z - 160) continue; tmp2.set(L.p.x - cp.x, L.p.y - cp.y, z - cp.z); const d = tmp2.length(), fr = tmp2.dot(tmp) / Math.max(d, 1e-3); const ko = U.uOut.value > 0 && !L.keep ? outageAt(z, U.uOut.value) : 1; cand.push([L.w * (0.04 + 0.96 * ko) / (1 + d * d / 900) * (fr > -0.2 ? 1 : 0.15), L, z, ko]); }
      cand.sort((a, b) => b[0] - a[0]);
      for (let i = 0; i < NL; i++) { const c = cand[i]; if (c) { const L = c[1]; U.uLP.value[i].set(L.p.x, L.p.y, c[2], L.R); U.uLC.value[i].set(L.c.x * c[3] * LAMP.k, L.c.y * c[3] * LAMP.k, L.c.z * c[3] * LAMP.k, L.s * LAMP.k); } else U.uLP.value[i].set(0, -99, 0, 0); }
      // 鏡の向こうのカメラ（y=0 の面で折り返す。上下逆さの向きのまま描き、路面は射影で読む）
      vc.projectionMatrix.copy(camera.projectionMatrix); vc.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      vc.position.set(cp.x, -cp.y, cp.z); camera.getWorldDirection(tmp); vc.up.set(0, 1, 0).applyQuaternion(camera.quaternion).multiply(tmp2.set(1, -1, 1));
      vc.lookAt(cp.x + tmp.x, -(cp.y + tmp.y), cp.z + tmp.z); vc.updateMatrixWorld();
      const road = world.meshes.road, hid = [road, rain, ...(hide ? hide() : [])].filter(Boolean), keep = hid.map((o) => o.visible); hid.forEach((o) => { o.visible = false; }); U.uMirrorPass.value = 1;   // 映り込みには路面・雨・効果・舞い物を描かない（描画回数を増やさない）
      if (mirrorPre) mirrorPre();   // 縦切り：映り込みでは街を近い所だけ・簡略版で描く（描画回数と三角形の予算）
      renderer.setRenderTarget(reflRT); renderer.clear(); renderer.render(scene, vc); renderer.setRenderTarget(null);
      if (mirrorPost) mirrorPost();
      hid.forEach((o, i) => { o.visible = keep[i]; }); U.uMirrorPass.value = 0;
      U.uRefl.value = reflRT.texture; U.uReflMat.value.multiplyMatrices(vc.projectionMatrix, vc.matrixWorldInverse);
    },
  };
  return N;
}
