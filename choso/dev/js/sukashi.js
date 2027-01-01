// 目の前で体が透けている間、手に持つ物・背負う物も同じ濃さで透かす（虫 M-28。都の者や斧・槍の得物だけが、宙に残って見えた）
//  得物の材は、同じ形を持つ全員で分け合う（まとめて一度で描くため）。だから普段はそのまま描き、透けている間だけ、その者だけの材へ差し替える。式は元と同じ物を使うので、組み直しは起きない
//  差し替えられない物（塩の皮など）は、半分より薄くなったら描かない
import { BAYER } from './char.js'; import { G } from './engine.js';
const ZAI = new WeakMap(), HA = .985;
/** 材 m の「濃さの値だけが違う写し」の作り方を登録する。mk(fade) は新しい材を返す */
export const toroku = (m, mk) => { ZAI.set(m, mk); return m; };
/** 普通の材に、濃さの口を足して登録する。h は元の式の直し（無ければ空）。元も写しも同じ式になる */
export function kuchi(m, key) { const h = m._obc, ir = (q, f) => { q.onBeforeCompile = (s, r) => { h?.call(q, s, r); s.uniforms.uFade = f; s.uniforms.uTb = G.uTa; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFade;' + BAYER).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if(uFade<.995&&bayer(gl_FragCoord.xy)>=uFade) discard;'); }; q.customProgramCacheKey = () => key; return q; }; ir(m, { value: 1 }); return toroku(m, f => ir(m.clone(), f)); }
/** 登録した材 m の、濃さ fade だけが違う写し */
export const utsushi = (m, fade) => ZAI.get(m)(fade);
const hanasu = (C, o) => { if (!C || !o.userData.held) return; for (const g of C.G.values()) { const i = g.L.indexOf(o); if (i >= 0) { g.L.splice(i, 1); break; } } C.free(o); }; // まとめ描きの組から、その場で外す。次の見直し（14 コマごと）を待つと、透けない方が残って描かれる
/** 敵 f の持ち物を、体の濃さに合わせる。毎コマ、濃さを決めた後に呼ぶ。C は R.crowd */
export function sukasu(f, C) {
  const u = f.body.fade, L = f.su9; if (u.value > HA || f.body.root.visible === false) { if (L) { for (const q of L) { if (q.m) { if (q.o.material === q.m) q.o.material = q.m0; } else if (q.h) q.o.layers.mask = q.h; } f.su9 = null; } return; }
  if (!L) { const N = f.su9 = [], K = f.suK ??= new Map(); f.body.root.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || Array.isArray(o.material) || !o.geometry.attributes.position || o.geometry.attributes.position.count < 4) return; const m0 = o.material; if (m0.U?.uFade === u || m0 === f.body.mat || m0.transparent || m0.isShaderMaterial) return; const mk = ZAI.get(m0); if (!mk) { N.push({ o, h: 0 }); return; } let m = K.get(m0); if (!m) K.set(m0, m = mk(u)); hanasu(C, o); o.material = m; N.push({ o, m, m0 }); }); return; }
  for (const q of L) if (!q.m) { if (u.value < .5) { if (!q.h && q.o.layers.mask + (q.o.userData.held ? 1 : 0)) { hanasu(C, q.o); q.h = q.o.layers.mask; q.o.layers.mask = 0; } } else if (q.h && u.value > .55) { q.o.layers.mask = q.h; q.h = 0; } }
}
