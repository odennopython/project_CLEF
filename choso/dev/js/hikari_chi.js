// 地上の照り返しの場：土地の一続きの所だけ、一区画ずつ焼いた光の点（docs/94 §19）。絵の口は都の場と同じ uBa で、空に居る間は都、地上に居る間はいまの区画を差す
//  区画の外・読めない時は、前からの格子（uGI）のまま。地面の式は絵の口が満杯なので、場を読まない（uGI のまま）
import { THREE, G, HIKARI } from './engine.js';
import { OKI } from './hikari_chi_oki.js';
const L = Object.entries(OKI).map(([na, [x0, z0, d, nx, nz, ny]]) => ({ na, x0, z0, d, nx, nz, ny, X: x0 + (nx - 1) * d / 2, Z: z0 + (nz - 1) * d / 2, h: (nx - 1) * d / 2 })), HAIRU = 70, DERU = 130;
let ima = null, T = null, yomu = 0, machi = 0;
const suteru = () => { if (T) { if (G.uBa.value === T) G.uBa.value = null; T.dispose(); T = null; } ima = null; G.uCbA.value.w = 0; };
/** 毎コマ（world.js の _iro から）。up：空の都に居る */
export function chiTick(R, x, z, dt, up, KITE = 1) {
  if (!HIKARI) return; if (up) { if (ima || T) suteru(); return; }
  const soto = q => Math.max(Math.abs(x - q.X), Math.abs(z - q.Z)) - q.h;
  if (ima && soto(ima) > DERU) suteru();
  if (!ima && !yomu && (machi -= dt) <= 0) { machi = .5; let b = null; for (const q of L) if (soto(q) < HAIRU && (!b || soto(q) < soto(b))) b = q; if (b) { yomu = 1; hodoku(b, R).catch(e => { console.warn('地上の場', b.na, e.message); machi = 20; }).finally(() => { yomu = 0; }); } }
  if (ima && T) { const u = G.uCbA.value, k = KITE * (globalThis.CHI9K ?? 1); u.w += Math.max(-dt * 1.2, Math.min(dt * 1.2, k - u.w)); }
}
async function hodoku(q, R) {
  const r = await fetch('assets/ba/' + q.na + '.bin'); if (!r.ok) throw Error(r.status); const b = new Uint8Array(await new Response(new Blob([await r.arrayBuffer()]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); if (b.length !== q.nx * q.nz * q.ny * 12) throw Error('大きさ ' + b.length); if (G.uTk.value.x) return; /* 読む間に空へ上がった */
  const t = new THREE.Data3DTexture(b, q.nx, q.nz, q.ny * 3); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.unpackAlignment = 1; t.needsUpdate = true; t.onUpdate = () => { t.onUpdate = null; t.image = { width: q.nx, height: q.nz, depth: q.ny * 3, data: null }; t.source.dataReady = false; }; R.r.initTexture(t);
  suteru(); T = t; ima = q; G.uBa.value = t; G.uCbA.value.set(q.x0, q.z0, 1 / q.d, 0); G.uCbN.value.set(q.nx, q.nz, q.ny, globalThis.CHI9G ?? 1);
}
