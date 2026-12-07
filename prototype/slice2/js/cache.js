// cache.js（縦切りの写し：lab_char/cache.js。DB の名前と、得物の先の戻し方だけ変えた）：作り替えの結果（形・線の殻・アトラス・顔影の絵）を IndexedDB に置き、2回目の読み込みでは作り替えを飛ばす（docs/72 §12）。
// 鍵＝版の番号＋VRM の URL＋役＋作り替えの設定。作り替えの中身（nagi.js・rivals.js・lod.js）を変えたら VER を上げる＝古い物は読まれない（同じ名前の古い鍵は消す）。
// 読めない・置けない・時間切れ（Safari の個人用ブラウズ等）は try/catch と時間切れで素通りし、毎回作り替える（前と同じ動き）。?nocache で使わない。
import * as THREE from 'three';
import { buildNagi, assemble } from './nagi.js';

export const VER = 4;   // 4：VRM を軽くした（形キーを 5 つに・絵を 512 以下に。docs/78 §51）。3：線の太さ係数 aLd（頂点属性）を足した（docs/78 §46）。2：本体の簡略版（bodyLo）を足した（docs/78 §42）
const DB = 'slice_built', STORE = 'b', TIMEOUT = 2500;
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
let dbp = null;
function db() {
  if (!dbp) dbp = withTimeout(new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('blocked')); }), TIMEOUT);
  return dbp;
}
const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function get(key) { const d = await db(); return withTimeout(req(d.transaction(STORE, 'readonly').objectStore(STORE).get(key)), TIMEOUT); }
async function put(key, val, prefix) {
  const d = await db();
  return withTimeout(new Promise((res, rej) => { const tx = d.transaction(STORE, 'readwrite'), os = tx.objectStore(STORE);
    const rk = os.getAllKeys(); rk.onsuccess = () => { for (const k of rk.result) if (k !== key && String(k).replace(/^v\d+\|/, '').startsWith(prefix)) os.delete(k); };   // 同じ人物の古い版・古い設定を消す（版の番号は問わない）
    os.put(val, key); tx.oncomplete = () => res(true); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); }), 15000);
}
// 形を構造化複製できる素の物へ（型付き配列はそのまま入る）
const packGeo = (g) => g && { attrs: Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, { a: a.array, n: a.itemSize, z: a.normalized }])), index: g.index.array,
  morph: g.morphAttributes.position ? Object.fromEntries(Object.entries(g.morphAttributes).map(([k, l]) => [k, l.map((a) => a.array)])) : null, rel: g.morphTargetsRelative };
const unpackGeo = (o) => { if (!o) return null; const g = new THREE.BufferGeometry(); for (const k in o.attrs) g.setAttribute(k, new THREE.BufferAttribute(o.attrs[k].a, o.attrs[k].n, o.attrs[k].z)); g.setIndex(new THREE.BufferAttribute(o.index, 1));
  if (o.morph) { for (const k in o.morph) g.morphAttributes[k] = o.morph[k].map((a) => new THREE.BufferAttribute(a, 3)); g.morphTargetsRelative = o.rel; } return g; };
const png = (cv) => new Promise((res, rej) => cv.toBlob((b) => (b ? b.arrayBuffer().then(res, rej) : rej(new Error('toBlob'))), 'image/png'));
async function toCanvas(buf) {
  const bm = await createImageBitmap(new Blob([buf], { type: 'image/png' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; c.getContext('2d').drawImage(bm, 0, 0); if (bm.close) bm.close(); return c;
}
// info の中の Vector3（ポニーテールの根元）を戻す
const V3 = (o) => (o && 'x' in o ? new THREE.Vector3(o.x, o.y, o.z) : o);
function reviveInfo(info) { if (info.pony) { info.pony.off = V3(info.pony.off); info.pony.dir = V3(info.pony.dir); } for (const k of ['tip', 'grip', 'tipBack']) if (info[k]) info[k] = V3(info[k]); return info; }   // 縦切り：得物の先と握り（chars.js）

const hide = (info, p) => Object.defineProperty(info, 'saved', { value: p, enumerable: false, configurable: true });   // 保存の Promise（JSON に出さない）
// buildNagi の代わりに呼ぶ。name：役の名前（同じ VRM を別の役に使うので鍵に入れる）。戻り値は buildNagi と同じ（info.cache＝'hit'|'miss'|'off'|'error:…'、info.buildMs、info.saved＝保存の Promise）
export async function buildNagiCached(vrm, root, rig, opt, o) {
  const t0 = performance.now(), prefix = o.url + '|' + o.name + '|';
  const key = 'v' + VER + '|' + prefix + JSON.stringify(opt, (k, v) => (typeof v === 'function' ? undefined : v));
  if (o.use !== false && typeof indexedDB !== 'undefined') {
    try {
      const hit = await get(key);
      if (hit && hit.ver === VER) {
        const [cv, tc] = await Promise.all([toCanvas(hit.atlas), toCanvas(hit.th)]);
        const info = reviveInfo(hit.info);
        const built = assemble(vrm, { geos: { body: unpackGeo(hit.geos.body), bodyLo: unpackGeo(hit.geos.bodyLo), bodyL: unpackGeo(hit.geos.bodyL), face: unpackGeo(hit.geos.face), faceL: unpackGeo(hit.geos.faceL) }, cv, tc, thRect: hit.thRect, faceSrc: hit.faceSrc, info });
        info.cache = 'hit'; info.buildMs = Math.round(performance.now() - t0); hide(info, Promise.resolve(false)); return built;
      }
    } catch (e) { console.info('[slice] 作り替えのキャッシュを読めなかった（作り替える）：' + (e && e.message)); }
  }
  const built = buildNagi(vrm, root, rig, opt), info = built.info;
  info.buildMs = Math.round(performance.now() - t0); info.cache = o.use === false ? 'off' : 'miss';
  hide(info, o.use === false ? Promise.resolve(false) : (async () => {   // 描き始めを待たせない（保存は後ろで）
    try { const r = built.res, G = r.geos;
      const [atlas, th] = await Promise.all([png(r.cv), png(r.tc)]);
      const clean = JSON.parse(JSON.stringify(info, (k, v) => (k === 'cache' || k === 'buildMs' ? undefined : v)));
      await put(key, { ver: VER, geos: { body: packGeo(G.body), bodyLo: packGeo(G.bodyLo), bodyL: packGeo(G.bodyL), face: packGeo(G.face), faceL: packGeo(G.faceL) }, atlas, th, thRect: r.thRect, faceSrc: r.faceSrc, info: clean }, prefix);
      return true;
    } catch (e) { console.info('[slice] 作り替えのキャッシュを置けなかった：' + (e && e.message)); return false; } })());
  return built;
}
