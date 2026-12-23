// 敵の立ち所を、段と溝（game/js/dan.js）を足した後の地面で確かめる。--naosu で、段の急な所に立つ者を 2.5m 以内の緩い所へずらす
//   node tools/fill/tachi.mjs <焼いた world の道/> <design/regions の道/> [--naosu]     dan.js の式をそのまま読むので、式を変えても合う
//   合格した場面（id の末尾が _k数字）と、高さを決めてある敵（y 付き）は動かさない
import fs from 'fs'; import zlib from 'zlib';
const { danMap, Lift } = await import('data:text/javascript;base64,' + fs.readFileSync(new URL('../../game/js/dan.js', import.meta.url)).toString('base64'));
const [B, root] = process.argv.slice(2).map(a => a.endsWith('/') ? a : a + '/'), FIX = process.argv.includes('--naosu'), N = 2561, n2 = N * N, get = n => new Uint8Array(zlib.inflateRawSync(fs.readFileSync(B + n)));
const hb = get('height.bin'), H = new Uint16Array(n2); for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) { const z = hb[k] | hb[k + n2] << 8, d = (z >>> 1) ^ -(z & 1); H[k] = d + (i ? H[k - 1] : 0) + (j ? H[k - N] : 0) - (i && j ? H[k - N - 1] : 0); }
const path = get('ground.bin').slice(0, n2), fb = get('fine.bin'), F = { n: new Uint32Array(fb.slice(0, 4).buffer)[0], I: new Uint16Array(25600) }; for (let k = 0; k < F.n; k++) F.I[fb[4 + k * 2 + 1] * 160 + fb[4 + k * 2]] = k + 1;
const idx = JSON.parse(fs.readFileSync(B + 'index.json')), ib = get('inst.bin'); const K = 640 / 65535;
const OF = new Map(); const files = fs.readdirSync(root).filter(f => /_ume\.json$/.test(f)); let sites = []; for (const f of files) { const J = JSON.parse(fs.readFileSync(root + f)); OF.set(f, J); for (const s of J.sites) sites.push(s); }
// 新しい設計の拠点に差し替える（ume 以外は索引のまま）
const ume = new Set(sites.map(s => s.id)), old = idx.sites.filter(s => !/_ume/.test(s.id) && !/^(ume|kata|saki|itadaki|michi|hashi)_/.test(s.id)); idx.sites = [...old, ...sites];
const D = danMap({ H, path, F, inst: ib.buffer.slice(ib.byteOffset, ib.byteOffset + ib.length), idx }), raw0 = (x, z) => { x = Math.min(2559.99, Math.max(0, (x + 2560) / 2)); z = Math.min(2559.99, Math.max(0, (z + 2560) / 2)); const i = x | 0, j = z | 0, a = x - i, b = z - j, m = j * N + i; return K * (a + b < 1 ? H[m] + (H[m + 1] - H[m]) * a + (H[m + N] - H[m]) * b : H[m + N + 1] + (H[m + N] - H[m + N + 1]) * (1 - a) + (H[m + 1] - H[m + N + 1]) * (1 - b)) - 64; };
const L = new Lift(D.d, raw0), g = (x, z) => { L.cx = x; L.cz = z; return raw0(x, z) + L.at(x, z); }, sl = (f, x, z, e) => Math.hypot(f(x + e, z) - f(x - e, z), f(x, z + e) - f(x, z - e)) / (2 * e);
const R = []; for (const s of sites) for (const e of s.foes ?? []) { const x = s.x + (e.x ?? 0), z = s.z + (e.z ?? 0); let mn = 1e9, mx = -1e9; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = g(x + .5 * Math.cos(a), z + .5 * Math.sin(a)); mn = Math.min(mn, q); mx = Math.max(mx, q); } const y0 = g(x, z); R.push({ S: s, e, s: s.id, k: e.k, x, z, y: e.y, ka: e.kaname, dan: L.at(x, z), g: y0, s0: sl(raw0, x, z, .5), s1: sl(g, x, z, .5), mn: mn - y0, mx: mx - y0 }); }

console.log('敵', R.length, '段の目', D.any, 'dan>5cm', R.filter(r => Math.abs(r.dan) > .05).length, 'dan>30cm', R.filter(r => Math.abs(r.dan) > .3).length, '傾き 前/後 >0.7', R.filter(r => r.s0 > .7).length, R.filter(r => r.s1 > .7).length, '>1.0', R.filter(r => r.s0 > 1).length, R.filter(r => r.s1 > 1).length, 'yつき', R.filter(r => r.y != null).length, 'yつきでdan>10cm', R.filter(r => r.y != null && Math.abs(r.dan) > .1).length, '印の傾き>0.7', R.filter(r => r.ka && r.s1 > .7).length, '水面下<0.4m', R.filter(r => r.g < 0.4).length);

// 立ち所の直し：段の急な所（足もとの傾き .7 より上で、段を足す前は .7 以下だった所と、印の持ち手）に立つ者を、2.5m 以内の、緩くて物の無い所へずらす
if (FIX) {
const mv=[], kit=idx.kit, P=[]; for(const s of sites) for(const b of s.build??[]) { const q=kit[b.m]??{}; P.push([s.x+(b.x??0), s.z+(b.z??0), Math.min(4,(q.r??1)*(b.s??1))]); }
const M=ib.length; { const dv=new DataView(ib.buffer, ib.byteOffset), off=new Uint32Array(ib.slice(0,1604).buffer); for(let t=0;t<400;t++) for(let i=off[t];i<off[t+1];i++){ const p=1604+i*20, r=(kit[idx.kinds[dv.getUint16(p+16,true)]]?.r??1.5)*dv.getUint16(p+6,true)/8192; P.push([(t%20)*256-2560+dv.getUint16(p,true)/65535*256,(t/20|0)*256-2560+dv.getUint16(p+2,true)/65535*256,Math.min(4,r)]); } }
for(const r of R){ if(r.y!=null||/_k\d+$/.test(r.s)||!(r.s1>.7&&(r.s0<=.7||r.ka))) continue; let best=null; const near=P.filter(p=>Math.hypot(p[0]-r.x,p[1]-r.z)<7), ot=R.filter(q=>q!==r&&Math.hypot(q.x-r.x,q.z-r.z)<6);
  for(let d=.5;d<=2.5;d+=.25) for(let i=0;i<24;i++){ const a=i*Math.PI/12,x=r.x+d*Math.sin(a),z=r.z+d*Math.cos(a), clr=Math.min(9,...near.map(p=>Math.hypot(p[0]-x,p[1]-z)-Math.max(.55,p[2]*.75)-.15)), was=Math.min(9,...near.map(p=>Math.hypot(p[0]-r.x,p[1]-r.z)-Math.max(.55,p[2]*.75)-.15)); if(clr<Math.min(.35,was)||ot.some(q=>Math.hypot(q.x-x,q.z-z)<1.3)) continue; const h=g(x,z); if(h<.4||Math.abs(h-r.g)>1.2) continue; const s1=sl(g,x,z,.5); if(s1>.55) continue; const c=d+s1*2; if(!best||c<best.c) best={c,x,z,s1,d}; }
  mv.push({r,s:r.s,k:r.k,x:r.x,z:r.z,s1:r.s1,to:best}); }
for (const m of mv) if (m.to) { m.r.e.x = Math.round((m.to.x - m.r.S.x) * 100) / 100; m.r.e.z = Math.round((m.to.z - m.r.S.z) * 100) / 100; m.r.S.m8 = 1; }
for (const [f, J] of OF) { let c = 0; for (const s of J.sites) if (s.m8) { delete s.m8; c++; } if (c) { fs.writeFileSync(root + f + '.t', JSON.stringify(J)); fs.renameSync(root + f + '.t', root + f); } }
console.log('直した', mv.filter(m => m.to).length, '見つからない', mv.filter(m => !m.to).map(m => [m.s, m.k]), '最大のずれ', Math.max(0, ...mv.filter(m => m.to).map(m => m.to.d))); }
