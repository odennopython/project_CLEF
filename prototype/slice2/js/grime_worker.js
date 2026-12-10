// grime_worker.js：合羽の使い込んだ跡の画素の計算を、遊びの裏（Worker）で回す（docs/127 P1）。計算は grime_px.js の同じ関数＝画素は同じ。
//   受け：{ id, D（RGBA の ArrayBuffer、渡し切り）, a：[TWp, THp, H0, py, s, k, sd], row, col, hy }。返し：{ id, D }（渡し切り）
import { grimePx } from './grime_px.js';
self.onmessage = (ev) => { const m = ev.data; try { const D = new Uint8ClampedArray(m.D), [TWp, THp, H0, py, s, k, sd] = m.a; grimePx(D, TWp, THp, H0, py, s, k, sd, m.row, m.col, m.hy); self.postMessage({ id: m.id, D: D.buffer }, [D.buffer]); }
  catch (e) { self.postMessage({ id: m.id, err: String(e && e.message) }); } };
