// 天空の野の裏方：升と草の表を、画を止めずに作る。式は画の側と同じ物（masu.js・chikei.js）。高さの図は、画の側がほどいた物の写しを受け取る
import './karui.js';
import { morau } from './chikei.js';
import { masuG, hayaku, retsu, narasu, aru, KN } from './masu.js';
onmessage = ({ data: d }) => {
  if (d.zu) return morau(d.zu);
  if (d.masu) { const q = hayaku(masuG(...d.masu)); return postMessage({ id: d.id, r: q }, q ? [q.P.buffer, q.N.buffer, q.I.buffer, q.r9.buffer, q.s9.buffer] : []); }
  const q = { X0: d.kusa[0], Z0: d.kusa[1], j: 0, k: 1, D: d.D ?? new Float32Array(KN * KN * 4), E: d.E ?? new Uint8Array(KN * KN * 4) }; retsu(q, KN); narasu(q, KN); postMessage({ id: d.id, r: { D: q.D, E: q.E, kz: aru(q) } }, [q.D.buffer, q.E.buffer]);
};
