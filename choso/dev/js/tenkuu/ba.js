// 照り返しの場：都の空気の中に置いた光の点（katachi/tenkuu/hikari/ba.mjs が焼く。docs/94）。建物・床・主人公・敵・草・布の全部が、engine.js の giLight から同じ物を読む
//  細かい格子 A＝一続きの道（横 2m、床からの高さ 9 段）、粗い格子 B＝都の全体（横 8m、18 段）。一つの点＝球面調和の一次（色ごと）12 バイト
import { THREE, G, HIKARI } from '../engine.js';
import { EN } from './ba_en.js';
const W = 372, HH = 144, D = 45, hodoku = async b => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
const DAN = [[504.3, 2, 4.4], [404.3, 2, 4.4], [270.2, 2, 4.4], [196.3, 6, 12.7], [130.3, 6, 12.7], [68.5, 8, 17], [-66, 12, 24], [-100, 12, 24]], yuka = x => DAN.reduce((y, [c, h, w]) => y + h * Math.min(1, Math.max(0, (c - x) / w + .5)), 0); // hikari/ba.mjs と engine.js の baDan と同じ
let T = null, p = null;
/** 都へ入る時に一度。読めなければ、前の式のまま */
export function baYobu(R) { if (!HIKARI) return null; return p ??= (async () => { const r = await fetch('assets/tenkuu/ba.bin'); if (!r.ok) throw Error(r.status); const b = await hodoku(await r.arrayBuffer()); if (b.length !== W * HH * D * 4) throw Error('大きさ ' + b.length); const t = T = new THREE.Data3DTexture(b, W, HH, D); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.unpackAlignment = 1; t.needsUpdate = true; t.onUpdate = () => { t.onUpdate = null; t.image = { width: W, height: HH, depth: D, data: null }; t.source.dataReady = false; }; R.initTexture(t);
  EN.forEach(([x, z, a, c, d, f, u], i) => { G.uEb.value[i * 2].set(x, z, a, c); G.uEb.value[i * 2 + 1].set(d, f, u, yuka(x) + 3.2); }); G.uBa.value = t; G.uBk.value = 1; globalThis.BA9 = G.uBk; globalThis.BG9 = G.uBg; globalThis.BN9 = G.uBv; /* 検査で入り切りする口 */ })().catch(e => { p = null; console.warn('照り返しの場', e.message); }); }
/** 地上へ戻ったら手放す */
export function baSute() { G.uBk.value = 0; G.uBa.value = null; T?.dispose(); T = null; p = null; }
