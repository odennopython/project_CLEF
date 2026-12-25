// 本物の地面・置き物の当たり・見通し（ray）を、画面なしの道具へ渡す口。中身は check_climb_world.mjs の頭と同じ（本編の stream.js・world.js・terrain.js・dan.js から切り出す）
// 本編の世界に置いた姿で、登れるかを見る。画面は使わない（1分かからない）。世界を焼き直した時・家のまわりに物を足した時に通す
//   node tools/check_climb_world.mjs [ゲームの写し] [家の名 …]         村の家の四方から11秒ずつ。○＝屋根か上の面に着いた
//   node tools/check_climb_world.mjs [写し] ichi:名 [名…]               その部品の置き場所を書き出す
//   node tools/check_climb_world.mjs [写し] kind:名 [数]                 その部品を世界の3か所（既定）で、八方から
// 地面（height・fine）・置き物（inst）・当たりと立つ面（index.json の kit）・動きの決まり（climb.js・world.js・stream.js・terrain.js）を、本編のまま読む
// 見ない物：敵、動く物（舟・門・戸）、潮の高い時、画。check_climb.cjs（ブラウザ）と同じ出発点・同じ秒数。食い違ったら、ブラウザの方を信じる
import fs from 'fs'; import os from 'os'; import path from 'path'; import zlib from 'zlib'; import {fileURLToPath} from 'url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')+'/',A=[ROOT+'game'],G=(A[0]&&fs.existsSync(A[0]+'/js/climb.js')?A.shift():ROOT+'game')+'/',J=G+'js/',rd=f=>fs.readFileSync(J+f,'utf8'),V=!!process.env.V;
const s=rd('stream.js'),w=rd('world.js'),te=rd('terrain.js'),D=fs.mkdtempSync(path.join(os.tmpdir(),'climbw-'));process.on('exit',()=>fs.rmSync(D,{recursive:true,force:true}));
fs.writeFileSync(D+'/climb.mjs',rd('climb.js').replace(/^import .*$/m,'export class V3_{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}set(x,y,z){this.x=x;this.y=y;this.z=z;return this}clone(){return new V3_(this.x,this.y,this.z)}copy(o){return this.set(o.x,o.y,o.z)}}const THREE={Vector3:V3_};'));
const cut=(t,a)=>{const i=t.indexOf(a);if(i<0)throw Error('決まりが見つからない '+a);return t.slice(i,t.indexOf('\n  }',i)+4)},grid=s.slice(s.indexOf('export class Grid'),s.indexOf('// 人の周りの正方形'));
fs.writeFileSync(D+'/w.mjs',`${/^const NAT *=.*$/m.exec(s)?.[0].replace(/\/\/.*$/,'')??''}\nconst CELL=8,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),HALF=2560,TN=2561;let YB=-64,K=1;${grid}\nexport class W{constructor(d){Object.assign(this,d);YB=d.yb;K=d.yr/65535;this.grid=new Grid();this.plat=[];this.dyn=[]}hid(t){return t&&(t&4?false:true)}\n${cut(te,'  raw(x, z) {')}\nlift(x,z){return this.dan?this.dan.at(x,z):0}raw0(x,z){return this.raw(x,z)-this.lift(x,z)}get t(){return this}\n${cut(s,'  solid(name, r, own, keys)')}\n${cut(w,'  ground(x, z, y = 1e9)')}\n${cut(w,'  move(p, dx, dz, r)')}\n${cut(w,'  ray(a, b, rad = .25, cam = 0)')}\n}`);
const{Climb,V3_}=await import(D+'/climb.mjs'),{W}=await import(D+'/w.mjs');
import {createRequire} from 'module'; const {climbStart}=createRequire(import.meta.url)('./climb_start.js');
const wd=G+'assets/world/',inf=f=>new Uint8Array(zlib.inflateRawSync(fs.readFileSync(wd+f))),idx=JSON.parse(fs.readFileSync(wd+'index.json')),N=2561,n2=N*N,hb=inf('height.bin'),H=new Uint16Array(n2);
for(let j=0,k=0;j<N;j++)for(let i=0;i<N;i++,k++){const z=hb[k]|hb[k+n2]<<8,d=(z>>>1)^-(z&1);H[k]=d+(i?H[k-1]:0)+(j?H[k-N]:0)-(i&&j?H[k-N-1]:0)}
const fb=fs.existsSync(wd+'fine.bin')?inf('fine.bin'):new Uint8Array(4),F={n:new Uint32Array(fb.slice(0,4).buffer)[0],I:new Uint16Array(25600)};{const n=F.n,T=65,AA=T*T,AW=2015;F.w=AW;F.H=new Uint16Array(AW*Math.max(1,Math.ceil(n/31))*T);const xy=fb.subarray(4,4+n*2),lo=4+n*2,up=lo+n*AA;for(let k=0;k<n;k++){F.I[xy[k*2+1]*160+xy[k*2]]=k+1;const x0=k%31*T,y0=(k/31|0)*T;for(let j=0,p=k*AA;j<T;j++)for(let i=0;i<T;i++,p++){const z=fb[lo+p]|fb[up+p]<<8,d=(z>>>1)^-(z&1),q=(y0+j)*AW+x0+i;F.H[q]=d+(i?F.H[q-1]:0)+(j?F.H[q-AW]:0)-(i&&j?F.H[q-AW-1]:0)}}}
{const kf=process.env.KIT;if(kf){const M=JSON.parse(fs.readFileSync(kf)).modules;for(const n in idx.kit)if(M[n])idx.kit[n]={...idx.kit[n],col:M[n].col??[],plat:M[n].plat??[]}}}   // KIT=約束表.json で、焼き直す前に部品の当たりだけ差し替えて見る
const L0=new W({H,F,yb:idx.yb,yr:idx.yr,kit:idx.kit}),ib=inf('inst.bin'),off=new Uint32Array(ib.buffer.slice(0,1604)),dv=new DataView(ib.buffer,1604),kind=idx.kinds.map(k=>k.kind??k.name??k),PL=[];
for(let t=0;t<400;t++)for(let i=off[t];i<off[t+1];i++){const o=i*20,u=q=>dv.getUint16(o+q,true),g=q=>dv.getInt16(o+q,true);let q=[g(8),g(10),g(12),g(14)];const l=Math.hypot(...q)||1;q=q.map(v=>v/l);{const hk={iwa_tobira_l:1.63,iwa_tobira_r:-1.63}[kind[u(16)]];if(hk){q=[0,Math.sin(hk/2),0,Math.cos(hk/2)];for(const c of idx.kit[kind[u(16)]].col)c.b=0}}/* 開いた板戸。本編の stream.js の HIRAKU と同じ */const sc=u(6)/8192,[x,y,z,ww]=q,m=[1-2*(y*y+z*z),2*(x*y+z*ww),2*(x*z-y*ww),0,2*(x*y-z*ww),1-2*(x*x+z*z),2*(y*z+x*ww),0,2*(x*z+y*ww),2*(y*z-x*ww),1-2*(x*x+y*y)].map(v=>v*sc);
 const r={nm:kind[u(16)],x:(t%20)*256-2560+u(0)/65535*256,y:u(4)/65535*idx.yr+idx.yb,z:(t/20|0)*256-2560+u(2)/65535*256,s:sc,m,fl:dv.getUint8(o+19)};PL.push(r)}
// 段と溝（dan.js がある写しだけ）。式は本編の dan.js。小物は本編の stream.js と同じに、段の分だけ上下させる
import {danLift} from './dan_lift.mjs'; {const d=await danLift(G,{H,idx,base:(x,z)=>{const k=L0.dan;L0.dan=null;const h=L0.raw(x,z);L0.dan=k;return h}});if(d&&!process.env.NODAN){L0.dan=d;for(const p of PL)if((idx.kit[p.nm]?.r??1.5)*p.s<2.6)p.y+=d.at(p.x,p.z)}}
// 使う所のまわりだけ当たりを組む
const roofed=p=>{for(const q of L0.grid.at(p.x,p.z)?.p??[]){const X=p.x-q.x,Z=p.z-q.z,lx=X*q.c-Z*q.s,lz=X*q.s+Z*q.c;if(Math.abs(lx)>q.w||Math.abs(lz)>q.l)continue;const h=q.y0+(q.y1-q.y0)*(lz/q.l*.5+.5)-p.y;if(h>1.8&&h<7)return true}return false};
const near=(x,z,R)=>{L0.grid.m.clear();let n=0;for(const p of PL)if(!(p.fl&2)&&!(p.fl&8)&&Math.hypot(p.x-x,p.z-z)<R+(idx.kit[p.nm]?.r??3)*p.s){const k=[],c0=p.nm;L0.solid(p.nm,p,c0+'@'+(n++),k)}};
export { L0, near, PL, idx };
