// 天空の野の裏方への口。裏方が動かない端末（古い版）では、だめ（dame）になるだけ：頼む側が、今までどおり少しずつ作る
import { ageru } from './chikei.js';
import { FIRST } from '../engine.js';
export class Ura {
  constructor() { this.L = new Map(); this.id = 0; this.dame = 0; try { const w = this.w = new Worker(new URL('./chikei-worker.js' + FIRST, import.meta.url), { type: 'module' }); w.onmessage = ({ data: d }) => { const q = this.L.get(d.id); this.L.delete(d.id); q?.f(d.r); }; w.onerror = w.onmessageerror = e => { e.preventDefault?.(); this.sute('動かない ' + (e.message ?? '')); }; const zu = ageru(); w.postMessage({ zu }, [zu.Q.buffer, zu.O.buffer]); } catch (e) { this.sute(e.message); } }
  /** 頼む。戻りは番号（だめなら 0）。8 秒かつ 240 コマ返らなければ、裏方をやめる（眠っていた間は数えない） */
  tanomu(m, f, T = []) { if (this.dame) return 0; const id = ++this.id; this.L.set(id, { f, t: performance.now() }); this.w.postMessage({ ...m, id }, T); return id; }
  /** 毎コマ：止まった裏方を見限る */
  miru() { if (this.L.size && !this.dame) { const q = this.L.values().next().value; q.n = (q.n ?? 0) + 1; if (q.n > 240 && performance.now() - q.t > 8000) this.sute('返らない'); } }
  sute(na) { if (na) console.warn('野の裏方', na); this.dame = 1; this.w?.terminate(); this.w = null; this.L.clear(); }
}
