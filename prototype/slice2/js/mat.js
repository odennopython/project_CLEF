// 絵の実験室：共通の GLSL と材質（光・影・霞は全部ここ。追加の全画面パスなしで材質内で計算する）
import * as THREE from 'three';
import { TSUJI } from './tsuji.js';   // ?tworld=1（docs/160）：部品ごとの重ねの影（下の GLSL_SHADOW）。無い時はシェーダーの文字列を変えない
import { TR_ON, TR_DEF, GLSL_TERRAIN } from './terrain.js';   // 高低差（docs/137 §2）。高さの無いステージでは TR_DEF・GLSL_TERRAIN は空＝シェーダーの文字列は前と同じ

// ステージ（docs/87 §5.1、docs/78 §26）：?stage=1 で「凪の坂」（炎天の昼下がり・無風・坂の住宅街）。無ければ従来の 3 区画（夕方→宵→雨の夜）。
//   起動時に一度だけ決める（材質の GLSL に NOON を定義する＝昼の分岐は #ifdef の中。夕方の計算は変わらない）
export const STAGE = (() => { try { return (window.RIDE && window.RIDE.query && window.RIDE.query.get('stage')) || ''; } catch (e) { return ''; } })();
export const NOON = STAGE === '1';
export const STAGE2 = STAGE === '2';   // ステージ2「西日の通り」（夕〜かたわれ時。区画は夕方のまま、宵への進みは stage2.js が EVE で動かす。docs/78 §33）
export const STAGE4 = STAGE === '4';   // ステージ4「灯の消える街」（再開発の足場と高架・夜の雨と強風。区画は最初から 'night'、風は 0.6 から。docs/78 §36）
export const STAGE3 = STAGE === '3';   // ステージ3「ねぐらの川」（河川敷と鉄橋・宵〜一番星。区画は夕方のまま、宵への進みは stage3.js が EVE で動かす。docs/78 §35）
export const STAGE5 = STAGE === '5';   // ステージ5「防波堤と灯台」（海沿いの防波堤・深夜の嵐→台風の眼→朝焼け。世界は防波堤に置き換え、時の進みは stage5.js が EVE と空で動かす。docs/78 §37）
export const STAGE7 = STAGE === '7';   // ステージ7「甍の道」（寺町の屋根を上る・月と速い雲の夜。世界は屋根に置き換え、光は stage7.js が月明かりへ書く。docs/137 の ST7 の節）
export const STAGE6 = STAGE === '6';   // ステージ6「山の手の石段」（docs/137 §3）：夕日は前（海の側）の低い所＝逆光（docs/147、docs/68 §4 柱 2）。空は S1〜S5 と同じ焼いた夕方の空。?s6back=1 で前の「日が後ろ」
export const S6BACK = STAGE6 && (() => { try { return window.RIDE.query.get('s6back') === '1'; } catch (e) { return false; } })();
export const SWAYON = NOON || STAGE2 || STAGE3 || STAGE4 || STAGE5 || STAGE6 || STAGE7;   // 風で揺れる物（aSw）を描く
export const DEC0 = (() => { try { return window.RIDE.query.get('dec') === '0'; } catch (e) { return false; } })();   // docs/121 A-13：?dec=0 で前（路面の貼り絵を葉の切り抜きで描く）
export const KAS0 = (() => { try { return window.RIDE.query.get('kasure') === '0'; } catch (e) { return false; } })();   // docs/121 B-28：?kasure=0 で前（白線・貼り絵のかすれを四角で描く／水たまりの縁を画素の段のまま切る）
export const REFL0 = (() => { try { return window.RIDE.query.get('refl') === '0'; } catch (e) { return false; } })();   // docs/121 A-12：?refl=0 で前（夜の路面の貼り絵が乾いたまま）
// 太陽：前方やや右の低い位置（かたわれ時。逆光）。道は -Z へ伸びる
//   昼（ステージ1）：前方わずかに左（方位 −8°）・高さ 18°（逆光基調は保つ、docs/87 §9）。高さの上限は影の地図の箱（main.js の renderShadow：中心 z=−80・縦 ±34m）で決まる＝約 19° より高いと
//   街の区間（z −159〜26）の一部に建物の影が落ちなくなる（scratchpad の cov.cjs で測った：18°・方位 −8° で覆えない割合 0.3%、28° で 14〜22%）。高い日にするには影の箱を太陽に合わせる要望（docs/78 §27）
const Qn = (k, d) => { try { const q = window.RIDE.query; return q && q.has(k) ? +q.get(k) : d; } catch (e) { return d; } };   // 確かめ用の上書き（?sunel=40 など）
export const SUN_AZ = (NOON ? Qn('sunaz', -52) : S6BACK ? Qn('sunaz', 172) : STAGE7 ? Qn('sunaz', -6) : 5) * Math.PI / 180, SUN_EL = (NOON ? Qn('sunel', 36) : S6BACK ? Qn('sunel', 9) : STAGE7 ? Qn('sunel', 9.5) : 6.5) * Math.PI / 180;   // 6：日は後ろ、わずかに右。7：「太陽」は月（道の先のやや左＝方位 −6°、低い。影も月から落ちる。docs/137 ST7・docs/148 §6）
// ステージ7（AR7、docs/148 §6）：月は方位 −6°＝13° のカメラで道の消える所の上。瓦の光の道が道の真ん中を通る（前は +6°）
export const sunDir = new THREE.Vector3(Math.sin(SUN_AZ) * Math.cos(SUN_EL), Math.sin(SUN_EL), -Math.cos(SUN_AZ) * Math.cos(SUN_EL)).normalize();
// 区画（docs/74 §8 の雨の夜を、縦切りの3戦目の区画として取り込んだ。docs/75 §14）。夜のときだけ材質に NIGHT を定義する（material.defines。夜の分岐は #ifdef の中＝夕方の計算は変わらない）。
// lab は URL で起動時に決めていたが、縦切りは戦いの途中で切り替えるので、区画の切り替え（main.js の setTheme）が材質の defines を入れ替えて組み直す（暗転の間に）
export const THEME = { night: false, name: 'dusk' };
// ステージ4の停電の街区の写し（GLSL の outageAt と同じ式。night.js が点光源を落とすのに使う）。z＝世界の z。戻り値＝点灯の割合 0〜1
const fr = (x) => x - Math.floor(x), ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function outageAt(z, out) {
  const px = Math.floor(z / 22), py = 7, p3 = [fr(px * 0.1031), fr(py * 0.1031), fr(px * 0.1031)], d = p3[0] * (p3[1] + 33.33) + p3[1] * (p3[2] + 33.33) + p3[2] * (p3[0] + 33.33);
  const q = p3.map((v) => v + d), b = fr((q[0] + q[1]) * q[2]);
  return ss(out - 0.04, out + 0.04, b);
}
export const NL = 24;   // 夜の点光源の数（街灯・自販機・店・信号・ネオン。カメラに近い順に毎コマ選ぶ）
const NIGHT_DEF = `#ifndef NL\n#define NL ${NL}\n#endif\n`;
// 材質の NIGHT を入れ替える（シェーダーに '#ifdef NIGHT' を含む物だけ）。戻り値＝入れ替えた数
export function setNightDefines(mats, on) { let n = 0; for (const m of mats) { if (!m || !m.isShaderMaterial) continue; if (!/#ifn?def NIGHT/.test(m.fragmentShader + m.vertexShader)) continue; m.defines = m.defines || {}; const had = 'NIGHT' in m.defines; if (on && !had) m.defines.NIGHT = 1; else if (!on && had) delete m.defines.NIGHT; else continue; m.needsUpdate = true; n++; } return n; }

// 昼（ステージ1）の光：白く強い直射、陰は藍紫（docs/01 v002 の陰の色、docs/87 §5.1「陰は藍紫」）、下からは焼けたアスファルトの暖かい照り返し。窓の灯りは消える
const LIGHT = NOON ? { sun: [4.6, 4.15, 3.3], sky: [0.17, 0.33, 0.85], gnd: [0.40, 0.31, 0.21], warm: [0.20, 0.14, 0.08], fog: 0.0020, emis: 0.18 }
  : { sun: [5.2, 2.35, 0.95], sky: [0.062, 0.088, 0.33], gnd: [0.13, 0.075, 0.17], warm: [0.60, 0.19, 0.22], fog: 0.0034, emis: 2.4 };
export const U = {   // 全材質で共有する uniform（光と色の仕様はここに集める）
  uSunDir: { value: sunDir },
  uSunCol: { value: new THREE.Color(...LIGHT.sun) },      // 低い太陽の直射（HDR）
  uSkyCol: { value: new THREE.Color(...LIGHT.sky) },     // 上からの空の光＝陰の色（青紫）
  uGndCol: { value: new THREE.Color(...LIGHT.gnd) },     // 下からの照り返し
  uWarmCol: { value: new THREE.Color(...LIGHT.warm) },    // 太陽側の地平の光（陰の中の桃色）
  uFogDen: { value: LIGHT.fog },
  uEmis: { value: LIGHT.emis },
  // 風の強さ（docs/87 §7.1、js/wind_state.js が毎コマ書く）：0＝凪（何も揺れない）〜1。揺れる物（幟・洗濯物・風鈴の短冊・草・木・電線）は頂点で、雲は uCloudT（風の強さで進む雲の時計）で動く
  uWindLvl: { value: 0 }, uCloudT: { value: 0 }, uHaze: { value: NOON ? 1 : 0 },
  // 風の向き・突風・凪（docs/93 §7.3、js/wind_state.js が書く）。既定は前の固定の向き＝合図が無ければ見た目は同じ
  uWDir: { value: new THREE.Vector3(0.21, 0.0, 0.978).normalize() }, uWDir4: { value: new THREE.Vector3(0.62, 0.0, 0.78).normalize() }, uGust: { value: 0 },
  uNagi: { value: new THREE.Vector4(0, 0, 0, 0) }, uNagiT: { value: 0 }, uNagiPush: { value: new THREE.Vector4(0, 0, 0, 0) }, uCloudOff: { value: new THREE.Vector2(0, 0) },   // uHaze：陽炎（逃げ水）の強さ。風が出ると消える
  uBend: { value: NOON && !TR_ON ? 0.075 : 0 },   // 坂（縦断勾配）：カメラから 34m より先の道を下げ、後ろを上げる（頂点で曲げる。影と光は曲げる前の位置で計算）
  uTime: { value: 0 },
  uOut: { value: 0 },   // ステージ4：停電の進み 0〜1（街区＝22m ごとに乱数で並べ、進みを超えない街区から灯りが消える。stage4.js）。0＝全部点灯＝他のステージでは使わない
  uFlash: { value: 0 },   // ステージ4：稲光の明るさ 0〜1（雨の夜の陰の色へ足す。stage4.js。予兆と重ならない時だけ）
  uS5: { value: new THREE.Vector4(1, 0, 0, 0) }, uS5b: { value: new THREE.Vector4(0, 24, -160, 1) },   // ステージ5：x＝嵐の濃さ（1＝嵐・眼、0＝朝）、y＝眼（0〜1。雲が開き星）、z＝稲光（0〜1）、w＝灯台の光の向き（rad）／b：灯台の灯の位置（カメラからの相対）と灯の強さ。stage5.js が毎コマ書く（sky.js の STAGE5 だけが読む）
  uS7: { value: new THREE.Vector4(1, 0, 0, 0) },   // ステージ7（docs/137 ST7）：x＝月の見え（1＝雲の外、0＝雲に呑まれた）、y＝夜の深さ 0〜1、z＝雨の前の暗さ（主の後）、w＝予備。stage7.js が毎コマ書く
  uS7K: { value: new THREE.Vector4(1, 1, 0.3, 0) },   // AR7（docs/148）：x＝瓦の照り（空の映りと月の筋）、y＝提灯の灯の溜まり、z＝雲の影の濃さ、w＝遊ぶ面の丸瓦を塗りで描く（1）。stage7.js が毎コマ書く
  uS7Cut: { value: new Array(12).fill(1e5) },   // AR7（docs/148）：S7 の路地（区間の元の z）。路地から立ち上る灯を瓦に落とす。stage7.js が作る時に書く
  uS3W: { value: new THREE.Vector4(-19.1, -7.8182, -70, 190) }, uS3F: { value: new THREE.Vector4(-108.6, 3.4, 21, 19) },   // ステージ3の川面の逆さ映り（docs/78 §40）：トラスの灯・桁の始点 x・間隔・橋の z・タイルの長さ／向こう岸の街灯の x・高さ・最初の z・間隔（stage3.js と同じ数）
  uTanz: { value: 0 },   // 電柱の短冊（ステージ1、docs/100 §6.3）：倒したセットの数（なめらかに増える）。番号がこれより小さい短冊だけが色を持ち、風に揺れる（signs.js が書く）
  uLit: { value: 1 },   // ステージ2：提灯（kind 6）の灯る割合 0〜1（stage2.js。夕から宵へ一つずつ灯る）。他のステージでは使わない
  uSeam: { value: 1 },
  uSpdBlur: { value: 0 },
  uClothFold: { value: (typeof location !== 'undefined' && /[?&]clothfold=0/.test(location.search)) ? 0 : 1 },   // 近い布：1＝吊り元へ畳む（面ごと。docs/142 §8）、0＝前の網点の間引き   // SP（docs/142、speed_ui.js）：速さの段に比例した路面の流れ（寄った路面の細かい粒を進む向きへ引き伸ばす）。0＝前と同じ式
  uSkBand: { value: new THREE.Vector4(0, 4, 0.5, 0.3) }, uSkTell: { value: new THREE.Vector4(0, 0, 1.5, 0) }, uSkCon: { value: 0 },   // uSkTell：予兆から打ちの間、相手の位置（x・z）を中心に半径 z で帯を和らげる（w＝効き 0〜1）   // 質感 A の層 band（docs/121 A-5）：路面を横切る影の帯。x 濃さ（0＝無し＝元の見え方。正＝影の帯、負＝光の帯）、y 間隔 m、z 幅 m、w 斜めの度合い。sk_speed.js が毎コマ書く
  uTex: { value: (typeof location !== 'undefined' && /[?&]tex=0/.test(location.search)) ? 0 : 1 },   // 質感（docs/88・docs/78 §46）：路面・壁の粒度、樹冠の塊の明暗、輪郭線の太さ可変。既定 1。?tex=0 で前の見た目（比べる用）
  uTexLite: { value: 0 },   // 1：低画質。質感の式を軽くする（路面の細粒・補修跡・葉の塊の乱れを省く。main.js が画質の段で書く）
   // 路面の継ぎ目（docs/78 §24）。?off=seam で 0＝比べる用
  uShadowMap: { value: null }, uShadowMat: { value: new THREE.Matrix4() }, uShadowTexel: { value: new THREE.Vector2(1 / 2048, 1 / 2048) },
  uDetail: { value: null }, uNoise: { value: null }, uWind: { value: NOON ? new THREE.Vector2(0.22, 1.0) : new THREE.Vector2(0.9, 0.35) }, uSkyTex: { value: null }, uSkyTex2: { value: null },   // uWind 昼：雲は海（道の先、−z）から坂の上（+z）へ＝海風（向かい風。docs/87 §1.4 のマフラーの向きと揃える）
  uDbg: { value: 0 }, uFlat: { value: 0 }, uShadowOn: { value: 1 },
  uCutH: { value: new THREE.Vector4(0, 0, 0, 0) }, uCutE: { value: new THREE.Vector4(0, 0, 0, 0) }, uCutC: { value: new THREE.Vector4(0, 0, 0, 0) },   // 画面を塞ぐ物を抜く（GLSL_CUT。present.js が毎コマ置く）：主人公・番の相手の胸（w＝使う）、カメラの置き場（w＝近い球の半径）
  // 縦切り（slice）で足した物：道の繰り返し（影の地図は元の一区間だけ。z を区間へ折り返して読む）、手応えの光（刃の光の帯・火花が周りを照らす）、街の彩度（抜けのスロー）
  uWrap: { value: new THREE.Vector2(0, 0) },            // x＝区間の始まりの z（zA）、y＝区間の長さ L（0 なら折り返さない）
  uFxPos: { value: new THREE.Vector3(0, -99, 0) }, uFxCol: { value: new THREE.Color(0, 0, 0) }, uFxRad: { value: 2.5 },
  uFxPos2: { value: new THREE.Vector3(0, -99, 0) }, uFxCol2: { value: new THREE.Color(0, 0, 0) },
  uWorldSat: { value: 1 }, uWorldExpo: { value: 1 },
  // 画質の段（docs/75 §10、docs/74 §4 の軽くする順番）。uniform で切り替える＝シェーダーを組み直さない（切り替えでコマが詰まらない）
  uCloudLite: { value: 0 },    // 1：雲の太陽側の2つ目の標本を省く（3段の調子→2段）
  uDetailNear: { value: 0 },   // 1：壁と路面の細部を 25m より先で切る（20〜25m でなじませる）
  uCloudBaked: { value: 0 },   // 1：頭上の雲を画素ごとに描かず、焼いた絵（uSkyTex3）を読む
  uShadowN: { value: 12 },     // 柔らかい影の標本の数（12 か 6）
  uSkyTex3: { value: null }, uSkyT3: { value: 0 },
  uEve: { value: 0 },          // 宵（2戦目）：0＝夕方 → 1＝日が沈んだ後。空の階調を藍へ沈め、太陽の光と光芒を弱める（docs/75 §14）
  // 夜だけが読む（夕方のシェーダーでは #ifdef の外に宣言が無いので使われない）
  uLP: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, -99, 0, 0)) }, uLC: { value: Array.from({ length: NL }, () => new THREE.Vector4()) },
  uScat: { value: 0.0045 }, uRefl: { value: null }, uReflMat: { value: new THREE.Matrix4() }, uMirrorPass: { value: 0 }, uRain: { value: 1 },
};
if (TSUJI) Object.assign(U, { uTsSh2: { value: null }, uTsSh3: { value: null }, uTsSh4: { value: null }, uTsSh5: { value: null }, uTsSeq: { value: null }, uTsN: { value: 1 } });   // ?tworld=1：重ねの影（main.js の renderShadow が焼く）
if (TR_ON) Object.assign(U, window.RIDE.terrain.uniforms);   // 高低差の表と主人公の板の高さ（terrain.js）。高さのあるステージだけ足す

export const NOON_DEF = NOON ? '#ifndef NOON\n#define NOON 1\n#endif\n' : '';
export const S5_DEF = STAGE5 ? '#ifndef STAGE5\n#define STAGE5 1\n#endif\n' : '';
export const S2_DEF = STAGE2 ? '#ifndef STAGE2\n#define STAGE2 1\n#endif\n' : '';   // ステージ2の空だけ（雲の宵を藍へ。docs/78 §41）
export const S3_DEF = STAGE3 ? '#ifndef STAGE3\n#define STAGE3 1\n#endif\n' : '';
export const S7_DEF = STAGE7 ? '#ifndef STAGE7\n#define STAGE7 1\n#endif\n' : '';   // ステージ7の空（月夜。docs/137 ST7）
export const GLSL_SKY = NIGHT_DEF + NOON_DEF + S2_DEF + S3_DEF + S5_DEF + S7_DEF + /* glsl */`
uniform vec3 uSunDir; uniform float uEve;
#ifdef NIGHT
// 雨の夜の空：雲の底が街の灯で染まる（『天気の子』の夜）。地平は道の先（街の中心＝uSunDir の方角）ほど橙、横は桃紫、上は藍。黒は置かない
vec3 skyBase(vec3 d){
  d = normalize(d);
  float e = clamp(d.y, 0.0, 1.0);
  vec2 dh = normalize(d.xz + vec2(1e-5)); vec2 sh = normalize(uSunDir.xz);
  float az = dot(dh, sh) * 0.5 + 0.5;
  vec3 h0 = mix(vec3(0.17, 0.10, 0.21), vec3(0.46, 0.20, 0.19), pow(az, 3.0));
  vec3 h1 = mix(vec3(0.085, 0.065, 0.16), vec3(0.21, 0.10, 0.17), pow(az, 2.0));
  vec3 h2 = vec3(0.026, 0.030, 0.092);
  vec3 zen = vec3(0.009, 0.014, 0.050);
  vec3 c = mix(h0, h1, smoothstep(0.0, 0.07, e));
  c = mix(c, h2, smoothstep(0.05, 0.30, e));
  c = mix(c, zen, smoothstep(0.25, 0.90, e));
  return c;
}
vec3 skyGlow(vec3 d){ return vec3(0.0); }
#elif defined(NOON)
// 夏の昼下がりの空（ステージ1、docs/68 §1.6・docs/87 §5.1「白く飛びかけた空の青」）：地平は白く霞んだ水色、上ほど濃い群青（新海の高彩度の青）。
//   白飛びを抑える（docs/68 T11）：地平の白でも線形 1.5 前後に留め、トーンの肩（5.0）に届かせない。太陽の近くだけ明るい
vec3 skyBase(vec3 d){
  d = normalize(d);
  float e = clamp(d.y, 0.0, 1.0);
  vec2 dh = normalize(d.xz + vec2(1e-5)); vec2 sh = normalize(uSunDir.xz);
  float az = dot(dh, sh) * 0.5 + 0.5;
  vec3 hz = mix(vec3(0.50, 0.80, 1.16), vec3(0.78, 0.90, 1.02), pow(az, 6.0));   // 地平の霞（太陽側は白く）
  vec3 lo = mix(vec3(0.17, 0.47, 1.28), vec3(0.40, 0.66, 1.25), pow(az, 4.0));
  vec3 mid = vec3(0.09, 0.28, 1.12);
  vec3 zen = vec3(0.03, 0.10, 0.62);
  vec3 c = mix(hz, lo, smoothstep(0.0, 0.06, e));
  c = mix(c, mid, smoothstep(0.05, 0.26, e));
  c = mix(c, zen, smoothstep(0.30, 0.95, e));
  c = mix(c, c * mix(vec3(1.25, 0.72, 0.52), vec3(0.62, 0.55, 0.85), smoothstep(0.0, 0.25, e)), uEve * 0.75);   // 日が傾く（uEve を使う時だけ）
  return c;
}
vec3 skyGlow(vec3 d){ float cs = max(dot(normalize(d), uSunDir), 0.0); return (vec3(1.6, 1.5, 1.25) * pow(cs, 120.0) + vec3(0.45, 0.43, 0.36) * pow(cs, 9.0) * 0.30) * (1.0 - 0.6 * uEve); }
#else
// 描いた空の階調（かたわれ時）。霞の色もここから取るので、遠景は必ず空へ溶ける
#ifdef STAGE5
uniform vec4 uS5, uS5b;   // ステージ5（docs/78 §37）：x＝嵐の濃さ、y＝眼、z＝稲光、w＝灯台の光の向き／b：灯台の灯の位置と強さ。下の skyBase は朝（ふだんの階調）と嵐の地平を uS5.x で混ぜる＝霞の色が嵐でも空と合う
#define skyBase skyBaseDawn
#endif
#ifdef STAGE7
uniform vec4 uS7;   // ステージ7（docs/137 ST7）：x＝月の見え、y＝夜の深さ、z＝雨の前の暗さ。下の skyBase は夕の階調と月夜の階調を uS7.y で混ぜる＝霞の色が月夜の空と合う
#define skyBase skyBaseDusk
#endif
vec3 skyBase(vec3 d){
  d = normalize(d);
  float e = clamp(d.y, 0.0, 1.0);
  vec2 dh = normalize(d.xz + vec2(1e-5)); vec2 sh = normalize(uSunDir.xz);
  float az = dot(dh, sh) * 0.5 + 0.5;
  float a1 = pow(az, 1.5), a2 = pow(az, 4.0), a3 = pow(az, 12.0);
  // マジックアワーの帯：太陽側は 金→橙→桃→紫→藍、反対側は 低い桃紫の帯（地球の影の上）→青→藍
  vec3 s0 = mix(vec3(1.9, 0.78, 0.36), vec3(3.4, 1.55, 0.50), a3);
  vec3 s1 = vec3(1.75, 0.56, 0.24);
  vec3 s2 = vec3(1.05, 0.30, 0.36);
  vec3 s3 = vec3(0.44, 0.15, 0.44);
  vec3 s4 = vec3(0.12, 0.09, 0.40);
  vec3 o0 = vec3(0.36, 0.24, 0.46), o1 = vec3(0.40, 0.22, 0.46), o2 = vec3(0.15, 0.12, 0.40), o3 = vec3(0.06, 0.08, 0.32);
  vec3 c0 = mix(o0, s0, a1), c1 = mix(o1, s1, a2 * 0.85 + a1 * 0.15), c2 = mix(o1 * 0.8, s2, a1), c3 = mix(o2, s3, a1), c4 = mix(o3, s4, a1);
  vec3 zen = vec3(0.012, 0.030, 0.17);
  vec3 c = mix(c0, c1, smoothstep(0.0, 0.04, e));
  c = mix(c, c2, smoothstep(0.03, 0.10, e));
  c = mix(c, c3, smoothstep(0.08, 0.20, e));
  c = mix(c, c4, smoothstep(0.17, 0.36, e));
  c = mix(c, zen, smoothstep(0.32, 0.95, e));
  // 宵（2戦目、uEve）：日が沈んだ後。地平の太陽側にだけ橙〜桃の帯を残し、上ほど藍へ沈める（黒は置かない）
  c = mix(c, c * mix(vec3(0.50, 0.28, 0.46), vec3(0.13, 0.14, 0.40), smoothstep(0.0, 0.18, e)) * mix(0.45, 1.0, a2 * (1.0 - smoothstep(0.0, 0.08, e))), uEve);
#ifdef STAGE2
  // 夕（ステージ2 西日の通り。docs/89 S-1）：宵へ進んでも藍へ沈めず、地平の金 → 朱 → 上の葡萄茶で終える（ステージ3 の青紫と色相を分ける）。黒は置かない
  { float k2 = smoothstep(0.0, 1.0, uEve), up = smoothstep(0.0, 0.42, e);
    vec3 gold = vec3(2.3, 1.15, 0.34) * mix(0.55, 1.0, a1), shu = vec3(1.25, 0.30, 0.13) * mix(0.55, 1.0, a1), ebi = vec3(0.30, 0.07, 0.12), top = vec3(0.07, 0.03, 0.09);
    vec3 w = mix(gold, shu, smoothstep(0.0, 0.10, e)); w = mix(w, ebi, smoothstep(0.08, 0.30, e)); w = mix(w, top, smoothstep(0.28, 0.95, e));
    c = mix(c, w * mix(1.0, 0.62, k2 * up), 0.55 + 0.35 * k2); }
#endif
#ifdef STAGE3
  // 宵（ステージ3 ねぐらの川）：日没直後の桃を地平に細く残し、上へ群青 → 藍。uEve が進むほど青く（黒は置かない）
  { float bl = smoothstep(0.30, 1.0, uEve), up = smoothstep(0.02, 0.40, e);
    vec3 ultra = mix(vec3(0.20, 0.30, 0.95), vec3(0.04, 0.08, 0.42), up);
    float band = (1.0 - smoothstep(0.0, 0.07, e)) * (0.35 + 0.65 * a2);
    c = mix(c, ultra * (0.55 + 0.45 * smoothstep(0.0, 0.5, e)) + vec3(1.05, 0.44, 0.40) * band * (1.0 - 0.6 * bl), bl * 0.88); }
#endif
  return c;
}
#ifdef STAGE5
#define S5GL * (1.0 - uS5.x)
#else
#define S5GL
#endif
#ifdef STAGE3
vec3 skyGlow(vec3 d){ float cs = max(dot(normalize(d), uSunDir), 0.0); return (vec3(2.6, 1.25, 0.55) * pow(cs, 48.0) + vec3(0.9, 0.34, 0.22) * pow(cs, 7.0) * 0.55) * (1.0 - 0.8 * uEve) * (1.0 - 0.85 * smoothstep(0.1, 0.6, uEve)); }   // ステージ3：日没後は地平の白飛びを避けて光を落とす
#elif defined(STAGE7)
vec3 skyGlow(vec3 d){ float cs = max(dot(normalize(d), uSunDir), 0.0); return (vec3(0.62, 0.68, 0.86) * pow(cs, 60.0) * 0.8 + vec3(0.30, 0.36, 0.55) * pow(cs, 6.0) * 0.30 + vec3(0.16, 0.20, 0.32) * pow(cs, 3.0) * 0.12) * (0.25 + 0.75 * uS7.x) * (1.0 - 0.6 * uS7.z); }   // ステージ7：月の暈（銀青。雲に呑まれると弱まる）
#else
vec3 skyGlow(vec3 d){ float cs = max(dot(normalize(d), uSunDir), 0.0); return (vec3(2.6, 1.25, 0.55) * pow(cs, 48.0) + vec3(0.9, 0.34, 0.22) * pow(cs, 7.0) * 0.55) * (1.0 - 0.8 * uEve) S5GL; }
#endif
#ifdef STAGE7
#undef skyBase
// ステージ7「甍の道」の月夜（docs/137 ST7）：地平は鈍い青灰（下の町の灯でわずかに暖かい）、上は藍。月の側は少し明るい。雨の前（z）は全体を沈め、地平を灰へ。黒は置かない
vec3 s7Night(vec3 d){ float el = clamp(d.y, 0.0, 1.0);   // AR7（docs/148 §4）：新海の夜＝黒でなく深い群青。地平は明るい青に下の町の灯の暖み、月の側は銀の霞
  float ms = pow(max(dot(normalize(d.xz + vec2(1e-5)), normalize(uSunDir.xz)), 0.0), 2.0), mk = 0.35 + 0.65 * uS7.x;
  vec3 hz = vec3(0.055, 0.115, 0.270) + vec3(0.070, 0.032, 0.012) * (1.0 - smoothstep(0.0, 0.03, el)) + vec3(0.040, 0.060, 0.100) * ms * mk;
  vec3 mid = vec3(0.030, 0.062, 0.185) + vec3(0.020, 0.030, 0.060) * ms * mk, top = vec3(0.008, 0.020, 0.090);
  vec3 c = mix(hz, mid, smoothstep(0.0, 0.20, el)); c = mix(c, top, smoothstep(0.18, 0.90, el));
  return mix(c, mix(c, vec3(0.060, 0.064, 0.078) * (1.0 - 0.5 * el), 0.6), uS7.z); }
vec3 skyBase(vec3 d){ return mix(skyBaseDusk(d), s7Night(d), uS7.y); }
#endif
#ifdef STAGE5
#undef skyBase
vec3 s5Horizon(vec3 d){ float el = clamp(d.y, 0.0, 1.0), eye = uS5.y;   // 嵐の地平：藍と灰（眼では群青）。灯台の側（道の先）が少し明るい
  vec3 hz = mix(vec3(0.085, 0.100, 0.150), vec3(0.060, 0.090, 0.210), eye), top = mix(vec3(0.012, 0.016, 0.038), vec3(0.010, 0.030, 0.130), eye);
  float fwd = pow(max(dot(normalize(d.xz + vec2(1e-5)), vec2(0.0, -1.0)), 0.0), 3.0); hz += vec3(0.05, 0.05, 0.07) * fwd * (1.0 - eye);
  return mix(hz, top, smoothstep(0.0, 0.55, el)); }
vec3 skyBase(vec3 d){ return mix(skyBaseDawn(d), s5Horizon(d), uS5.x); }
#endif
#endif
vec3 skyGrad(vec3 d){ return skyBase(d) + skyGlow(d); }
#ifdef NIGHT
// 夜の点光源：uLP＝位置と半径（負＝下向きの街灯）、uLC＝色（HDR）と霧の中の光の量
uniform vec4 uLP[NL]; uniform vec4 uLC[NL]; uniform float uScat, uRain;
vec3 lampLight(vec3 p, vec3 n){ vec3 o = vec3(0.0);
  for (int i = 0; i < NL; i++){ vec4 L = uLP[i]; float R = abs(L.w); if (R < 0.01) continue; vec3 d = L.xyz - p; float l = length(d); if (l > R) continue;
    vec3 dn = d / l; float a = 1.0 - l / R; float k = a * a / (1.0 + l * l * 0.35); float w = 0.18 + 0.82 * max(dot(n, dn), 0.0); if (L.w < 0.0) w *= smoothstep(0.0, 0.55, dn.y);
    o += uLC[i].rgb * k * w; }
  return o; }
// 霧雨の中の光：点光源の周りの光の量を視線に沿って積分（閉じた式。1/(h^2+s^2) の積分＝atan）。灯りの周りに光の暈ができる
vec3 lampScatter(vec3 ro, vec3 rd, float t){ vec3 o = vec3(0.0);
  for (int i = 0; i < NL; i++){ vec4 L = uLP[i]; if (abs(L.w) < 0.01 || uLC[i].a <= 0.0) continue; vec3 q = L.xyz - ro; float b = dot(q, rd); float h = sqrt(max(dot(q, q) - b * b, 0.0) + 0.09);
    float I = (atan((t - b) / h) - atan(-b / h)) / h; o += uLC[i].rgb * uLC[i].a * I * exp(-length(q) * 0.012 - h * 0.30); }   // h：光と視線の距離。離れた光は効かない（全体に一様なベールを作らない）
  return o * uScat; }
#endif
`;

// 画面を塞ぐ物を抜く（docs/01 2026-12-07 の 2）：街の形は材質ごとに 1 つへ束ねてあるので、物ごとに消せない。画素ごとに決める。
//   (1) カメラの置き場から uCutC.w m 以内の物（提灯・軒・梁・看板にカメラが入る＝画面が一色になる）、(2) カメラから主人公・番の相手の胸へ向かう錐（半径 0.35m → 相手の手前で 1.1m）の中で、
//   相手より 0.9m 以上手前の物。どちらも路面と縁石（高さ 0.35m 未満）は残す。抜き方は網目（画素ごとの雑音で捨てる）で、縁は 0.6〜0.9m かけてなじむ。中は全部抜く（1 割残すと、網目の残りが青白い幽霊に見えた＝shots/mob_t2 の 21〜30 コマの提灯）。
//   影の地図は抜かない（影は残る）。映り込みの描画でも同じ所が抜ける（置き場は本物のカメラ＝uCutC）。
export const GLSL_CUT = /* glsl */`
uniform vec4 uCutH, uCutE, uCutC;
float cutCone(vec3 w, vec4 T) { if (T.w < 0.5) return 0.0; vec3 tv = T.xyz - uCutC.xyz; float L = length(tv); vec3 d = tv / max(L, 1e-3), cv = w - uCutC.xyz; float al = dot(cv, d);
  if (al <= 0.0) return 0.0; float rad = mix(0.35, 1.1, clamp(al / L, 0.0, 1.0)), pd = length(cv - d * al); return (1.0 - smoothstep(rad, rad + 0.6, pd)) * (1.0 - smoothstep(L - 1.5, L - 0.9, al)); }
void cutWorld(vec3 w) { if (uCutC.w <= 0.0 || w.y < 0.35) return; float k = 1.0 - smoothstep(uCutC.w, uCutC.w + 0.9, length(w - uCutC.xyz)); k = max(k, max(cutCone(w, uCutH), cutCone(w, uCutE)));
  if (k <= 0.0) return; float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (k > 0.97 || k > n) discard; }
`;
export const GLSL_FOG = /* glsl */`
uniform float uFogDen;
#ifdef NIGHT
// 夜の霧雨：色は「その方角の地平の空」（街の灯に染まった低い雲の色）。灯りの暈を足す
vec3 applyFog(vec3 col, vec3 wpos){
  vec3 v = wpos - cameraPosition; float d = length(v); v /= d;
  float hf = exp(-max(wpos.y, 0.0) * 0.03);
  float f = 1.0 - exp(-d * uFogDen * mix(0.5, 1.0, hf));
  vec3 fd = normalize(vec3(v.x, 0.0, v.z)); fd.y = 0.05 + max(v.y, 0.0) * 0.5;
  vec3 fc = skyBase(fd) * 0.80;
  f = min(f, 0.95);
  return mix(col, fc, f) + lampScatter(cameraPosition, v, d);
}
#else
// 方向つきの霞：色は「その方角の地平の空」。太陽の方向ほど暖かく明るい。高い所ほど薄い
vec3 applyFog(vec3 col, vec3 wpos){
  vec3 v = wpos - cameraPosition; float d = length(v); v /= d;
  float hf = exp(-max(wpos.y, 0.0) * 0.022);
  float f = 1.0 - exp(-d * uFogDen * mix(0.45, 1.0, hf));
  vec3 fd = normalize(vec3(v.x, 0.0, v.z)); fd.y = 0.085 + max(v.y, 0.0) * 0.5;
#ifdef STAGE7
  fd.y = 0.025 + max(v.y, 0.0) * 0.5; vec3 fc = skyBase(fd) * 1.35 + skyGlow(fd) * 0.22;
  f = 1.0 - exp(-d * uFogDen * mix(0.45, 1.0, hf) - max(d - 70.0, 0.0) * 0.009);   // 70m より先（甍の海の奥・丘の町）だけ霞を足す＝中景（道と灯）と遠景を分ける（T8）   // AR7（docs/148 §6）：霞は地平の空の色そのもの（遠景を一段明るく＝中景と遠景を分ける）
#else
  vec3 fc = skyBase(fd) * 0.80 + skyGlow(fd) * 0.10;
#endif
  f = min(f, 0.93);
  return mix(col, fc, f);
}
#endif
`;

export const GLSL_SHADOW = /* glsl */`
uniform sampler2D uShadowMap; uniform mat4 uShadowMat; uniform vec2 uShadowTexel; uniform float uShadowOn; uniform vec2 uWrap; uniform float uShadowN;
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }${TSUJI ? `
uniform sampler2D uTsSh2, uTsSh3, uTsSh4, uTsSh5, uTsSeq; uniform float uTsN;   // ?tworld=1：重ね（P2・P3）の影の地図、区間ごとの部品の表（0＝P1・1＝P2・2＝P3）、表の長さ
float tsTap(sampler2D m, vec3 p, float a){ float s = 0.0; for (int i = 0; i < 12; i++){ if (float(i) >= uShadowN) break; float r = sqrt((float(i) + 0.5) / uShadowN) * 5.5; float th = a + float(i) * 2.39996; s += step(p.z - 0.0012, texture2D(m, p.xy + vec2(cos(th), sin(th)) * r * uShadowTexel).r); } return s / uShadowN; }` : ''}
// 柔らかい影：12 点のらせん標本（画素ごとに回す）。半影は約 0.3m
float shadowAt(vec3 wpos, vec3 n){
  if (uShadowOn < 0.5) return 1.0;
${TSUJI ? `  float tsn = uWrap.y > 0.0 ? floor((uWrap.x - wpos.z) / uWrap.y) : 0.0;   // その z の区間の番号（折り返す前）
` : ''}  if (uWrap.y > 0.0) wpos.z = uWrap.x - mod(uWrap.x - wpos.z, uWrap.y);   // 繰り返した区間：元の区間の影を読む
  vec4 sc = uShadowMat * vec4(wpos + n * 0.07 + uSunDir * 0.05, 1.0);
  vec3 p = sc.xyz * 0.5 + 0.5;
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) return 1.0;
  float a = hash12(gl_FragCoord.xy) * 6.2832, s = 0.0;
  for (int i = 0; i < 12; i++){
    if (float(i) >= uShadowN) break;   // 低い段は 6 点（同じらせんを半分の数で）
    float r = sqrt((float(i) + 0.5) / uShadowN) * 5.5; float th = a + float(i) * 2.39996;
    vec2 o = vec2(cos(th), sin(th)) * r * uShadowTexel;
    s += step(p.z - 0.0009, texture2D(uShadowMap, p.xy + o).r);
  }
${TSUJI ? `  { float b = s / uShadowN, k = texelFetch(uTsSeq, ivec2(int(clamp(tsn, 0.0, uTsN - 1.0)), 0), 0).r * 255.0; if (k > 3.5) b = tsTap(uTsSh5, p, a); else if (k > 2.5) b = tsTap(uTsSh4, p, a); else if (k > 1.5) b = min(b, tsTap(uTsSh3, p, a)); else if (k > 0.5) b = min(b, tsTap(uTsSh2, p, a)); return b; }   // P4・P5：土台の影の代わりに、左を畳んだ土台＋重ねの影
` : ''}  return s / uShadowN;
}
`;

// 坂（ステージ1、docs/78 §26）：道は平らなまま作り、描く時だけ曲げる。カメラから道の先 34m までは平ら（二人と登場する相手の立つ所。相手は最大 26m 先から来る＝combat.js ARRIVE）、
//   その先は 40m かけて勾配 uBend へ移って下る（家並みが段々に沈み、先の空と海が開く）。後ろ（坂の上）は 0.6 倍で上る。影・光・霞は曲げる前の位置で計算する（影の地図は平らな街で描く）
export const GLSL_BEND = NOON_DEF + TR_DEF + GLSL_TERRAIN + /* glsl */`
uniform float uBend;
vec3 bendW(vec3 w){${TR_ON ? '\n  w.y += terrH(w.z + tAnc) - uTerrP.w;' : ''}
#ifdef NOON
  float dz = w.z - cameraPosition.z, a = max(-dz - 34.0, 0.0), b = max(dz - 34.0, 0.0);
  float ra = a < 40.0 ? a * a / 80.0 : a - 20.0, rb = b < 40.0 ? b * b / 80.0 : b - 20.0;
  w.y += uBend * (0.6 * rb - ra);
#endif
  return w;
}`;
// 風で揺れる物（ステージ1）：aSw＝(しなりの重み 0〜1, 種類×10＋位相, 横の位置 0〜1, 吊り元からの距離 m)。風の強さ uWindLvl が 0 なら動かない（凪）。
//   風向き：海（道の先、−z）から坂の上（+z）へ、少し +x。画面に線や筋は出さない＝揺れは物の形だけで見せる（オーナー、docs/87 §1）
export const GLSL_SWAY = /* glsl */`
uniform float uClothFold; uniform float uWindLvl; uniform float uTime; uniform vec3 uWDir, uWDir4; uniform float uGust, uNagiT; uniform vec4 uNagi, uNagiPush; uniform float uTanz;
vec3 WDIR, W4;   // 風下の向き（wind_state.js の uWDir。合図が無ければ前の固定の向き (0.21, 0, 0.978)）
vec3 swayCore(vec4 s, vec3 p, float t, float L);
// 凪（docs/93 §7.3 P0-3）：二人の中ほどから半径 6m の球の中は、時計 uNagiT（止まっていく）で揺れを求める＝その時の形のまま空中で止まる。縁 4.5〜6.5m でなじませる。
//   斬りで戻る時は、止めていた分を早送りしつつ、刃の向き uNagiPush へ押し流す
vec3 swayOff(vec4 s, vec3 p){
  WDIR = uWDir; W4 = uWDir4;
  float L = clamp(uWindLvl * (1.0 + 0.45 * uGust) + 0.08 * uGust * step(0.001, uWindLvl), 0.0, 1.0);   // 突風（'wind:gust'）で強さを上乗せ
  // 12 電柱の短冊（道程。s.z＝番号＋横の位置×0.5）：倒したセットの数 uTanz より番号が小さい物だけが揺れる。凪の段でも読めるよう、揺れの強さは 0.42 から（その先は風の強さのまま）。揺れ方は 3 の短冊
  if (s.y >= 120.0 && s.y < 130.0) { float act = clamp(uTanz - floor(s.z), 0.0, 1.0); L = max(L, 0.42) * act; s = vec4(s.x, s.y - 90.0, fract(s.z) * 2.0, s.w); }
  if (L <= 0.001 || s.x <= 0.0) return vec3(0.0);
  float fz = uNagi.w > 0.0 ? uNagi.w * (1.0 - smoothstep(4.5, 6.5, distance(p, uNagi.xyz))) : 0.0;
  vec3 o = swayCore(s, p, mix(uTime, uNagiT, fz), L);
  if (uNagiPush.w > 0.0) o += uNagiPush.xyz * (uNagiPush.w * uNagiPush.w * min(s.x, 1.0) * 0.35 * (1.0 - smoothstep(4.5, 8.0, distance(p, uNagi.xyz))));
  return o;
}
vec3 swayCore(vec4 s, vec3 p, float t, float L){
  float kind = floor(s.y / 10.0), ph = s.y - kind * 10.0, w = s.x;
  float L0 = L;   // 突風込みの生の強さ（ステージ4の吊り物は動き出しの段を使わない）
  // 物ごとの動き出し（docs/87 §5.1 の段の順を、一つの値のまま出す）：短冊 0.05（段 1）・木と草 0.15・洗濯物 0.25（段 3）・幟 0.35（段 4）。その先は 1 まで直線で強まる
  float on = kind < 1.5 ? 0.35 : kind < 2.5 ? 0.25 : kind < 3.5 ? 0.05 : kind > 5.5 ? (kind < 6.5 ? 0.12 : 0.08) : 0.15;
  L = clamp((L - on) / (1.0 - on), 0.0, 1.0); if (L <= 0.0) return vec3(0.0);
  vec3 up = vec3(0.0, 1.0, 0.0), side = vec3(WDIR.z, 0.0, -WDIR.x);
  float g = 0.82 + 0.18 * sin(t * 0.43 + ph * 0.7) * sin(t * 0.17 + 1.3);   // ゆっくりした息（突風の強弱）
  if (kind > 9.5 && kind < 10.5) {   // 10 薄・河原の草（ステージ3）：頂が風下へ倒れ、風上（−z）から順に波が来る。強い風では一斉に倒れる。w＝丈の重み（頂 1）
    float wv = 0.5 + 0.5 * sin(t * (1.1 + 2.4 * L) - p.z * 0.30 + p.x * 0.11 + ph);
    return w * L * (WDIR * (0.10 + 0.50 * wv * g + 0.25 * L) + side * 0.12 * sin(t * (1.6 + 2.2 * L) + ph * 1.3 + p.z * 0.17));
  }
  if (kind < 3.5) {   // 1 幟・2 洗濯物・3 風鈴の短冊：吊り元（横の棒）を軸に風下へ回って持ち上がり、波打つ
    float r = s.w;                                      // 吊り元からの距離（m）
    float th = (kind < 1.5 ? 1.05 : kind < 2.5 ? 0.85 : 0.95) * pow(L, 0.8) * g;
    th *= 1.0 - 0.45 * max(0.0, abs(WDIR.x) - 0.25) / 0.75;   // 横風（'wind:dir' が追い風寄り）では振れが画面の横に出て板のように見えるので、振れ角を最大 45% 控える（既定の向きでは 1）
    th += (kind < 2.5 ? 0.10 : 0.35) * L * sin(t * (1.6 + 2.4 * L) + ph);          // 揺り戻し
    vec3 o = WDIR * (r * sin(th)) + up * (r * (1.0 - cos(th)));
    float fl = sin(t * (3.5 + 7.0 * L) - r * 3.4 + ph + s.z * 2.0) * (kind < 1.5 ? 0.05 : 0.07) * L * w;   // はためき（布の面に直交）
    vec3 nrm = WDIR * cos(th) - up * sin(th);
    if (kind > 1.5 && kind < 2.5) fl += sin(3.14159 * s.z) * 0.10 * L * w;           // 洗濯物は膨らむ
    vec3 sd = side * (r * (kind < 1.5 ? 0.16 : kind < 2.5 ? 0.20 : 0.25) * L * (0.6 + 0.4 * g) * sin(t * (0.9 + 1.4 * L) + ph * 1.3));   // 横への振れ：正面から見る遊びのカメラでも揺れが読めるよう、風下へ持ち上がるのに加えて、向きが振れる（吹き流しの首振り）
    return o + nrm * fl + sd;
  }
  if (kind > 7.5) {   // 8 工事のシート・9 吊り物（看板・傘・ロープ・旗。ステージ4）：風が強い前提（動き出し 0）。風の向きは雨と同じ斜め（W4）
    vec3 sd4 = vec3(W4.z, 0.0, -W4.x);
    float L4 = L0, g4 = 0.7 + 0.3 * sin(t * 0.55 + ph * 0.7) * sin(t * 0.21 + 1.3) + 0.25 * sin(t * 1.9 + ph) * L4;   // 突風の息（強い時ほど速い息が乗る）
    if (kind < 8.5) {   // シート：足場に張った布。上と横の縁は留まっていて、中ほどが大きく膨らみ（面の向きの側へ吸われたり押されたり）、波打ってはためく。ph>=5 は面が +x を向く
      float face = ph >= 5.0 ? -1.0 : 1.0, php = ph >= 5.0 ? ph - 5.0 : ph, u = s.z, v = s.w;   // u：横 0〜1、v：上から 0〜1
      float pin = sin(3.14159 * clamp(u, 0.0, 1.0)) * smoothstep(0.0, 0.35, v) * (1.0 - 0.35 * smoothstep(0.8, 1.0, v));
      float bil = (0.45 + 0.55 * sin(t * (0.8 + 0.9 * L4) + php)) * g4;                     // 膨らみ：ゆっくり吸われては押される
      float fl = sin(t * (6.0 + 9.0 * L4) + u * 9.0 + v * 5.0 + php * 2.0) * 0.07 + sin(t * (3.1 + 4.0 * L4) - v * 6.0 + php) * 0.10;   // はためき（波が風下から風上へ）
      vec3 nf = vec3(face, 0.0, 0.0);
      return nf * (s.x * L4 * pin * (bil * 0.9 + fl)) + W4 * (s.x * L4 * pin * 0.18 * sin(t * (1.4 + 2.0 * L4) + php)) + up * (-0.06 * s.x * L4 * pin);
    }
    // 吊り物（看板・傘・ロープ・旗）：吊り元を軸に風下へ大きく振れる。s.x＝重さの逆数（軽いほど大きく）、s.w＝吊り元からの距離（m）
    float r = s.w, th = (0.55 + 0.35 * s.x) * pow(L4, 0.7) * g4 + (0.20 + 0.18 * s.x) * L4 * sin(t * (1.6 + 2.2 * L4) + ph);
    vec3 o = W4 * (r * sin(th)) + up * (r * (1.0 - cos(th)));
    vec3 sd = sd4 * (r * 0.22 * L4 * sin(t * (1.0 + 1.6 * L4) + ph * 1.3));
    float fl2 = sin(t * (4.0 + 8.0 * L4) - r * 3.0 + ph) * 0.05 * L4 * s.x;
    return o + sd + (W4 * cos(th) - up * sin(th)) * fl2;
  }
  if (kind > 5.5 && kind < 7.5) {   // 6 提灯・7 暖簾（ステージ2）：吊り元を軸に風下へ振れる。提灯は硬い箱の振り子（形は変えず、ゆっくり大きく）、暖簾は下が大きく翻る
    float r = s.w, lan = kind < 6.5 ? 1.0 : 0.0;
    float th = (lan > 0.5 ? 0.42 : 0.9) * pow(L, 0.8) * g + (lan > 0.5 ? 0.12 : 0.22) * L * sin(t * (lan > 0.5 ? 1.1 + 1.3 * L : 2.0 + 3.0 * L) + ph);
    vec3 o = WDIR * (r * sin(th)) + up * (r * (1.0 - cos(th)));
    vec3 sd = side * (r * (lan > 0.5 ? 0.42 : 0.45) * L * sin(t * (0.8 + 1.1 * L) + ph * 1.3));   // 横の振れ：風は道の奥から手前（カメラの方）へ吹くので、風下への振れは奥行きで画面に出ない。横へ 0.10・0.14 → 0.42・0.45（docs/78 §40）
    float fl = lan > 0.5 ? 0.0 : sin(t * (3.0 + 6.0 * L) - r * 3.0 + ph + s.z * 2.0) * 0.06 * L * w;
    return o + sd + (WDIR * cos(th) - up * sin(th)) * fl;
  }
  if (kind < 4.5) {   // 4 木：頂が風下へ傾き、ゆっくり揺れる
    return w * L * (WDIR * (0.10 + 0.05 * sin(t * (0.9 + 1.3 * L) + ph + p.x * 0.21)) + side * 0.05 * sin(t * (1.1 + 1.6 * L) + ph * 1.7 + p.z * 0.13));
  }
  // 5 草・生け垣：風下へ倒れ、風上から順に波が来る（草の波）
  return w * L * WDIR * (0.05 + 0.11 * (0.5 + 0.5 * sin(t * (1.4 + 2.6 * L) - p.z * 0.33 + p.x * 0.15 + ph)));
}`;
const VERT = /* glsl */`${TSUJI ? `
#ifdef TWBASE
uniform sampler2D uTsSeq; uniform float uTsN; uniform vec2 uWrap;   // ?tworld=1：土台の街の畳み（P4・P5 の区間の道の左と踏切）
#endif` : ''}
attribute float aE;
varying vec2 vUv; varying vec3 vW; varying vec3 vN; varying vec3 vC; varying float vE;${TR_ON ? ' varying float vTH;' : ''}
${GLSL_BEND}
#ifdef SWAY
attribute vec4 aSw;
varying float vLeaf; varying vec4 vSw;
${GLSL_SWAY}
#endif
${TR_ON ? 'attribute float aAnc;\n' : ''}void main(){
  vUv = uv; vC = color.rgb; vE = aE;${TR_ON ? ' tAnc = aAnc;' : ''}
  vec4 w = modelMatrix * vec4(position, 1.0);
${TSUJI ? `#ifdef TWBASE
  { float za = w.z${TR_ON ? ' + tAnc' : ''}; if (uWrap.y > 0.0) { float n = floor((uWrap.x - za) / uWrap.y), k = texelFetch(uTsSeq, ivec2(int(clamp(n, 0.0, uTsN - 1.0)), 0), 0).r * 255.0;
    if (k > 3.5 && abs(w.x) > 5.65) w.y -= 300.0; else if (k > 2.5) { if (w.x < -5.65) w.y -= 300.0; else if (w.x > 5.65) w.y -= 2.8; } } }   // P5（防波堤）：道の両側の地面を下へ。P4（土手の道）：左（川）は下へ、右は 2.8m 下げる（土手の下の町）
#endif
` : ''}#ifdef TERRAIN_VIEW
  { float za = tAnc != 0.0 ? w.z + tAnc : w.z, sx = -w.x; if (!(aE > 0.0004 && aE < 0.0006) && za > uViewZ.x && za < uViewZ.y && sx > uViewZ.z && sx < uViewZ.w) { if (tAnc != 0.0) { if (sx > 5.9) w.y -= 80.0; } else if (sx < 5.9) { if (w.y > 0.03) w.y = -0.6; } else { float gy = sx < 30.0 ? -1.0 - 0.45 * (sx - 5.5) : -12.03 - 0.22 * (sx - 30.0); w.y = min(w.y, gy - 0.6); } } }   /* 段々（頂点ごと）は谷の地面（stage6.js の GY）の下へ押し下げる＝台の端の切り口は数 m の崖で済む */   /* 据えた形は道の外（5.9 より谷側）だけ＝道の幅にかかる石段・擁壁・道の縁の灯籠と幟は畳まない（半分だけ畳むと伸びた板になった） */   // 見晴らし台（terrain.js の VIEW_ON の時だけ）：谷側（−x）の据えた形（家・灯籠・幟）はまるごと 80m 下へ、柵は道の下へ。段々（頂点ごとの形）は残す＝見下ろす斜面。aE＝0.0005 の形（見晴らし台の町・縁、stage6.js）は畳まない
#endif
#ifdef TERRAIN_LANE
  { float sx = w.x * uLaneX.z; if (w.z > uLaneZ.x && w.z < uLaneZ.y && w.y > 0.03 && ((sx > uLaneX.x && sx < uLaneX.y) || (tAnc != 0.0 && sx > 2.9 && sx < 6.6))) w.y = -0.6; }   /* 据えた形（谷側の電柱と腕木・灯籠。docs/147）は道の縁から 6.6m まで丸ごと畳む＝幹だけ畳んで腕木が宙に残らない */   // 横の帯の間：谷側の柵（親柱・笠木）を地面の下へ畳む（terrain.js の LANE_ON の時だけ）
#endif
#ifdef SWAY
  { vec3 w0 = w.xyz; w.xyz += swayOff(aSw, w.xyz); vSw = aSw;
    if (uClothFold > 0.5 && ((aSw.y >= 10.0 && aSw.y < 40.0) || (aSw.y >= 120.0 && aSw.y < 130.0))) { vec3 an = w0 + vec3(0.0, aSw.w, 0.0); float f = smoothstep(1.8, 3.4, length(an - cameraPosition)); w.xyz = mix(an, w.xyz, f); } }   // 近い布（幟・洗濯物・短冊）：カメラが吊り元の 3.4m 内へ来たら、面ごと吊り元の棒へ畳む（1.8m で消える）。網点で間引くと白い点の帯に見えた（docs/142 §8）
  vLeaf = (aSw.x > 0.0 && aSw.y >= 40.0 && aSw.y < 60.0) ? clamp((uWindLvl - 0.15) / 0.85, 0.0, 1.0) : 0.0;   // 木と草の葉のちらつき（下の FRAG）
#endif
  vW = w.xyz;${TR_ON ? ' vTH = terrH(w.z + tAnc);' : ''}
  vec3 nw = mat3(modelMatrix) * normal; float nl = dot(nw, nw);
  vN = nl > 1e-12 ? nw * inversesqrt(nl) : vec3(0.0, 1.0, 0.0);   // 長さ 0 の法線で NaN を出さない（docs/89 R-1：NaN がブルームの縮小で黒い円に広がった）
  gl_Position = projectionMatrix * viewMatrix * vec4(bendW(w.xyz), 1.0);
}`;

const FRAG = /* glsl */`
uniform sampler2D map; uniform sampler2D uDetail; uniform sampler2D uSkyTex; uniform sampler2D uSkyTex2; uniform sampler2D uNoise;
uniform vec3 uSunCol, uSkyCol, uGndCol, uWarmCol; uniform float uEmis, uDbg, uFlat, uTime, uDetailNear, uLit, uOut, uFlash, uTex, uTexLite, uTanz, uSpdBlur, uClothFold;
uniform vec4 uS3W, uS3F;
uniform vec3 uFxPos, uFxCol, uFxPos2, uFxCol2; uniform float uFxRad, uWorldSat, uWorldExpo;
varying vec2 vUv; varying vec3 vW; varying vec3 vN; varying vec3 vC; varying float vE;${TR_ON ? ' varying float vTH; uniform float uShadeH;' : ''}
uniform float uWindLvl;   // ステージ3の川面が読む（風の強さ）
// 手応えの光：刃の光の帯と火花が、近くの路面と壁を照らす（点光源2つ。距離の二乗で減衰、半径 uFxRad で 0）
vec3 fxLight(vec3 p, vec3 n){ vec3 o = vec3(0.0);
  vec3 d = uFxPos - p; float l = length(d); float a = max(0.0, 1.0 - l / uFxRad); o += uFxCol * a * a * (0.25 + 0.75 * max(dot(n, d / max(l, 1e-3)), 0.0));
  d = uFxPos2 - p; l = length(d); a = max(0.0, 1.0 - l / uFxRad); o += uFxCol2 * a * a * (0.25 + 0.75 * max(dot(n, d / max(l, 1e-3)), 0.0));
  return o; }
${GLSL_SKY}
${GLSL_FOG}
${GLSL_SHADOW}
#ifdef STAGE7
uniform vec4 uS7K; uniform float uS7Cut[12];
// AR7（docs/148 §3）：提灯の灯の溜まり。降り棟の外の低い提灯（区間の元の z で 3.2m ごと、左右互い違い。stage7.js の置き方と同じ式）と、
//   両脇の綱に吊った祭りの提灯の列（線の光、1.6m ごとの膨らみ）。区間の繰り返しは影と同じく uWrap で元の区間へ折り返す
vec3 s7Lamp(vec3 p, vec3 n){
  if (uWrap.y <= 0.0) return vec3(0.0);
  float zs = uWrap.x - mod(uWrap.x - p.z, uWrap.y), fade = (1.0 - smoothstep(60.0, 90.0, length(p - cameraPosition))) * (1.0 - smoothstep(4.0, 9.0, abs(p.y)));
  if (fade <= 0.0) return vec3(0.0);
  vec3 o = vec3(0.0); float k0 = floor((uWrap.x - 1.0 - zs) / 3.2);
  for (int j = 0; j < 3; j++) { float m = k0 + float(j) - 1.0, sd = mod(m, 2.0) < 0.5 ? -1.0 : 1.0;
    vec3 d = vec3(sd * 6.49, 0.75, uWrap.x - 1.0 - 3.2 * m) - vec3(p.x, p.y, zs); float l2 = dot(d, d);
    o += vec3(1.0, 0.50, 0.20) * max(dot(n, d * inversesqrt(l2)) * 0.7 + 0.3, 0.0) / (1.0 + l2 * l2 * 0.9); }
  float bump = 0.7 + 0.3 * cos((zs - uWrap.x) * 3.92699);
  for (int s = 0; s < 2; s++) { vec2 d = vec2((s == 0 ? -7.35 : 7.35) - p.x, 2.05 - p.y); float l2 = dot(d, d);
    o += vec3(1.0, 0.58, 0.26) * 0.9 * bump * max(dot(n.xy, d * inversesqrt(l2)) * 0.7 + 0.3, 0.0) / (1.0 + l2 * l2 * 0.08); }   // 届きは 3m ほど（道の真ん中を暖めない＝暗い瓦に暖の霞を掛けない）
  // 路地から立ち上る灯（下の障子と路地の提灯）：路地の縁の瓦と軒が暖かく染まる＝道を横切る暖の帯（月の銀の寒と対。S1 の家の影の帯の役）
  if (p.y > -1.2) for (int i = 0; i < 12; i++) { float c = uS7Cut[i]; if (c > 1e4) continue; float dd = abs(zs - c) - 1.35;
    if (dd > -0.3 && dd < 5.0) o += vec3(1.0, 0.48, 0.18) * (1.5 * exp(-max(dd, 0.0) * 2.6) + 1.1 * exp(-max(dd, 0.0) * 0.55) * smoothstep(1.8, 4.8, abs(p.x))) * (0.15 + 0.85 * max(n.y, 0.0)) * (1.0 - smoothstep(6.0, 9.0, abs(p.x))); }
  return o * fade * uS7K.y; }
#endif
#ifdef NIGHT
uniform sampler2D uRefl; uniform mat4 uReflMat; uniform float uMirrorPass;
// 雨の波紋：0.33m の升ごとに1滴。広がる輪の傾きを返す（路面の法線を揺らす＝映り込みが輪の形に崩れる）
vec2 h22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
vec2 ripples(vec2 p, float t){ vec2 g = floor(p), f = fract(p), acc = vec2(0.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){ vec2 o = vec2(float(i), float(j)); vec2 h = h22(g + o); vec2 c = o + h - f; float ph = fract(t * (0.55 + 0.5 * h.x) + h.y * 7.3);
    float d = length(c); float w = d - ph * 0.95; float ring = sin(w * 38.0) * exp(-w * w * 160.0) * (1.0 - ph) * (1.0 - ph); acc += c / max(d, 1e-3) * ring; }
  return acc; }
// 夜の照り返しの筋：映る灯りが縦に伸びる（方位に狭く高さに広い。濡れが浅いほど長い）
vec3 lampSpec(vec3 p, vec3 r, float gloss){ vec3 o = vec3(0.0); vec2 rh = normalize(r.xz + vec2(1e-5));
  for (int i = 0; i < NL; i++){ vec4 L = uLP[i]; if (abs(L.w) < 0.01) continue; vec3 d = L.xyz - p; float l = length(d); vec3 dn = d / l;
    float dAz = acos(clamp(dot(rh, normalize(dn.xz + vec2(1e-5))), -1.0, 1.0)), dEl = r.y - dn.y;
    float sAz = 0.16 / l + mix(0.045, 0.010, gloss), sEl = mix(0.42, 0.10, gloss);
    o += uLC[i].rgb * exp(-dAz * dAz / (sAz * sAz) - dEl * dEl / (sEl * sEl)) / (1.0 + l * l * 0.012); }
  return o; }
#endif
// ステージ4の停電：22m の街区ごとの乱数 b（0〜1）が停電の進み uOut を超えない街区の灯り（発光）が消える。JS の写し＝stage4.js の outage（night.js が点光源も同じ式で落とす）
float outageAt(float z){ float b = hash12(vec2(floor(z / 22.0), 7.0)); return smoothstep(uOut - 0.04, uOut + 0.04, b); }
vec2 skyUv(vec3 d){ float a = atan(d.x, -d.z); float el = asin(clamp(d.y, 0.0, 1.0)); return vec2(a / 6.2831853 + 0.5, sqrt(el / 1.5707963)); }
#ifdef SWAY
varying float vLeaf; varying vec4 vSw;
#endif
#ifdef NOON
uniform float uCloudT, uHaze; uniform vec2 uWind, uCloudOff;
// 雲の影（ステージ1）：地面に落ちる雲の影の斑。雲と同じ向き・同じ時計（uCloudT＝風の強さで進む）で動く＝凪では止まっている
float cloudShade(vec3 w){
  vec2 q = w.xz * 0.0042 - uCloudOff * 0.035;   // uCloudOff＝風の向き×速さの積み（wind_state.js。合図が無ければ uWind × uCloudT と同じ）
  float n = texture2D(uNoise, q + 0.37).a * 0.65 + texture2D(uNoise, q * 2.7 + 0.11).r * 0.35;
  return 1.0 - 0.45 * smoothstep(0.64, 0.76, n);
}
// 祭りの幟の柄（docs/87 §6.2 の紋：三つの風の渦を一本の線が切る。既存の家紋・巴と見分けるため、渦は輪の内に開いた三つの鉤、線は斜めの一本）。u：横 0〜1、v：上から 0〜1
vec3 noboriPat(float u, float v, vec3 base){
  vec3 ind = vec3(0.045, 0.07, 0.24), red = vec3(0.62, 0.11, 0.07);
  vec3 c = base;
  if (v < 0.085) return ind;                                         // 上の藍の帯
  if (v > 0.90) return mix(red, base, step(0.955, v) * 0.0);         // 裾の朱の帯
  if (u < 0.06) return ind * 1.3;                                     // 竿側の縁（乳）
  vec2 q = vec2((u - 0.5) * 0.62, (v - 0.30) * 2.4); float r = length(q), a = atan(q.y, q.x);
  float ring = smoothstep(0.022, 0.012, abs(r - 0.205));
  float arm = step(fract(a / 6.2831853 * 3.0 + r * 3.6), 0.20) * smoothstep(0.17, 0.15, r) * smoothstep(0.035, 0.05, r);
  float cut = smoothstep(0.016, 0.008, abs(q.x * 0.74 - q.y * 0.67)) * step(r, 0.25);
  c = mix(c, ind, max(ring, arm)); c = mix(c, red, cut);
  // 縦に並ぶ藍の点（文字ではない飾り）
  float dots = smoothstep(0.03, 0.02, length(vec2((u - 0.5) * 0.62, (fract(v * 7.0) - 0.5) * 2.4 / 7.0))) * step(0.52, v) * step(v, 0.86);
  return mix(c, ind, dots * 0.85);
}
#endif
vec3 skyFull(vec3 d){
#ifdef NOON
  return skyGrad(d);   // 昼は焼いた夕方の雲の絵を読まない（路面の照り返しに使うだけ）
#endif
  vec3 c = skyGrad(d); vec2 uv = skyUv(d);
  vec4 h = texture2D(uSkyTex2, uv); vec4 b = texture2D(uSkyTex, uv);
#ifdef STAGE5
  h *= 1.0 - uS5.x; b *= 1.0 - uS5.x;   // 嵐：焼いた夕の雲は映さない
#endif
#ifdef STAGE7
  // AR7（docs/148 §3）：瓦に映る雲は、空の本体（sky.js の CLOUD3）と同じ月夜の藍と銀の縁へ塗り替える（夕の橙の雲を映さない）
  { float cs = max(dot(normalize(d), uSunDir), 0.0), m7 = pow(cs, 14.0), m7b = pow(cs, 3.0), lh = dot(h.rgb * h.rgb * 6.0, vec3(0.30, 0.59, 0.11)), lb = dot(b.rgb * b.rgb * 6.0, vec3(0.30, 0.59, 0.11));
    vec3 body = vec3(0.105, 0.160, 0.320), rim = vec3(0.70, 0.78, 1.0) * (0.55 * m7 + 0.06 * m7b + 0.02) * (0.3 + 0.7 * uS7.x);
    c = c * (1.0 - h.a * 0.7) + body * (0.50 + 0.55 * min(lh, 1.5)) * h.a * 0.7 + rim * min(lh, 2.0) * 0.7;
    c = c * (1.0 - b.a) + body * (0.50 + 0.55 * min(lb, 1.5)) * b.a + rim * min(lb, 2.0);
    return c; }
#endif
#ifdef STAGE3
  // 焼いた雲は夕の橙のまま。宵が進んだら藍へ塗り替える（空の本体 sky.js の CLOUD3 と同じ。川面と水たまりに映る雲）
  { float k3 = smoothstep(0.25, 0.95, uEve); vec3 rc = vec3(0.26, 0.38, 1.0);
    vec3 hc = h.rgb * h.rgb * 6.0, bc = b.rgb * b.rgb * 6.0;
    hc = mix(hc * mix(vec3(1.0), vec3(0.30, 0.26, 0.52), uEve), rc * (dot(hc, vec3(0.30, 0.59, 0.11)) * mix(0.30, 0.085, k3) + 0.012 * k3), k3);
    bc = mix(bc * mix(vec3(1.0), vec3(0.30, 0.26, 0.52), uEve), rc * (dot(bc, vec3(0.30, 0.59, 0.11)) * mix(0.30, 0.085, k3) + 0.012 * k3), k3);
    c = c * (1.0 - h.a) + hc; c = c * (1.0 - b.a) + bc; return c; }
#endif
  c = c * (1.0 - h.a) + h.rgb * h.rgb * 6.0;
  c = c * (1.0 - b.a) + b.rgb * b.rgb * 6.0;
  return c;
}
#ifdef ROAD
uniform float uSeam;
// 路面の継ぎ目（docs/81 §4.2、docs/78 §24）：道を横切る縁を不揃いな間隔で置く（平均 約 2.35m。区切り 2.0m ごとに 85% で 1 本、位置は区切りの中で揺らす）。
//   全幅の目地（8 割）と、補修の継ぎの縁（途中まで、2 割）。速さは「縁が視野の一点を横切る頻度」で感じる（Larish & Flach 1990）ので、流れの速さに比例して縁の数が増える。
//   x＝幅の外の道（|x|>5.6）には出さない。画素より細い所は濃さで表し（ちらつかない）、45m より先は消す。JS の写し＝world.js の roadSeams（音と測り）
vec2 roadSeam(vec3 w){
  float fw = max(fwidth(w.z), 1e-4), dist = length(w - cameraPosition), c0 = floor(w.z / 2.0), dk = 0.0, lip = 0.0;
  for (int k = -1; k <= 1; k++) { float c = c0 + float(k);
    float h1 = hash12(vec2(c, 1.0)), h2 = hash12(vec2(c, 2.0)), h3 = hash12(vec2(c, 3.0)), h4 = hash12(vec2(c, 4.0));
    if (h2 < 0.15) continue;
    float x0 = -5.6, x1 = 5.6; if (h2 > 0.85) { x0 = -5.6 + h4 * 6.0; x1 = x0 + 2.2 + 3.5 * h3; }
    float span = smoothstep(x0 - 0.02, x0 + 0.02, w.x) * (1.0 - smoothstep(x1 - 0.02, x1 + 0.02, w.x));
    float zc = (c + 0.12 + 0.76 * h1) * 2.0 + 0.035 * sin(w.x * 1.3 + c * 1.7), s = w.z - zc, d = abs(s), hw = 0.022 + 0.028 * h3;
    float cov = clamp((hw + 0.5 * fw - d) / fw, 0.0, 1.0) * min(1.0, 2.0 * hw / fw);
    float lp = clamp((0.035 + 0.5 * fw - abs(s - hw - 0.035)) / fw, 0.0, 1.0) * min(1.0, 0.07 / fw);
    dk = max(dk, cov * span); lip = max(lip, lp * span * (1.0 - cov)); }
  float far = smoothstep(48.0, 32.0, dist); return vec2(dk, lip) * far;
}
// 路面を横切る影の帯（質感 A の層 band、docs/121 A-5）：電柱・欄干・提灯の列が路面に落とす柔らかい影。世界に固定＝流速に合った拍で画を横切り、止まれば止まる。
//   間隔 uSkBand.y ごとに 1 本、位置と幅は区切りごとに揺らす。5 本に 1 本は太い（電柱）。縁は幅の半分をかけてなじませる（刃の影より柔らかく、明暗の差も小さく）。?sk=band で 0＝元の見え方
uniform vec4 uSkBand, uSkTell; uniform float uSkCon;   // uSkCon：陰の中の路面の明暗の差を上げる量（質感 A の層 shade。0＝元の見え方）
float skBand(vec3 w){
  if (uSkBand.x == 0.0 || abs(w.x) > 5.9) return 0.0;
  float P = uSkBand.y, z = w.z + w.x * uSkBand.w, c = floor(z / P), h = hash12(vec2(c, 9.0)), h2 = hash12(vec2(c, 11.0));
  float big = step(0.8, h2), hw = uSkBand.z * (0.75 + 0.5 * h) * (1.0 + 0.9 * big), zc = (c + 0.35 + 0.3 * h2) * P, d = abs(z - zc);
  float b = 1.0 - smoothstep(hw * 0.45, hw, d);
  return b * (1.0 + 0.3 * big) * (1.0 - smoothstep(38.0, 60.0, length(w - cameraPosition))) * (1.0 - 0.5 * uSkTell.w * (1.0 - smoothstep(uSkTell.z * 0.7, uSkTell.z * 1.4, length(w.xz - uSkTell.xy))));   // 予兆の間は相手のまわりで 50% まで和らげる（予兆の読みを落とさない。docs/121 A-5 §5）
}
#endif
${GLSL_CUT}
void main(){
  cutWorld(vW);
  vec2 uvT = vUv;
#ifdef SWAY
  if (vLeaf > 0.0) uvT += (texture2D(uNoise, vW.xz * 0.9 + vW.y * 0.6 + vec2(uTime * (0.25 + 0.9 * vLeaf), 0.0)).rg - 0.5) * 0.0024 * vLeaf;   // 葉擦れ：葉の絵をわずかにずらす（風が無ければ動かない）
#endif
  vec4 t = texture2D(map, uvT);
#ifdef ALPHATEST
  if (t.a < 0.5) discard;
  float em = 0.0;
#else
  float em = t.a * vE;
#endif
  vec3 n = normalize(vN + vec3(0.0, 1e-6, 0.0));
#ifdef DOUBLE
  if (!gl_FrontFacing && !(vE > 0.5)) n = -n;   // 樹冠（vE＝1、world.js の tree）は頂点の法線＝塊の丸み。裏でも反さない（二枚の交差で明暗が直線で割れていた原因。docs/78 §46）
#endif
#ifdef NIGHT
  if (uMirrorPass > 0.5 && vW.y < 0.15 && abs(n.y) > 0.7) discard;   // 映り込みの描画：路面に敷いた物（標示・線路・板）は映さない
#endif
  vec3 alb = t.rgb * vC;
#ifdef NIGHT
  if (uOut > 0.0) em *= mix(outageAt(vW.z), 1.0, step(2.9, em));   // 停電（ステージ4）：灯りの発光が街区ごとに消える。工事灯（発光 2.9 以上）だけが残る
#endif
#if defined(SWAY) && defined(NOON)
  if (vSw.y >= 10.0 && vSw.y < 20.0) alb = noboriPat(vSw.z, vSw.w / 2.8, alb);
  if (vSw.y >= 120.0 && vSw.y < 130.0) {   // 電柱の短冊：まだの組は生成りの紙、倒した組は五色（紅・青白・橙・金・藍。主の一枚は紅）
    float ti = floor(vSw.z + 0.001), a = clamp(uTanz - ti, 0.0, 1.0), m5 = ti - 5.0 * floor(ti / 5.0);
    vec3 c5 = m5 < 0.5 ? vec3(0.80, 0.10, 0.07) : m5 < 1.5 ? vec3(0.55, 0.78, 0.98) : m5 < 2.5 ? vec3(0.98, 0.42, 0.08) : m5 < 3.5 ? vec3(0.98, 0.74, 0.22) : vec3(0.10, 0.14, 0.46);
    if (ti > 9.5) c5 = vec3(0.86, 0.08, 0.05);
    alb = mix(vec3(0.90, 0.88, 0.84), c5, a); }
#endif
#ifdef SWAY
  if (vSw.y >= 60.0 && vSw.y < 70.0) { float lit = smoothstep(0.0, 0.06, uLit - (vSw.y - 60.0) / 6.4); em *= lit; alb *= mix(0.5, 1.0, lit); }   // 提灯：位相の順に灯る（ステージ2）
#endif
  if (uFlat > 0.5) { alb = vC * vec3(0.62, 0.60, 0.58); em = 0.0; }
#ifdef STAGE7
  // ステージ7（docs/137 ST7 §14）：走る面（瓦の道、|x|≤6.05・高さ −0.075〜0.012）の丸瓦の縞は、遠いほど法線を上へ・色を平均へ寄せる（幾何の縞はミップが効かずモアレになる。14〜42m でなじむ）
  { float fk = smoothstep(14.0, 42.0, length(vW - cameraPosition)) * (1.0 - step(6.05, abs(vW.x))) * step(-0.075, vW.y) * step(vW.y, 0.012) * (1.0 - step(0.5, vE));
    n = normalize(mix(n, vec3(0.0, 1.0, 0.0), fk)); alb = mix(alb, vec3(0.20, 0.21, 0.245), fk * 0.75); }
#endif
#ifdef STAGE7
  // AR7（docs/148 §3）：瓦の質（新しい絵は無し。世界の座標と uNoise から）。瓦の色の面（頂点色が青み・上を向く・光らない）に、
  //   (1) 瓦一枚ごとの色の揺れ（いぶし銀の青み〜灰の暖み、まれに茶の差し替え）、(2) 重なりの継ぎ目（暗い線と明るい唇）、(3) 地衣（黄緑の斑）と水の染み、
  //   (4) 一枚ごとの照りの強さと法線の傾き（下の空の映りと月の筋が瓦ごとにばらける＝光の粒）。遠いほど模様を薄める（モアレを出さない）
  float s7T = 0.0, s7G = 0.0; vec3 s7N = n;
  if (vC.b > vC.r * 1.04 && vE < 0.5 && n.y > 0.3 && uFlat < 0.5) {
    s7T = 1.0;
    if (uS7K.w > 0.5 && abs(vW.x) < 6.0 && n.y > 0.97 && vW.y > -0.08 && vW.y < 0.1) {
      // 遊ぶ面の本瓦（docs/148 §6、統括の差し戻し「縞 1 本が脚の太さ」）：丸瓦の列 0.20m ごと（丸瓦の幅 0.12m、間は平瓦の溝）、瓦一枚 0.24m。
      //   形は平らな面で、丸みは法線と陰で描く。画素より細かくなる所（遠く）は平均の色と上向きの法線へなじませる
      float u = vW.x / 0.20, cu = floor(u), fu = fract(u) - 0.5, fwu = fwidth(u), aaR = clamp(1.0 - (fwu - 0.22) / 0.30, 0.0, 1.0);
      float RW = 0.30, tq = clamp(fu / RW, -1.0, 1.0), onR = 1.0 - smoothstep(RW - 0.05, RW + 0.03, abs(fu)), g = clamp((abs(fu) - RW) / (0.5 - RW), 0.0, 1.0);
      vec3 nR = normalize(vec3(tq * 0.9, sqrt(max(1.0 - tq * tq, 0.0)) + 0.2, 0.0)), nG = normalize(vec3(-sign(fu) * 0.22 * (1.0 - g), 1.0, 0.0));
      vec3 nn = normalize(mix(nG, nR, onR));
      float zz = vW.z / 0.24 + (onR > 0.5 ? 0.0 : 0.5) + hash12(vec2(cu, 5.0)) * 0.7, row = floor(zz), fz = fract(zz);
      float h1 = hash12(vec2(cu, row) + 3.7), h2 = hash12(vec2(cu, row) + 9.1), h3 = hash12(vec2(cu, row) * 0.37 + 1.3);
      vec3 tone = mix(vec3(0.95, 0.99, 1.05), vec3(1.03, 1.0, 0.96), h2) * (0.86 + 0.28 * h1); if (h3 > 0.965) tone *= vec3(1.16, 1.04, 0.88);
      float jn = 1.0 - smoothstep(0.0, 0.14, fz), lip = smoothstep(0.80, 1.0, fz), aoG = mix(0.50 + 0.50 * smoothstep(0.0, 0.7, g), 1.0, onR);
      float aaZ = clamp(1.4 - fwidth(zz) * 2.5, 0.0, 1.0) * aaR;
      vec3 albR = alb * mix(0.62 * aoG, 1.28 * (0.82 + 0.18 * nR.y), onR) * tone * mix(1.0, (1.0 - 0.45 * jn) * (1.0 + 0.20 * lip), aaZ);
      float bl = texture2D(uNoise, vW.xz * 0.045 + 0.13).a, bl2 = texture2D(uNoise, vW.xz * 0.16 + 0.41).r, bl3 = texture2D(uNoise, vW.xz * 0.9 + 0.27).g, lich = smoothstep(0.62, 0.86, bl) * (0.5 + 0.5 * bl3) * (1.0 - 0.5 * onR);
      alb = mix(alb * 0.98, albR, aaR) * mix(vec3(1.0), vec3(1.16, 1.12, 0.66), lich * 0.6) * (0.86 + 0.26 * bl2);
      s7G = mix(0.55, (0.40 + 0.60 * h1) * mix(0.55, 1.0, onR), aaR) * (1.0 - 0.8 * lich) * (1.0 - 0.6 * jn * aaZ);
      n = normalize(mix(vec3(0.0, 1.0, 0.0), nn, aaR * 0.85));
      s7N = normalize(n + vec3((h2 - 0.5) * 0.10, 0.0, 0.06 - 0.12 * fz) * aaZ);
    } else {
    vec2 dn = (abs(vW.x) < 6.05 || length(n.xz) < 0.2) ? vec2(0.0, 1.0) : normalize(n.xz), dp = vec2(-dn.y, dn.x);
    float along = dot(vW.xz, dn) / 0.29, across = dot(vW.xz, dp) / 0.40, fz = fract(along);
    vec2 cell = vec2(floor(across + 0.5), floor(along));
    float h1 = hash12(cell + 3.7), h2 = hash12(cell + 9.1), h3 = hash12(cell * 0.37 + 1.3);
    float dc = length(vW - cameraPosition), fd = 1.0 - smoothstep(16.0, 44.0, dc), aa = clamp(1.6 - fwidth(along) * 3.0, 0.0, 1.0) * fd;
    vec3 tone = mix(vec3(0.95, 0.99, 1.05), vec3(1.03, 1.0, 0.96), h2) * (0.88 + 0.24 * h1);
    if (h3 > 0.965) tone *= vec3(1.16, 1.04, 0.88);
    float jn = 1.0 - smoothstep(0.0, 0.11, fz), lip = smoothstep(0.82, 1.0, fz);
    float bl = texture2D(uNoise, vW.xz * 0.045 + 0.13).a, bl2 = texture2D(uNoise, vW.xz * 0.16 + 0.41).r, bl3 = texture2D(uNoise, vW.xz * 0.9 + 0.27).g;
    float lich = smoothstep(0.62, 0.86, bl) * (0.5 + 0.5 * bl3);
    alb *= mix(vec3(1.0), tone, aa) * mix(1.0, (1.0 - 0.42 * jn) * (1.0 + 0.18 * lip), aa);
    alb *= mix(vec3(1.0), vec3(1.16, 1.12, 0.66), lich * 0.6) * (0.84 + 0.30 * bl2);
    s7G = (0.45 + 0.55 * h1) * (1.0 - 0.8 * lich) * (1.0 - 0.6 * jn * aa);
    s7N = normalize(n + (vec3(dp.x, 0.0, dp.y) * (h2 - 0.5) * 0.12 + vec3(dn.x, 0.0, dn.y) * (0.07 - 0.12 * fz)) * aa);
    }
  }
#endif
  float ao = 1.0; float mirror = 0.0;
#ifdef DETAIL
  // 寄りに耐えるための細部（世界座標）：筆むら・骨材の粒、壁は雨染み・裾の汚れ・塗りむら・地際の暗がり
  vec3 an = abs(n); bool vert = an.y < 0.5; vec2 duv = an.y > 0.6 ? vW.xz : (an.x > an.z ? vW.zy : vW.xy);
  float dt = texture2D(uDetail, duv * 0.55).r; float dt2 = texture2D(uDetail, duv * 0.11 + 0.37).g;
  float fg = texture2D(uNoise, duv * 1.9).b * 0.5 + texture2D(uNoise, duv * 4.3 + 0.3).g * 0.5;      // 細かい粒（約1cm〜）
  if (uSpdBlur > 0.0 && an.y > 0.6) { float bl = uSpdBlur * smoothstep(16.0, 4.0, length(vW - cameraPosition)); if (bl > 0.001) { for (int i = 1; i <= 3; i++) { vec2 o = vec2(0.0, bl * float(i)); fg += texture2D(uNoise, (duv + o) * 1.9).b * 0.5 + texture2D(uNoise, (duv + o) * 4.3 + 0.3).g * 0.5; } fg *= 0.25; } }   // SP（docs/142）：寄った地面の細かい粒を進む向き（z）へ 4 点でならす＝流れのぼかし。bl＝ずらしの幅 m（段に比例）
  float dk = uDetailNear > 0.5 ? smoothstep(25.0, 20.0, length(vW - cameraPosition)) : 1.0;   // 画質の段：25m より先は細部を描かない（docs/74 §4-2）
  if (uFlat < 0.5 && dk > 0.0) {
    vec3 alb0 = alb;
    alb *= 0.84 + 0.20 * dt + 0.12 * dt2 + (fg - 0.5) * 0.10;
    if (uTex > 0.5) {   // 素材の粒度（docs/88 案1、docs/78 §46）：舗装の骨材（粒の盛り上がりと粒間の暗がり）・ひび割れ・補修跡。新しいテクスチャ無し（uNoise の別チャンネルを同じ読みで使う）
      vec4 n7 = texture2D(uNoise, duv * 7.0);      // b＝丸い玉の場（約 1.2cm の粒）、g＝値ノイズ（粒ごとの色むら）
      float stone = smoothstep(0.50, 0.80, n7.b);
      float lift = 0.26 * stone * (0.4 + n7.g);
      if (uTexLite < 0.5) lift += 0.10 * smoothstep(0.55, 0.85, texture2D(uNoise, duv * 17.0 + 0.2).b);   // さらに細かい粒（低画質は省く）
      float agg = (1.0 - 0.30 * (1.0 - smoothstep(0.08, 0.42, n7.b))) * (1.0 + lift * dk);
      if (!vert) {
        vec4 c1 = texture2D(uNoise, duv * 0.16);
        float rv = c1.r * 0.65 + c1.g * 0.35;
        float rg = 1.0 - abs(2.0 * rv - 1.0), fwr = fwidth(rg);
        float crack = smoothstep(0.985, 0.997, rg) * min(1.0, 0.012 / max(fwr, 1e-4));   // 髪の毛ほどの線。画素より細くなる所は濃さで表す（ちらつかない）
        float repair = 0.0, seal = 0.0;
        if (uTexLite < 0.5) {   // 補修跡：切り直した長方形の継ぎ。縁に黒い目地、中は粒が埋まって少し暗い（座標の升ごとに乱数）
          crack *= smoothstep(0.58, 0.74, c1.a);   // ひびは所々だけ
          vec2 cs = vec2(3.1, 4.3), pc = floor(duv / cs), pf = duv / cs - pc;
          if (hash12(pc + 11.0) < 0.26) {
            vec2 lo = 0.08 + 0.35 * vec2(hash12(pc + 3.0), hash12(pc + 5.0)), hi = min(lo + 0.25 + 0.35 * vec2(hash12(pc + 7.0), hash12(pc + 9.0)), vec2(0.96));
            vec2 dd = min(pf - lo, hi - pf) * cs; float e = min(dd.x, dd.y), ea = max(fwidth(e), 1e-4);
            repair = clamp(e / ea + 0.5, 0.0, 1.0); seal = clamp(1.0 - abs(e - 0.008) / (0.014 + ea), 0.0, 1.0) * min(1.0, 0.014 / ea);
          }
        } else crack *= 0.7;
        agg = mix(agg, 0.92 + 0.08 * agg, repair * 0.7);
        alb *= agg * (1.0 - 0.55 * crack) * mix(1.0, 0.84, repair) * (1.0 - 0.45 * seal);
      } else alb *= mix(1.0, agg, 0.45);   // 壁は粒を弱く（吹き付けの肌）
    }
    float wem = clamp(em * 4.0, 0.0, 1.0);
    if (vert) {
      float hx = duv.x;
      // 塗りむら：色相をわずかに揺らす大きな斑
      float blot = texture2D(uNoise, vec2(hx, vW.y) * 0.045 + 0.21).a;
      alb *= mix(vec3(1.05, 1.0, 0.94), vec3(0.94, 0.98, 1.05), blot) * (0.94 + 0.12 * texture2D(uNoise, vec2(hx, vW.y) * 0.11).r);
      // 雨染み：縦に長い筋。上から垂れて下で薄れる
      float st = texture2D(uNoise, vec2(hx * 0.55, vW.y * 0.018 + hx * 0.003)).g;
      float st2 = texture2D(uNoise, vec2(hx * 2.1 + 0.3, vW.y * 0.05)).r;
      float rain = smoothstep(0.46, 0.80, st * 0.7 + st2 * 0.45) * (0.45 + 0.55 * texture2D(uNoise, vec2(hx * 0.12, vW.y * 0.09 + 0.5)).a) * (0.55 + 0.45 * smoothstep(1.0, 4.5, vW.y));
      alb *= mix(vec3(1.0), vec3(0.62, 0.62, 0.70), rain * (1.0 - wem));
      // 裾の汚れ：跳ね返りの泥。上端はぎざぎざ
      float hy = 0.32 + 0.38 * texture2D(uNoise, vec2(hx * 0.6, 0.5)).r + 0.10 * texture2D(uNoise, vec2(hx * 3.7, 0.2)).b;
      float dirt = 1.0 - smoothstep(hy * 0.45, hy, vW.y);
      alb *= mix(vec3(1.0), vec3(0.62, 0.58, 0.60), dirt * (0.6 + 0.4 * fg) * (1.0 - wem));
      // 苔：裾の汚れの中に少し
      alb = mix(alb, alb * vec3(0.72, 0.86, 0.62), dirt * smoothstep(0.55, 0.8, texture2D(uNoise, vec2(hx, vW.y) * 0.35).a) * 0.6 * (1.0 - wem));
      ao = 0.62 + 0.38 * smoothstep(0.0, 1.3, vW.y);                                     // 地際の暗がり
    }
    alb = mix(alb0 * (vert ? 0.95 : 1.0), alb, dk); ao = mix(1.0, ao, dk);   // 遠い所は細部の平均の明るさへなじませる
  }
#endif
  float ndl = dot(n, uSunDir);
#ifdef FOLIAGE
  // 樹冠：十字の二枚が互いの影を落とし、交線できっかり半分が暗くなっていた（docs/78 §46 の原因）。影を引く点を光の側へ 4m ずらし、樹冠の中の自己影は無視する（遠くの建物の影は残る）
  float sh = shadowAt(vW + ((uTex > 0.5 && vE > 0.5) ? uSunDir * 4.0 : vec3(0.0)), n);
#else
  float sh = shadowAt(vW, n);
#endif
#ifdef NOON
  sh *= cloudShade(vW);
#endif
#ifdef STAGE7
  // AR7（docs/148 §3）：月の前を流れる雲の影が屋根の上を渡る（大きな明暗の形。8〜15m の斑、ゆっくり。全体の明るさは変えない＝予兆の最中も同じ）
  float s7cs = 1.0 - uS7K.z * smoothstep(0.44, 0.60, texture2D(uNoise, vW.xz * 0.045 + vec2(uTime * 0.0045, uTime * 0.0018)).a * 0.75 + texture2D(uNoise, vW.xz * 0.11 + 0.31).r * 0.25);
  sh *= s7cs;
#endif
${TR_ON ? '  sh *= 1.0 - smoothstep(uShadeH - 1.2, uShadeH + 1.2, vW.z + 0.45 * max(0.0, -vW.x - 14.0));   // 高低差のステージ：後ろの尾根の影の縁（uShadeH＝縁の世界の z。それより後ろ＝山の側は影。docs/137 §3.4）\n' : ''}#ifdef FOLIAGE
  float lit = sh * (0.35 + 0.35 * smoothstep(-0.6, 0.6, ndl));
  if (uTex > 0.5 && vE > 0.5) {   // 樹冠の塊の明暗（手描きの面の分け、docs/88 案2）：丸い法線から 3 つの面（陰・中・光）を柔らかい縁で分け、縁は筆の面ほどの大きさでゆらす。陰は涼しい緑、光の面は黄みの明かり、下は暗がり
    vec2 cq = vW.xz * 0.18 + vec2(vW.y * 0.14, vW.y * 0.09);
    vec2 nq = texture2D(uNoise, cq).ba;   // b＝丸い玉の場（約 0.5m の房）、a＝ゆるい値ノイズ。低画質も読みは 1 回
    float nzz = uTexLite < 0.5 ? nq.x * 0.65 + nq.y * 0.35 : nq.x;   // 房ごとの明暗：丸い塊が光と陰の境を食い込む
    float bb = (ndl * 0.5 + 0.5) * 0.5 + nzz * 0.9;   // 房の中心ほど明るく、房と房の間は暗い（丸い塊が並ぶ手描きの面の分け）
    float s1 = smoothstep(0.74, 0.82, bb), s2 = smoothstep(1.08, 1.18, bb);
    lit = sh * (0.20 + 0.42 * s1 + 0.20 * s2) * (0.45 + 0.55 * smoothstep(-0.2, 0.5, n.y + 0.5 * s1));
    alb *= mix(vec3(0.80, 0.96, 1.08), vec3(1.0), s1) * mix(vec3(1.0), vec3(1.14, 1.09, 0.82), s2 * (0.4 + 0.6 * sh));
    ao *= 0.68 + 0.32 * smoothstep(-0.65, 0.35, n.y);   // 塊の下の暗がり
  }
#else
  float lit = sh * smoothstep(-0.02, 0.22, ndl);
#endif
#ifdef SWAY
  float clothK = (vSw.y >= 10.0 && vSw.y < 40.0) || (vSw.y >= 120.0 && vSw.y < 130.0) ? 1.0 : 0.0;
  if (clothK > 0.5 && uClothFold < 0.5) { float dc = length(vW - cameraPosition); if (dc < 3.2 && hash12(gl_FragCoord.xy) * 1.6 + 1.6 > dc) discard; }   // カメラに寄った布は消す（旗・シーツの中へカメラが入って画面が白くならない）   // 布（幟・洗濯物・短冊）：薄いので裏から日が透ける（逆光でも黒く沈まない）
  if (clothK > 0.5) lit = sh * (0.42 + 0.45 * smoothstep(-0.2, 0.6, abs(ndl)));
#endif
  // 陰＝空の色（青紫）。太陽側を向く面は地平の桃色を拾う。下向きは路面の照り返し
  vec3 amb = mix(uGndCol, uSkyCol, n.y * 0.5 + 0.5) * (0.86 + 0.24 * smoothstep(0.0, 10.0, vW.y));   // 高い所ほど空を多く見る
  float toSun = max(dot(normalize(n.xz + vec2(1e-4)), normalize(uSunDir.xz)), 0.0) * (1.0 - abs(n.y));
  amb += uWarmCol * (0.10 + 0.50 * toSun * toSun);
  amb += vec3(0.50, 0.58, 0.95) * uFlash * 0.9;   // 稲光（ステージ4。夜の陰の色へ足す）
  vec3 col = alb * (amb * ao + uSunCol * lit * (0.35 + 0.65 * max(ndl, 0.0)));
#ifdef NIGHT
  col = alb * 0.88 * (amb * ao + lampLight(vW, n) * mix(1.0, ao, 0.5));   // 雨に濡れて少し暗い壁を、近くの灯りが照らす
#endif
#ifdef SWAY
  col += alb * uSunCol * sh * clothK * pow(max(dot(normalize(vW - cameraPosition), uSunDir), 0.0), 4.0) * 0.30;   // 布の透過光
#endif
#ifdef FOLIAGE
  col += alb * vec3(1.0, 0.9, 0.5) * uSunCol * sh * pow(max(dot(normalize(vW - cameraPosition), uSunDir), 0.0), 6.0) * 0.35;   // 葉の透過光
#endif
#ifdef ROAD
  vec2 seamV = uSeam > 0.5 ? roadSeam(vW) : vec2(0.0); alb *= (1.0 - 0.72 * seamV.x) * (1.0 + 0.22 * seamV.y);   // 継ぎ目：暗い目地と、その先の欠けた明るい縁（照り返し・映り込みも目地では切る＝下の 2 か所）   // 継ぎ目：暗い目地と、その先の欠けた明るい縁
#ifdef NIGHT
  // 夜の路面：雨の最中。全体が濡れ、水たまりは鏡。映り込みは平面の鏡映しの描画（uRefl）を読み、濡れの浅い所ほど縦に長くにじませる。灯りの筋は式で足す。波紋で揺らす
  vec3 v = normalize(vW - cameraPosition);
  float nb = texture2D(uNoise, vW.xz * 0.23).r, nb2 = texture2D(uNoise, vW.xz * 0.9 + 0.4).g, nb3 = texture2D(uNoise, vW.xz * 0.045 + 0.7).a;
  // 窪み：雨上がりの路面と同じく轍と縁石ぎわに寄せ、道に沿って伸ばし、縁の帯だけ欠けさせる（丸い斑点の水玉模様をやめる。docs/98 L）
  float nbS = texture2D(uNoise, vW.xz * vec2(0.10, 0.016) + 0.3).a, rut = exp(-pow((abs(vW.x) - 1.7) / 0.6, 2.0));
  float nbM = texture2D(uNoise, vW.xz * vec2(2.3, 1.1) + 0.17).b * 0.6 + texture2D(uNoise, vW.xz * vec2(0.9, 0.4) + 0.61).r * 0.4;
  float pud0 = max(t.a + (nb - 0.5) * 0.55, smoothstep(0.48, 0.80, nbS * 0.62 + nb * 0.38) * (0.34 + 0.66 * rut) * 0.76) + 0.04, eb = smoothstep(0.18, 0.40, pud0) * (1.0 - smoothstep(0.52, 0.80, pud0));
  float pud = pud0 + (nbM - 0.5) * 1.6 * eb + (nb2 - 0.5) * 0.16;
  float wet = ${KAS0 ? 'smoothstep(0.42, 0.50, pud)' : 'smoothstep(0.46 - max(0.04, fwidth(pud) * 1.5), 0.46 + max(0.04, fwidth(pud) * 1.5), pud)'};   /* B-28：縁の幅を画素の幅に合わせる（遠く・斜めで pud が 1 画素に大きく動く所は、段の立つ切れ目にせず、1 画素ぶんぼかす） */
  float line = smoothstep(0.42, 0.60, dot(t.rgb, vec3(0.333)));
  float wear = smoothstep(0.35, 0.65, texture2D(uNoise, vW.xz * vec2(3.2, 0.7)).b * 0.6 + texture2D(uNoise, vW.xz * 7.0).g * 0.4 + (nb3 - 0.5) * 0.5);
  alb = mix(alb, alb * 0.42 + vec3(0.03, 0.03, 0.04), line * wear * 0.85);
  float ag = texture2D(uNoise, vW.xz * 6.5).b, ag2 = texture2D(uNoise, vW.xz * 15.0 + 0.2).g;
  alb *= (0.78 + 0.30 * ag * (0.6 + 0.4 * ag2)) * mix(0.55, 0.40, wet);   // 濡れた舗装は暗い
  col = alb * (amb * ao + lampLight(vW, vec3(0.0, 1.0, 0.0)));
  vec2 rp = (ripples(vW.xz * 3.0, uTime) + ripples(vW.xz * 4.7 + 3.1, uTime * 1.13) * 0.7) * uRain;
  vec3 rn = normalize(vec3((dt - 0.5) * 0.07 * (1.0 - wet) + rp.x * mix(0.05, 0.16, wet), 1.0, (dt2 - 0.5) * 0.07 * (1.0 - wet) + rp.y * mix(0.05, 0.16, wet)));
  vec3 r = reflect(v, rn);
  float fres = pow(1.0 - max(dot(-v, rn), 0.0), 5.0);
  float gloss = mix(0.35 + 0.25 * smoothstep(0.1, 0.42, pud), 1.0, wet);
  vec4 pc = uReflMat * vec4(vW.x + rn.x * 0.9, 0.0, vW.z + rn.z * 0.9, 1.0); vec2 ruv = pc.xy / pc.w * 0.5 + 0.5;
  float len = mix(0.11, 0.004, gloss * gloss);   // にじみの長さ（映す絵の高さに対する割合）
  vec3 refl = vec3(0.0); float ws = 0.0;
  for (int i = -4; i <= 4; i++){ float k = float(i) / 4.0; float w = exp(-k * k * 2.0); refl += texture2D(uRefl, clamp(ruv + vec2(0.0, k * len), 0.001, 0.999), mix(2.6, 0.3, gloss)).rgb * w; ws += w; }
  refl = refl / ws; refl = (any(isnan(refl)) || any(isinf(refl))) ? vec3(0.0) : clamp(refl, 0.0, 12.0);   // 映り込みの描画先に NaN が入ると、ミップで升目の黒い縁になる（docs/89 R-1・R-5）
  float R = clamp(wet * (0.62 + 0.36 * fres) + (1.0 - wet) * (0.20 + 0.55 * fres), 0.0, 1.0);
  col = mix(col, refl, R);
  col += lampSpec(vW, r, gloss) * (0.35 + 0.65 * gloss) * (0.4 + 0.6 * fres);
  col *= (1.0 - 0.6 * seamV.x) * (1.0 + 0.12 * seamV.y);
  em = 0.0;
#elif defined(NOON)
  // 昼（ステージ1）の路面：乾いて白っぽく褪せた夏のアスファルト。水たまりは無い。遠く・浅い角度ほど「逃げ水」（陽炎）に地平の空と家並みが映る（合成パスの折り返しを使う）。
  //   逃げ水は風が出ると消える（uHaze、docs/87 §5.1 段 2）。揺らぎは時間のノイズで（凪でも陽炎は揺れる＝熱の揺れで、風の揺れではない）
  vec3 v = normalize(vW - cameraPosition);
  float line = smoothstep(0.42, 0.60, dot(t.rgb, vec3(0.333)));
  float nb3 = texture2D(uNoise, vW.xz * 0.045 + 0.7).a;
  float wear = smoothstep(0.35, 0.65, texture2D(uNoise, vW.xz * vec2(3.2, 0.7)).b * 0.6 + texture2D(uNoise, vW.xz * 7.0).g * 0.4 + (nb3 - 0.5) * 0.5);
  alb = mix(alb, alb * 0.42 + vec3(0.03, 0.03, 0.04), line * wear * 0.85);
  float ag = texture2D(uNoise, vW.xz * 6.5).b, ag2 = texture2D(uNoise, vW.xz * 15.0 + 0.2).g;
  alb *= (0.80 + 0.30 * ag * (0.6 + 0.4 * ag2)) * mix(vec3(1.0), vec3(1.10, 1.06, 1.0), smoothstep(0.3, 0.8, nb3)) * vec3(2.0, 1.86, 1.62);
  alb = mix(alb, vec3(dot(alb, vec3(0.3333))) * vec3(1.0, 0.97, 0.92), 0.80);   // 描いた路面は青紫に寄っている（夕方用）＝昼は灰に寄せて、色は光（暖かい直射・青い陰）に任せる   // 日に褪せた斑。昼の路面は白っぽく褪せた暖かい灰（描いた絵は青灰＝夕方用）
  col = alb * (amb * ao + uSunCol * lit * (0.35 + 0.65 * max(ndl, 0.0)));
  float spark = smoothstep(0.84, 0.97, ag2 * ag);
  col += uSunCol * sh * spark * 0.35 * pow(max(dot(reflect(v, vec3(0.0, 1.0, 0.0)), uSunDir), 0.0), 6.0);   // 骨材のきらめき（逆光側）
  float dist = length(vW - cameraPosition);
  float graze = smoothstep(0.10, 0.035, -v.y);   // 逃げ水は地平の近く（浅い角度）だけ：0.16→0.10（docs/89 R-4。手前の路面に波打つ帯が出ていた）
  float farM = smoothstep(30.0, 52.0, dist) * (1.0 - smoothstep(110.0, 170.0, dist));   // 遠くだけ（16〜34m→30〜52m から）
  float pat = smoothstep(0.40, 0.72, texture2D(uNoise, vW.xz * vec2(0.05, 0.016) + vec2(0.0, uTime * 0.004)).r * 0.75 + texture2D(uNoise, vW.xz * vec2(0.21, 0.06) + vec2(uTime * 0.02, 0.0)).g * 0.25);
  mirror = uHaze * graze * farM * pat * 0.8 * (1.0 - 0.8 * seamV.x);
  col *= (1.0 - 0.6 * seamV.x) * (1.0 + 0.12 * seamV.y);
  em = 0.0;
#else
  // 路面：雨上がりの濡れ。水たまりは輪郭をノイズで崩し、周りに湿りの輪。空の映り込み（偽の反射）と、太陽へ向かって縦に伸びる照り返しの筋
  vec3 v = normalize(vW - cameraPosition);
  float nb = texture2D(uNoise, vW.xz * 0.23).r, nb2 = texture2D(uNoise, vW.xz * 0.9 + 0.4).g, nb3 = texture2D(uNoise, vW.xz * 0.045 + 0.7).a;
  // 道の窪み：丸い斑点を等間隔に撒くと水玉模様に見えた（docs/98、S3）。本物の水たまりは轍（車輪の通る 2 本の帯）と縁石ぎわに溜まり、道に沿って伸び、縁は細かく欠ける
  float nbS = texture2D(uNoise, vW.xz * vec2(0.10, 0.016) + 0.3).a, rut = exp(-pow((abs(vW.x) - 1.7) / 0.6, 2.0));
  float dip = smoothstep(0.50, 0.80, nbS * 0.62 + nb * 0.38) * (0.30 + 0.70 * rut) * 0.74;
  float nbM = texture2D(uNoise, vW.xz * vec2(2.3, 1.1) + 0.17).b * 0.6 + texture2D(uNoise, vW.xz * vec2(0.9, 0.4) + 0.61).r * 0.4;   // 縁の欠け（中くらいの周波数）：滑らかな楕円の縁が「貼った円」に見えた
  float clu = smoothstep(0.30, 0.64, texture2D(uNoise, vW.xz * vec2(0.031, 0.0071) + 0.53).g);   // 群れ：路面の絵の水たまりの型は繰り返し並び、遠景で道いっぱいの水玉に見えた → ごく低い周波数で乾いた区画と溜まる区画に分ける
  float pud0 = max(t.a * mix(0.3, 1.06, clu) + (nb - 0.5) * 0.55, dip * mix(0.45, 1.08, clu)), eb = smoothstep(0.18, 0.40, pud0) * (1.0 - smoothstep(0.52, 0.80, pud0));   // eb＝縁の帯だけ（帯の外を揺らすと迷彩の斑になった）
  float pud = pud0 + (nbM - 0.5) * 1.6 * eb + (nb2 - 0.5) * 0.16;   // 縁石ぎわ＋轍の窪み
  float wet = ${KAS0 ? 'smoothstep(0.42, 0.50, pud)' : 'smoothstep(0.46 - max(0.04, fwidth(pud) * 1.5), 0.46 + max(0.04, fwidth(pud) * 1.5), pud)'};   /* B-28：縁の幅を画素の幅に合わせる（遠く・斜めで pud が 1 画素に大きく動く所は、段の立つ切れ目にせず、1 画素ぶんぼかす） */                                  // 水たまり（縁ははっきり）
  float damp = max(smoothstep(0.12, 0.42, pud) * 0.55, smoothstep(0.52, 0.78, nb3) * 0.45);   // 湿った所（暗く、鈍く光る）
  // 白線のかすれ：明るい所（線）を粒と擦れで欠けさせる
  float line = smoothstep(0.42, 0.60, dot(t.rgb, vec3(0.333)));
  float wear = smoothstep(0.35, 0.65, texture2D(uNoise, vW.xz * vec2(3.2, 0.7)).b * 0.6 + texture2D(uNoise, vW.xz * 7.0).g * 0.4 + (nb3 - 0.5) * 0.5);
  alb = mix(alb, alb * 0.42 + vec3(0.03, 0.03, 0.04), line * wear * 0.85);
  // 骨材の粒：寄りで見える細かい明暗と、照り返しのきらめき
  float ag = texture2D(uNoise, vW.xz * 6.5).b, ag2 = texture2D(uNoise, vW.xz * 15.0 + 0.2).g;
  alb *= 0.78 + 0.30 * ag * (0.6 + 0.4 * ag2);
  alb *= 1.0 - damp * 0.38;
  col = alb * (amb * ao + uSunCol * lit * (0.35 + 0.65 * max(ndl, 0.0)));
  vec3 rn = normalize(vec3((dt - 0.5) * 0.10 * (1.0 - wet) + (nb2 - 0.5) * 0.02 * wet, 1.0, (dt2 - 0.5) * 0.10 * (1.0 - wet)));
  vec3 r = reflect(v, rn);
  float fres = pow(1.0 - max(dot(-v, rn), 0.0), 4.0);
  vec3 refl = skyFull(vec3(r.x, max(r.y, 0.02), r.z));
  float tw = (sign(r.x) * 5.8 - vW.x) / (abs(r.x) > 1e-3 ? r.x : 1e-3); float hw = tw * r.y;
  float occ = 1.0 - smoothstep(5.5, 8.5, hw + 1.2 * sin(vW.z * 0.9 + tw * 0.2));
  refl = mix(refl, uSkyCol * 0.30 + uWarmCol * 0.05, occ * 0.94);
  float gloss = max(wet, damp * 0.8);
  col = mix(col, refl * mix(0.55, 0.95, sh), clamp(wet * (0.45 + 0.55 * fres) + damp * (0.10 + 0.45 * fres) + (1.0 - gloss) * fres * 0.18, 0.0, 1.0));
  // 照り返しの筋：方位の差は狭く、高さの差は広く（縦に伸びる）
  vec2 rh = normalize(r.xz + vec2(1e-5)), shz = normalize(uSunDir.xz);
  float dAz = acos(clamp(dot(rh, shz), -1.0, 1.0)), dEl = r.y - uSunDir.y;
  float sAz = mix(0.13, 0.022, gloss), sEl = mix(0.34, 0.16, gloss);
  float streak = exp(-dAz * dAz / (sAz * sAz) - dEl * dEl / (sEl * sEl));
  float spark = smoothstep(0.80, 0.97, ag2 * ag) * (1.0 - wet);
  col += uSunCol * sh * streak * (mix(0.28, 1.8, gloss) + spark * 2.2) * (0.55 + 0.45 * fres) * (1.0 - occ * 0.85);
  col *= (1.0 - 0.6 * seamV.x) * (1.0 + 0.12 * seamV.y);   // 目地は照り返さない（濡れた路面でも縁が読める）
  mirror = (wet * (0.55 + 0.40 * fres) + damp * 0.22 * fres) * (1.0 - 0.8 * seamV.x);   // 合成パスで地平線を軸に画面を折り返して映す（街も映る）
  em = 0.0;
#endif
#endif
${TSUJI ? '#if defined(SWAY)   // ?tworld=1：P4（S3 の川沿い）の川面も描く' : '#if defined(STAGE3) && defined(SWAY)'}
  if (vSw.y >= 110.0 && vSw.y < 120.0) {   // 川面（ステージ3）：空を映す。凪は鏡、風が出ると波が立って映り込みが割れる（uWindLvl）。街と橋の映り込みは合成パスの折り返し（mirror）
    vec3 vw = normalize(vW - cameraPosition), tn = vec3(0.0);
    float wl = uWindLvl, amp = 0.010 + 0.17 * smoothstep(0.06, 0.75, wl);
    vec2 n1 = texture2D(uNoise, vW.xz * vec2(0.55, 1.9) + vec2(0.0, -uTime * (0.03 + 0.20 * wl))).rg - 0.5;
    vec2 n2 = texture2D(uNoise, vW.xz * vec2(1.7, 5.2) + vec2(0.31, -uTime * (0.07 + 0.45 * wl))).rg - 0.5;
    vec3 rn = normalize(vec3((n1.x + n2.x * 0.7) * amp, 1.0, (n1.y + n2.y * 0.7) * amp * 1.5));
    vec3 rr = reflect(vw, rn);
    float fr = pow(1.0 - max(dot(-vw, rn), 0.0), 3.0);
    vec3 sk = skyFull(vec3(rr.x, max(rr.y, 0.015), rr.z));
    vec3 deep = vC * vec3(0.05, 0.085, 0.16);
    col = mix(deep, min(sk, vec3(1.6)) * 0.62, clamp(0.30 + 0.62 * fr, 0.0, 0.95));
    {   // 橋と灯りの逆さ映り（docs/78 §40）：反射の光線を橋・灯りの面へ伸ばして当たりを見る（形を増やさない＝三角形 0）。細波（rn）で光線が揺れるので、凪では点、風が出ると縦の筋が割れて揺れる。タイルの z で畳む
      float rf = clamp(0.30 + 0.62 * fr, 0.0, 0.95), dist = length(vW - cameraPosition), zl = mod(vW.z + 165.0, uS3W.w) - 165.0, lit3 = smoothstep(0.0, 0.08, uLit - 0.14);
      vec3 o3 = vec3(vW.x, vW.y, zl); vec2 fw = normalize(vw.xz + vec2(1e-4)); vec3 add = vec3(0.0); float dk = 0.0;
      if (rr.y > 0.015) {
        float sc = 0.30 + 0.011 * dist, sf = sc * (4.0 + 8.0 * wl);   // 灯の大きさ（遠いほど太く）と、見る向きに伸ばす幅（波が立つほど長く）
        { float t = (12.84 - o3.y) / rr.y; vec3 hp = o3 + rr * t; float ii = clamp(floor((hp.x - uS3W.x) / uS3W.y + 0.5), 1.0, 10.0), lx = uS3W.x + uS3W.y * ii;   // トラスの上弦の白い灯（両面 10 個ずつ）
          for (int q = 0; q < 2; q++) { vec2 e = hp.xz - vec2(lx, uS3W.z + (q == 0 ? -4.2 : 4.2)); float ef = dot(e, fw), ec = e.x * fw.y - e.y * fw.x;
            add += vec3(1.9, 1.75, 1.35) * exp(-(ec * ec) / (sc * sc) - (ef * ef) / (sf * sf)); } }
        { float t = (uS3F.y - o3.y) / rr.y; vec3 hp = o3 + rr * t; float kk = clamp(floor((uS3F.z - hp.z) / uS3F.w + 0.5), 0.0, 9.0); vec2 e = hp.xz - vec2(uS3F.x, uS3F.z - uS3F.w * kk);   // 向こう岸の街灯（19m ごと。暖かい白）
          float ef = dot(e, fw), ec = e.x * fw.y - e.y * fw.x; add += vec3(2.1, 1.6, 0.95) * exp(-(ec * ec) / (sc * sc * 1.3) - (ef * ef) / (sf * sf * 9.0)) * 0.55 * (0.55 + 0.45 * sin(vW.z * 1.9 + vW.x * 0.7 + uTime * (0.8 + 3.0 * wl))); }   // 細く縦に伸ばし、波で途切れさせる（円盤に見えないように）
        for (int q = 0; q < 2; q++) { float zp = uS3W.z + (q == 0 ? -4.2 : 4.2), t = (zp - o3.z) / rr.z;   // トラスの鉄骨（下弦・上弦・垂直材・斜材）の影＝水面を暗く
          if (t > 0.0) { vec3 hp = o3 + rr * t; float u = (hp.x - uS3W.x) / uS3W.y;
            if (u > 0.0 && u < 11.0 && hp.y > 5.3 && hp.y < 12.4) { float fi = floor(u), fu = fract(u), vy = clamp((hp.y - 5.6) / 6.2, 0.0, 1.0), dxm = abs(uS3W.y), thick = 0.11 + 0.0035 * t;
              float chord = step(hp.y, 6.1) + step(11.9, hp.y), vert = step(min(fu, 1.0 - fu) * dxm, 0.15 + 0.0035 * t), dg = abs(vy - (mod(fi, 2.0) < 0.5 ? fu : 1.0 - fu)) * 6.2 * 0.75, diag = step(dg, thick);
              dk = max(dk, clamp(chord + vert + diag, 0.0, 1.0)); } } }
      }
      col = mix(col, vec3(0.012, 0.018, 0.04), clamp(dk * rf * 0.85, 0.0, 0.85));
      col += add * lit3 * rf * (0.5 + 0.5 * (1.0 - 0.4 * wl));
    }
    em = 0.0; mirror = clamp(0.16 + 0.22 * fr, 0.0, 0.4) * (1.0 - 0.55 * smoothstep(0.1, 0.9, wl));
  }
#endif
#ifdef STAGE7
  // AR7（docs/148 §3）：いぶし瓦は空を映す（瓦の色＝映った空の色。光が主役）。逆光の月へ向かう照り返しの筋（方位に狭く、高さに広い）。雲の影が瓦の上を流れる
  if (s7T > 0.5) { vec3 v7 = normalize(vW - cameraPosition), r7 = reflect(v7, s7N); float fr7 = pow(1.0 - max(dot(-v7, s7N), 0.0), 3.0);
    col *= 0.85;   // 地を先に落とす（docs/68 柱 1）：瓦の拡散の明るさを下げ、照り（空の映り・月の筋）と提灯の溜まりで明暗を作る
    float cs7 = 1.0;
    vec3 sk7 = skyFull(vec3(r7.x, max(r7.y, 0.03), r7.z));
    col = mix(col, sk7 * (0.55 + 0.45 * sh * cs7), clamp(0.85 * fr7 * s7G * uS7K.x, 0.0, 0.7));
    vec2 rh7 = normalize(r7.xz + vec2(1e-5)); float dAz7 = acos(clamp(dot(rh7, normalize(uSunDir.xz)), -1.0, 1.0)), dEl7 = r7.y - uSunDir.y;
    col += uSunCol * sh * cs7 * (exp(-dAz7 * dAz7 / 0.006 - dEl7 * dEl7 / 0.010) * 2.4 + exp(-dAz7 * dAz7 / 0.03 - dEl7 * dEl7 / 0.04) * 0.25) * s7G * uS7K.x;
    // 月へ向かう光の道（柱 2 の逆光）：法線の揺れを弱めた照り返しで、方位に狭く高さに広い一本の帯。濡れた瓦の道。明るさは頭打ち（予兆の光より明るくしない）
    { vec3 nb = normalize(mix(vec3(0.0, 1.0, 0.0), s7N, 0.25)), rb = reflect(v7, nb); vec2 rhb = normalize(rb.xz + vec2(1e-5));
      float dAzB = acos(clamp(dot(rhb, normalize(uSunDir.xz)), -1.0, 1.0)), dElB = rb.y - uSunDir.y;
      float band = exp(-dAzB * dAzB / 0.0016 - dElB * dElB / 0.035) * (0.6 + 0.8 * s7G);
      col += min(uSunCol * cs7 * band * 1.3 * uS7K.x, vec3(0.75)); }
    }
  col += alb * s7Lamp(vW, n);
#endif
  col += alb * em * uEmis;
  col += alb * fxLight(vW, n);
  col *= uWorldExpo;
${TR_ON ? '  col *= mix(vec3(0.6, 0.66, 0.92), vec3(1.0), 1.0 - smoothstep(uShadeH - 1.2, uShadeH + 1.2, vW.z + 0.45 * max(0.0, -vW.x - 14.0)));   // 山の影の中は空の青だけ。谷側（−x）ほど影は前へ長く伸びる（尾根が谷側で高い）＝縁が画を斜めに横切る（日の残る高さの縁を読めるように。docs/137 §3.4）' : ''}
  col = applyFog(col, vW);
  col = mix(vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))), col, uWorldSat);
  if (uDbg > 0.5) {  // 検査用：R=日向(影の外かつ光へ向く) G=距離 B=発光
    gl_FragColor = vec4(lit, clamp(length(vW - cameraPosition) / 400.0, 0.0, 1.0), clamp(em, 0.0, 1.0), 0.0); return;
  }
#ifdef ROAD
  // 陰の路面（質感 A の層 shade、docs/121 A-5 §7）：建物の影の中（1 − sh）で、路面に**もともとある物**の明暗の差だけを上げる。新しい物は置かない。
  //   模様（標示・蓋・ひび・補修の色むら）＝絵の明るさを、ぼかした絵（粗い mip）の明るさと比べた差を広げる。継ぎ目＝目地を少し暗く、欠けた縁を明るく。濡れた所＝空の映りを強める（陰でも空は映る）。
  //   予兆から打ちの間は、相手のまわりで半分に和らげる（uSkTell。帯と同じ）。?sk=shade で 0
  if (uSkCon > 0.0) { float sd = (1.0 - sh) * uSkCon * (1.0 - 0.5 * uSkTell.w * (1.0 - smoothstep(uSkTell.z * 0.7, uSkTell.z * 1.4, length(vW.xz - uSkTell.xy)))) * (1.0 - smoothstep(34.0, 52.0, length(vW - cameraPosition)));
    float l0 = dot(t.rgb, vec3(0.3, 0.6, 0.1)), l1 = dot(texture2D(map, uvT, 4.0).rgb, vec3(0.3, 0.6, 0.1));
    { float df = clamp(l0 / max(l1, 0.03) - 1.0, -0.45, 0.9); col *= df < 0.0 ? max(0.6, 1.0 + sd * 0.8 * df) : 1.0 + sd * 1.6 * df; }   // 暗い側（ひびなど細くて暗い物）は倍率を半分にし、元の 0.6 倍より暗くしない（効き 1.5 で黒い落書きのように見えた＝統括の判定。docs/121 A-5 §8）。明るい側はそのまま
    col *= (1.0 - 0.35 * sd * seamV.x) * (1.0 + 1.4 * sd * seamV.y); mirror *= 1.0 + 0.7 * sd; }
  { float sb = skBand(vW) * sh;   /* sh＝影の受け：建物の影の中には帯を出さない（影の中に日は差さない。docs/121 A-5 §6） */ if (uSkBand.x > 0.0) col *= 1.0 - uSkBand.x * sb; else col = col * (1.0 - uSkBand.x * sb) + uSunCol * (-uSkBand.x * sb * 0.05); }   // 路面を横切る帯（質感 A、?sk=band で無し）：濃さが正＝影の帯（昼）、負＝光の帯（夕。建物や欄干の間から差す低い日）
#endif
${REFL0 ? '' : `#if (defined(FOLIAGE) || defined(DECAL)) && defined(NIGHT)
  if (vW.y < 0.05 && n.y > 0.7) {   // docs/121 A-12：路面の貼り絵（止まれ・横断の縞・蓋）を夜の濡れた路面になじませる。灯りで茶色く照らされた乾いた塗料が、濡れて光る路面の上に横の段に見えていた。暗くして、路面と同じ鏡映しを混ぜる
    vec4 pcD = uReflMat * vec4(vW.x, 0.0, vW.z, 1.0); vec2 ruvD = pcD.xy / pcD.w * 0.5 + 0.5; vec3 rfD = texture2D(uRefl, clamp(ruvD, 0.001, 0.999), 1.2).rgb; rfD = (any(isnan(rfD)) || any(isinf(rfD))) ? vec3(0.0) : clamp(rfD, 0.0, 12.0);
    col = mix(vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))) * vec3(0.80, 0.85, 1.0) * 0.6, rfD, 0.75); }
#endif
`}#ifdef DECAL
  gl_FragColor = vec4(col, t.a);   // docs/121 A-13：路面の貼り絵は透かして混ぜる（α＝絵の濃さ。下の路面の α＝水たまりの量は残す＝混ぜ方で dst の α を保つ）
  return;
#endif
  gl_FragColor = vec4(col, -mirror);   // alpha=0：空ではない（光芒とフレアの遮蔽に使う）。負＝水たまりの映り込みの量
}`;

export function paintMat(map, opt = {}) {
  const defines = {};
  if (opt.sway && SWAYON) defines.SWAY = 1;   // ステージ1：揺れる物（aSw を持つ形）
  if (opt.detail !== false) defines.DETAIL = 1;
  if (opt.road) defines.ROAD = 1;
  if (opt.alphaTest) defines.ALPHATEST = 1;
  if (opt.foliage) defines.FOLIAGE = 1;
  if (opt.double) defines.DOUBLE = 1;
  if (opt.decal) defines.DECAL = 1;
  const m = new THREE.ShaderMaterial({ uniforms: Object.assign({ map: { value: map } }, U), vertexShader: VERT, fragmentShader: FRAG, vertexColors: true, defines, side: opt.double ? THREE.DoubleSide : THREE.FrontSide });
  if (opt.decal) {   // docs/121 A-13：路面の貼り絵（止まれ・横断の縞・蓋）。切り抜き（alphaTest）をやめ、透かして混ぜる。深さは書かず、路面より少し手前へ寄せる。色は絵の α で混ぜ、画面の α（水たまり・空の印）は下の路面のまま
    Object.assign(m, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); }
  m.userData.alphaMap = opt.alphaTest ? map : null;
  return m;
}

// 電線：画面上で 1 画素より細くならない帯。細い分は透明度で表す（階段を出さない）
export function wireMat() {
  return new THREE.ShaderMaterial({
    uniforms: Object.assign({ uRes: { value: new THREE.Vector2(1280, 720) } }, U), transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      attribute vec3 aNext; attribute float aSide; attribute float aW; uniform vec2 uRes; varying float vA; varying vec3 vW; varying float vS;
      ${GLSL_BEND}
      #ifdef NOON
      attribute vec3 aK;   // 風の揺れ（ステージ1）：x＝この点の弛みの重み 4t(1−t)、y＝次の点の重み、z＝線ごとの位相
      uniform float uWindLvl, uTime;
      vec3 wsway(vec3 p, vec3 q, float k, float ph){ float L = clamp((uWindLvl - 0.15) / 0.85, 0.0, 1.0); if (L <= 0.0 || k <= 0.0) return vec3(0.0);   // 電線は段 2（0.15）から（docs/87 §5.1）
        vec2 d = normalize(q.xz - p.xz + vec2(1e-4)); vec3 perp = vec3(-d.y, 0.0, d.x); float s = sin(uTime * (0.55 + 0.9 * L) + ph), s2 = sin(uTime * (0.8 + 1.3 * L) + ph * 1.7);
        return k * L * (perp * (dot(vec3(0.21, 0.0, 0.978), perp) * 0.22 + 0.17 * s) + vec3(0.0, 0.05 * s2 - 0.03 * L, 0.0)); }
      #endif
      void main(){
        vec3 P = (modelMatrix * vec4(position, 1.0)).xyz, Q = (modelMatrix * vec4(aNext, 1.0)).xyz;   // 区間の繰り返し（main.js の inst の z のずらし）を効かせる
        #ifdef NOON
        { vec3 dP = wsway(P, Q, aK.x, aK.z), dQ = wsway(P, Q, aK.y, aK.z); P += dP; Q += dQ; }
        #endif
        vec4 p0 = projectionMatrix * viewMatrix * vec4(bendW(P), 1.0); vec4 p1 = projectionMatrix * viewMatrix * vec4(bendW(Q), 1.0);
        vec2 a = p0.xy / p0.w * uRes, b = p1.xy / p1.w * uRes; vec2 dir = normalize(b - a + vec2(1e-4)); vec2 nrm = vec2(-dir.y, dir.x);
        float px = aW * projectionMatrix[1][1] / max(p0.w, 0.01) * uRes.y * 0.5;   // 太さ（画素）
        float w = max(px, 1.3); vA = clamp(px / 1.3, 0.0, 1.0); vS = aSide; vW = P;
        p0.xy += nrm * aSide * w * 0.5 / uRes * p0.w * 2.0; gl_Position = p0;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uSunCol, uSkyCol; uniform float uDbg; varying float vA; varying vec3 vW; varying float vS;
      ${GLSL_SKY}
      ${GLSL_FOG}
      void main(){
        vec3 v = normalize(vW - cameraPosition); float cs = max(dot(v, uSunDir), 0.0);
        vec3 col = vec3(0.035, 0.04, 0.075) + uSkyCol * 0.05 + uSunCol * pow(cs, 10.0) * 0.16;   // 逆光で縁が光る
        col = applyFog(col, vW);
        float a = vA * (1.0 - smoothstep(0.55, 1.0, abs(vS)));
        if (uDbg > 0.5) { gl_FragColor = vec4(0.0, clamp(length(vW - cameraPosition) / 400.0, 0.0, 1.0), 0.0, 0.0); return; }
        gl_FragColor = vec4(col * a, a);
      }`,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
}

// 影の地図用（深度だけ）
export function depthMat(alphaMap) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: alphaMap } }, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: alphaMap ? `uniform sampler2D map; varying vec2 vUv; void main(){ if (texture2D(map, vUv).a < 0.5) discard; gl_FragColor = vec4(1.0); }` : `void main(){ gl_FragColor = vec4(1.0); }`,
  });
}
