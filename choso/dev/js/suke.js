// 目の前で体が網点に透ける時、得物と飾りも一緒に透かす（docs/115 M-28）
//  得物の材は大勢で分け合っているので、透けている間だけ、透けの値を体につないだ自分用の材に差し替える。式は元の材と同じ物を使い回すので、新しい式も描く命令も増えない
import { G } from './engine.js'; import { BAYER } from './char.js';
const MI = { value: 1 };
/** 分け合う材 m に、透けの式を足しておく（組む前に一度だけ）。ふだんは 1＝透けない */
export const sukeru = m => { if (!m || m.suke9) return m; m.suke9 = 1; const a = m.onBeforeCompile, k = m.customProgramCacheKey; m.onBeforeCompile = function (s, r) { a?.call(this, s, r); s.uniforms.uFade = MI; s.uniforms.uTb = G.uTa; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFade; ' + BAYER).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if(uFade<.995&&bayer(gl_FragCoord.xy)>=uFade) discard;'); }; m.customProgramCacheKey = function () { return (k ? k.call(this) : '') + 'suke'; }; return m; };
const utsusi = (m, F) => { const q = m.clone(); for (const k of Object.keys(m)) if (!(k in q) || k === 'U') q[k] = m[k]; q.onBeforeCompile = function (s, r) { m.onBeforeCompile.call(m, s, r); s.uniforms.uFade = F; }; q.customProgramCacheKey = () => m.customProgramCacheKey(); return q; };
/** 毎コマ、体の透けの値を決めた後に呼ぶ。透け始めと戻った時だけ、体の下を一度たどる */
export function suke(f) {
  const F = f.body.fade, on = F.value < .97, Z = f.suke9; if (Z) for (const m of Z.H) { /* 透けの式を足すと式の数が増える飾り（世界の石の材を着た皮と殻、弓の弦）は、体が半分より薄い間だけ隠す */ if (F.value < .5) { if (m.visible && !m.suk9) { m.suk9 = 1; m.visible = false; } } else if (m.suk9) { m.suk9 = 0; m.visible = true; } }
  if (!on === !Z) return; const R = f.body.root; if (!R?.traverse) return;
  if (on) { const L = [], H = []; f.sukeM ??= new Map(); R.traverse(m => { const q = m.isMesh && m.material; if (!q || Array.isArray(q)) return; if (/^ka(wa|ra\d+)$/.test(m.name) || q.isMeshBasicMaterial && !q.transparent && q.colorWrite) return void H.push(m); if (!(q.suke9 || q.U?.uFade) || q.U?.uFade === F) return; let c = f.sukeM.get(q); if (!c) f.sukeM.set(q, c = utsusi(q, F)); L.push([m, q, c]); m.material = c; }); f.suke9 = { L, H }; }
  else { for (const [m, q, c] of Z.L) if (m.material === c) m.material = q; for (const m of Z.H) if (m.suk9) { m.suk9 = 0; m.visible = true; } f.suke9 = null; }
}
