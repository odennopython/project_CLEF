// 段と溝（game/js/dan.js）の、始める時の計算を先にしておく：node tools/pack_dan.mjs <game> [出力の game]
//   dan.bin    danMap の出力（4m の目、1281²×2、面ごと）。区画の分は split_world.py が q/ へ入れるので、これより先に回す
//   inst2.bin  置き物の一覧。小物（半径2.6m未満）の高さに、Lift.at の分を足してある。欄ごとに並べ替えて差にしてある（小さくなる）
// 式は dan.js の物をそのまま呼ぶ。dan.js か世界を変えたら回す（split_world.py の前）
import fs from 'node:fs';import path from 'node:path';import zlib from 'node:zlib';import{pathToFileURL}from'node:url';
const G=path.resolve(process.argv[2]),O=path.resolve(process.argv[3]??G),wd=G+'/assets/world/',od=O+'/assets/world/',inf=n=>new Uint8Array(zlib.inflateRawSync(fs.readFileSync(wd+n))),put=(n,b)=>{const z=zlib.deflateRawSync(b,{level:9});fs.rmSync(od+n,{force:true});fs.writeFileSync(od+n,z);return z.length;};
const{danLift}=await import(pathToFileURL(process.env.DAN_LIFT??path.resolve(import.meta.dirname,'dan_lift.mjs')).href),idx=JSON.parse(fs.readFileSync(wd+'index.json','utf8')),L=await danLift(process.env.DAN_GAME??G,{idx});if(!L)throw Error('dan.js が無い');
const at0=Object.getPrototypeOf(L).at;const N=1281,d=new Uint8Array(N*N*2);for(let c=0;c<2;c++)for(let k=0;k<N*N;k++)d[c*N*N+k]=L.D[k*2+c];const a=put('dan.bin',d);
const b=inf('inst.bin'),off=new Uint32Array(b.buffer.slice(b.byteOffset,b.byteOffset+1604)),n=off[400],dv=new DataView(b.buffer,b.byteOffset+1604),kr=idx.kinds.map(k=>(idx.kit[k]??{}).r??1.5);let m=0,mx=0;
for(let t=0;t<400;t++)for(let i=off[t];i<off[t+1];i++){const o=i*20,s=dv.getUint16(o+6,true)/8192;if(kr[dv.getUint16(o+16,true)]*s>=2.6)continue;const x=(t%20)*256-2560+dv.getUint16(o,true)/65535*256,z=(t/20|0)*256-2560+dv.getUint16(o+2,true)/65535*256;L.cx=L.cz=0;const h=at0.call(L,x,z);if(!h)continue;m++;mx=Math.max(mx,Math.abs(h));dv.setUint16(o+4,Math.max(0,Math.min(65535,Math.round(dv.getUint16(o+4,true)+h/idx.yr*65535))),true);}
const w=new Uint16Array(b.buffer.slice(b.byteOffset+1604)),out=[Buffer.from(b.subarray(0,1604))];const S=new Int16Array(w.buffer),two=f=>{const z=Buffer.alloc(n*2);for(let i=0;i<n;i++){const e=f(i);z[i]=e&255;z[n+i]=e>>8;}out.push(z);},zz=v=>(v=v<<16>>16,(v<<1^v>>15)&65535);
for(const c of[0,1,2])two(i=>zz(w[i*10+c]-(i?w[i*10-10+c]:0)));for(const c of[3,4,5,6])two(i=>zz(w[i*10+c]));
// 向きの4つ目は、ほかの3つから出る。計算との差と符号だけを持つ
two(i=>{const[a,y,c,q]=[4,5,6,7].map(k=>S[i*10+k]),r=Math.round(Math.sqrt(Math.max(0,32767*32767-a*a-y*y-c*c))),v=(q<0?-q:q)-r;return((v<<1^v>>31)<<1)|(q<0?1:0);});two(i=>zz(w[i*10+8]-(i?w[i*10-2]:0)));{const e=Buffer.alloc(n);for(let i=0;i<n;i++)e[i]=b[1604+i*20+19];out.push(e);}/* 18 番目の値は、画面側では使っていないので持たない */const c=put('inst2.bin',Buffer.concat(out));
console.log(`dan.bin ${(a/1e3).toFixed(0)}KB　置き物 ${n} のうち上下した小物 ${m}（最大 ${mx.toFixed(2)}m）　inst2.bin ${(c/1e6).toFixed(2)}MB`);
