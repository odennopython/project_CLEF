// 攻撃の合図（床の印・予告の光・息・飛ぶ物）の式。二つの守り：
//  一、sugu：式が組み上がるのを隠れて待たせない（three.module.js の matazu を通さず、その場で組む）。止まる時は遊びの時も一緒に止まるので、合図が当たりより後に出る事はない
//  二、aizu：幕の裏で、見本から先に組んでおく（game.js の kumu9）。見本の材は手放さない。手放すと、式も一緒に捨てられる
import { THREE } from './engine.js';
export const sugu = m => { m.aizu = true; return m; };
let L = []; const NOKOSU = [];
/** f() → 材か、物。まだ作れない時は null を返す（次の幕でまた尋ねる） */
export const aizu = (...f) => { L.push(...f); };
let FXM = null; /** 神々・主の床の印と光：式の文字を渡しておく。材の形は foes.js の fxMat */
export const fxKata = f => { FXM = f; }, aizuFx = (...F) => aizu(...F.map(q => () => FXM && FXM(q, {}, 0)));
/** まだ組んでいない見本を一まとめに。無ければ null */
export function aizuMihon() { if (!L.length) return null; const G = new THREE.Group(), g = new THREE.PlaneGeometry(1, 1), N = []; for (const f of L) { let o = null; try { o = f(); } catch (e) { console.warn('合図の見本', e.message); continue; } if (!o) { N.push(f); continue; } for (const q of [o].flat()) { const m = q.isMaterial ? new THREE.Mesh(g, q) : q; sugu(m.material); m.visible = true; G.add(m); } } L = N; if (!G.children.length) return null; NOKOSU.push(G); return G; }
