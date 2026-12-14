// bakedpaint.js（TR、docs/156 §19.11）：起動で canvas・JS で描いていた町の絵を、前もって焼いた生の RGBA（assets/paint/<名>.rgba.gz、tools/bake_paint.js が作る）から読む。
//   描く関数（s6paint.js・sky.js）は、焼いた物があれば描かずに同じ DataTexture を作る＝画素は同じ。焼いた物は同じ関数で描いた画素そのもの（固定の種）。
//   無い時・読めない時・DecompressionStream の無い端末・?bakepaint=0 では、前のとおりその場で描く。
const Q = (() => { try { return new URLSearchParams(location.search); } catch (e) { return null; } })();
// 使うのは iOS アプリ（Capacitor：資産は端末の中＝網の遅れが無い）の中だけ。web は前のとおりその場で描く（初回の取りを増やさない。統括 2026-12-14 の決め (c)）。
//   ?bakepaint=1 か localStorage の kz.bakepaint＝1 で web でも使う（検査用）。?bakepaint=0 で使わない
const NATIVE = (() => { try { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); } catch (e) { return false; } })();
const FORCE = (() => { if (Q && Q.has('bakepaint')) return Q.get('bakepaint') !== '0' ? 1 : 0; try { const v = localStorage.getItem('kz.bakepaint'); return v === '1' ? 1 : v === '0' ? 0 : -1; } catch (e) { return -1; } })();
export const BP = { on: (FORCE === 1 || (FORCE === -1 && NATIVE)) && typeof DecompressionStream === 'function', native: NATIVE, data: {}, stat: { hit: [], miss: [] } };
const BASE = 'assets/paint/';
// 前もって読む（boot の最初で待つ）。meta.json の大きさと合わない物は捨てる（描き直しに戻る）
export async function preloadPaint(names) {
  if (!BP.on || !names.length) return;
  let meta = null; try { meta = await (await fetch(BASE + 'meta.json')).json(); } catch (e) { meta = null; }
  if (!meta) { BP.stat.miss.push('meta'); return; }
  await Promise.all(names.map(async (n) => { const m = meta.files && meta.files[n]; if (!m) { BP.stat.miss.push(n); return; }
    try { const r = await fetch(BASE + n + '.rgba.gz'); if (!r.ok || !r.body) throw new Error(String(r.status));
      const buf = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      if (buf.byteLength !== m.w * m.h * 4) throw new Error('size'); BP.data[n] = { u8: new Uint8Array(buf), w: m.w, h: m.h }; }
    catch (e) { BP.stat.miss.push(n); } }));
}
// 描く関数が使う：あれば画素（Uint8Array）を返して手放す。大きさが違えば null（描き直す）
export function takePaint(n, w, h) { const d = BP.data[n]; if (!d) return null; delete BP.data[n]; if (d.w !== w || d.h !== h) { BP.stat.miss.push(n + ':dim'); return null; } BP.stat.hit.push(n); return d.u8; }
