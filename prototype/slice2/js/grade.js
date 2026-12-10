// grade.js：色調の最後の段（docs/96-color.md）。post.js の合成（mComp）と FXAA（mFxaa）のシェーダーへ差し込む。新しい描画先は作らない。
//  ① 2 極：画面の色度の色相を「暖の極（紅・朱）— 冷の極（水色）」の一本の軸の近い方へ回す（彩度と明るさは保つ。緑は水色へ、紫は紅か藍へ）。発光（火花・灯）は守る
//     ＋ 空の冷たい色は冷の極へ（遠い＝冷）、手前の地面は暖の極へわずかに（近い＝暖）。人物の陰の色相と冷たい縁（水色）は shade.js の uPole（SHARED）
//  ② 版ずれ：決めの瞬間（一拍・深い凪・一閃・とどめ）だけ、赤の版を外へ・水色の版（緑と青）を内へずらし、0.14〜0.26 秒で一致へ戻す。接点（衝撃波の中心）の近くはずらさない
//  ?grade=0：全部切る（旧の画）。?grade=nosplit：版ずれだけ切る。設定「光」（R.cfg.motion.flash）：弱く＝版ずれ半分、切る＝版ずれなし
import * as THREE from 'three';
import { U as MU, NOON, STAGE2, STAGE3, STAGE4, STAGE5, STAGE7, THEME } from './mat.js';
import { SHARED } from './shade.js';

const R = window.RIDE || {};
const QS = (typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams()).get('grade');
const lin = (hex) => new THREE.Color(hex);   // three r187：hex は sRGB として読まれ、リニアで持つ
// ステージごとの 2 極。a＝始まり、b＝時の進んだ先（S2・S3 は宵 uEve、S5 は朝＝1−嵐 uS5.x）。k＝[極へ回す割合, 暖の足し, 手前の暖, 空の冷]、sh＝[人物の陰の色相, 冷たい縁]
const POLES = {
  s1: { a: ['#ff8a4c', '#2fd8ff'], k: [0.14, 0.06, 0.040, 0.20], sh: [0.16, 0.55] },    // 炎天の昼：日向の朱 ↔ 空の水色
  s2: { a: ['#ff5a3c', '#2bc6c0'], b: ['#ff3d5e', '#3a8fe0'], k: [0.30, 0.08, 0.025, 0.25], sh: [0.20, 0.65] },   // 夕：茜 ↔ 青緑の陰 → かたわれ時：紅 ↔ 藍
  s3: { a: ['#ff5c8a', '#39b8ff'], b: ['#ff4f7a', '#3f7cff'], k: [0.26, 0.08, 0.025, 0.28], sh: [0.22, 0.70] },   // 宵：薄紅 ↔ 水色 → 藍
  s4: { a: ['#ff2c55', '#25e8ee'], k: [0.38, 0.10, 0.030, 0.30], sh: [0.24, 0.80] },   // 雨の夜：ネオンの紅 ↔ 街灯の水色（極がそのまま夜の灯の色）
  s5: { a: ['#ffa040', '#4fd0e0'], b: ['#ff7a3a', '#5ab8ff'], k: [0.32, 0.08, 0.025, 0.28], sh: [0.20, 0.70] },   // 嵐：灯台の琥珀 ↔ 青緑の灰 → 朝焼け：橙 ↔ 水色
  s7: { a: ['#ff9a50', '#6aa0ff'], k: [0.26, 0.07, 0.020, 0.30], sh: [0.22, 0.75] },   // 月夜（ステージ7、docs/137 ST7）：下の町の窓の橙 ↔ 月の銀青
  s0: { a: ['#ff6a40', '#36c0d8'], k: [0.28, 0.07, 0.025, 0.25], sh: [0.18, 0.60] },   // 旧の夕方（?stage=0）
};
const KEY = NOON ? 's1' : STAGE2 ? 's2' : STAGE3 ? 's3' : STAGE4 ? 's4' : STAGE5 ? 's5' : STAGE7 ? 's7' : 's0';
// 版ずれの量（画面の高さに対する比）と戻りの長さ（実時間・秒）
export const SPLIT = { perfect: [0.0018, 0.12], nagi: [0.0016, 0.16], issen: [0.0014, 0.12], kill: [0.0020, 0.16], gap: 0.12 };   // 2026-12-07 統括の目視：旧値（0.004〜0.005）は寄りの人物に立体眼鏡の破れのような縁を作り、安く見えた。4 割に下げ、短く

const GLSL_COMP = /* glsl */`
      if (uGOn > 0.5) {   // grade.js ①：2 極（docs/96 §3）
        float gl = dot(col, vec3(0.2126, 0.7152, 0.0722)); vec3 ch = col - gl;
        float gt = dot(ch, uGAx);
        float gp = 1.0 - smoothstep(0.80, 0.98, max(col.r, max(col.g, col.b)));   // 発光（火花・灯・白飛び）は守る＝弾きの色の法則を崩さない
        float gsky = clamp(sc.a, 0.0, 1.0) * step(0.0, -gt);                       // 空の冷たい所（遠い）
        float gnear = (1.0 - smoothstep(0.0, max(hzY, 0.05), vUv.y)) * (1.0 - clamp(sc.a, 0.0, 1.0));   // 画面の下の地面（近い）
        float gc = length(ch); vec3 gpol = (gt >= 0.0 ? 1.0 : -1.0) * uGAx; vec3 gdir = gc > 1e-5 ? ch / gc : gpol;
        float gk = uGK.x * gp * (0.45 + 0.55 * smoothstep(0.04, 0.30, gl)) * smoothstep(0.25, 0.75, abs(dot(gdir, uGAx)));   // 深い陰の色は少しだけ動かす。軸から遠い色（黄・紫の真ん中）は動かさない＝向きの決まらない色を反対の極へ倒さない（襟巻の黄が緑へ転ばない）
        ch = normalize(mix(gdir, gpol, gk) + vec3(1e-6)) * gc * (1.0 + (gt > 0.0 ? uGK.y : uGK.w * gsky) * gp);   // 色相を近い方の極へ回す（彩度は保つ＝緑は水色へ、紫は紅か藍へ分かれる）。暖の側は全体で、冷の側は空（遠く）だけ少し足す
        col = max(gl + ch + uGAx * uGK.z * gnear * smoothstep(0.02, 0.4, gl) * gp, 0.0);
      }
`;
const GLSL_FXAA = /* glsl */`
      if (uSplit.z > 0.00005) {   // grade.js ②：版ずれ（赤の版は外へ、水色の版は内へ。接点の近くは一致したまま）
        vec2 gd = (vUv - uSplit.xy) * vec2(uSplit.w, 1.0); float gr = length(gd);
        vec2 go = gd / max(gr, 1e-4) / vec2(uSplit.w, 1.0) * uSplit.z * smoothstep(0.16, 0.62, gr);
        vec3 ga = texture2D(t, vUv + go).rgb, gb = texture2D(t, vUv - go).rgb;
        float gw = smoothstep(0.55, 0.92, max(max(ga.r, max(ga.g, ga.b)), max(gb.r, max(gb.g, gb.b))));   // 明るい物の縁だけ（空の抜け・縁の光・火花・白い壁）。暗い線は二重にしない
        col = mix(col, vec3(ga.r, gb.g, gb.b), gw);
      }
`;
const A_COMP = 'col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));';
const A_FXAA = 'col += (h(gl_FragCoord.xy + time * 61.0) - 0.5) * grain;';

export function installGrade(P, mComp, mFxaa, opt = {}) {
  const G = { on: QS !== '0', split: QS !== '0' && QS !== 'nosplit' && !(opt.off && opt.off.split), key: KEY, ev: [], log: [] };
  const okC = mComp.fragmentShader.includes(A_COMP), okF = mFxaa.fragmentShader.includes(A_FXAA);
  if (!okC || !okF) { console.warn('[grade] 差し込み先が見つからない（post.js が変わった）', okC, okF); G.on = false; G.split = false; }
  if (okC) {
    mComp.fragmentShader = mComp.fragmentShader.replace('void main(){', 'uniform float uGOn; uniform vec3 uGAx; uniform vec4 uGK;\n    void main(){').replace(A_COMP, GLSL_COMP + '      ' + A_COMP);
    Object.assign(mComp.uniforms, { uGOn: { value: G.on ? 1 : 0 }, uGAx: { value: new THREE.Vector3(1, 0, 0) }, uGK: { value: new THREE.Vector4() } }); mComp.needsUpdate = true;
  }
  if (okF) {
    mFxaa.fragmentShader = mFxaa.fragmentShader.replace('void main(){', 'uniform vec4 uSplit;\n    void main(){').replace(A_FXAA, GLSL_FXAA + '      ' + A_FXAA);
    mFxaa.uniforms.uSplit = { value: new THREE.Vector4(0.5, 0.5, 0, 1) }; mFxaa.needsUpdate = true;
  }
  const W = new THREE.Color(), C = new THREE.Color(), tA = new THREE.Color(), tB = new THREE.Color(), ax = new THREE.Vector3(), lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  const def = POLES[KEY];
  // 時の進み（0〜1）：S2・S3＝宵、S5＝朝
  const prog = () => (KEY === 's2' || KEY === 's3') ? MU.uEve.value : KEY === 's5' ? 1 - MU.uS5.value.x : 0;
  G.poles = () => { const u = def.b ? Math.min(1, Math.max(0, prog())) : 0; W.copy(lin(def.a[0])); C.copy(lin(def.a[1])); if (def.b) { W.lerp(tA.copy(lin(def.b[0])), u); C.lerp(tB.copy(lin(def.b[1])), u); } return { W, C, u }; };
  // 版ずれ：出来事 → 量
  const flashK = () => { const m = R.cfg && R.cfg.motion, v = m && m.flash; return v === 'off' ? 0 : v === 'low' ? 0.5 : 1; };
  const S = { amp: 0, dur: 0.2, t: 9, at: -9, pend: [] };
  const fire = (kind, mul = 1) => { if (!G.split) return; const k = SPLIT[kind]; if (!k) return; const now = R.time ? R.time.real : 0; const a = k[0] * mul * flashK(); if (a <= 0) return;
    const cur = S.t < S.dur ? S.amp * Math.pow(1 - S.t / S.dur, 2) : 0; if (now - S.at < SPLIT.gap && a <= cur) return;   // 重ねない：続けて来たら強い方だけ
    S.amp = Math.max(a, cur); S.dur = k[1]; S.t = 0; S.at = now; G.log.push({ kind, a: +a.toFixed(4), at: +now.toFixed(2) }); if (G.log.length > 40) G.log.shift(); };
  G.fire = fire;
  if (R.bus) {
    R.bus.on('k', (ev) => { if (!ev) return; if (ev.type === 'perfect') fire('perfect');
      else if (ev.type === 'issen') S.pend.push({ t: (R.time ? R.time.t : 0) + 0.36, kind: ev.final ? 'kill' : 'issen' }); });   // 一閃：入力の瞬間は静けさ（docs/79 §6.2）。刃が抜けた瞬間（0.36 秒、present.js の issenCut と同じ）にずらす
    R.bus.on('nagi', (d) => { if (d && d.depth >= 2) fire('nagi'); });   // 深い凪（一拍を続けた 2 度目）。1 度目は一拍のずれで足りる
    R.bus.on('finish', (d) => { if (d && d.grade >= 1) for (const p of S.pend) if (p.kind === 'kill') p.mul = 1 + 0.12 * d.grade; });   // 決めの格：冴え・凪のとどめは少し強く
    R.bus.on('title', () => { S.t = 9; S.pend.length = 0; });
  }
  G.tick = (dt) => {
    const cu = mComp.uniforms, on = G.on;
    if (cu.uGOn) { cu.uGOn.value = on ? 1 : 0; const { W: w, C: c } = G.poles();
      ax.set(w.r - c.r, w.g - c.g, w.b - c.b); const lw = lum(w) - lum(c); ax.subScalar(lw).normalize(); cu.uGAx.value.copy(ax);   // 色度の軸（暖 − 冷、明るさの差を除く）
      const k = def.k, n = THEME.night && KEY === 's0' ? 1.15 : 1; cu.uGK.value.set(k[0] * n, k[1], k[2], k[3]);
      SHARED.uPoleCool.value.copy(c); SHARED.uPole.value.set(on ? def.sh[0] : 0, on ? def.sh[1] : 0, 0, 0); }
    // 版ずれ
    const gt = R.time ? R.time.t : 0; for (let i = S.pend.length - 1; i >= 0; i--) if (gt >= S.pend[i].t) { const p = S.pend.splice(i, 1)[0]; fire(p.kind, p.mul || 1); }
    const fu = mFxaa.uniforms.uSplit; if (!fu) return;
    if (S.t < S.dur && G.split) { S.t += Math.min(0.05, Math.max(0.001, dt)); const u = Math.min(1, S.t / S.dur); const sh = mComp.uniforms.uShock.value;
      fu.value.x = sh.w > 0.001 ? sh.x : 0.5; fu.value.y = sh.w > 0.001 ? sh.y : 0.45;   /* 接点が無い（一閃）時は二人の立つ画面の中ほど */ fu.value.z = S.amp * Math.pow(1 - u, 2) * (u < 1 ? 1 : 0); const px = mFxaa.uniforms.px.value; fu.value.w = px.x > 0 ? px.y / px.x : 1; }   // 1 コマ目で最大、二乗で一致へ戻る
    else fu.value.z = 0;
  };
  G.splitNow = () => +(mFxaa.uniforms.uSplit ? mFxaa.uniforms.uSplit.value.z : 0).toFixed(5);
  return G;
}
