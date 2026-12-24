import {MeshoptSimplifier as S} from './ms.mjs';import fs from 'fs';await S.ready;const R='/home/user/project_CLEF/choso/game/assets/';const K=JSON.parse(fs.readFileSync(R+'kit.json'));const F={};
let tot=[0,0,0,0,0],t0=0,shared=0;const o=[];
for(const k in K){const e=K[k];if(k.includes('@')||e.i<900)continue;const b=F[e.f]??=fs.readFileSync(R+e.f);const ab=b.buffer.slice(b.byteOffset+e.o,b.byteOffset+e.o+e.v*20+e.i*2);const P=new Float32Array(ab,0,e.v*3),N=new Int8Array(ab,e.v*12,e.v*4),I=new Uint32Array(new Uint16Array(ab,e.v*(e.uv?20:16),e.i));
 if(e.g){const own=new Int16Array(e.v).fill(-1);e.g.forEach(([m,a,c],gi)=>{for(let i=a;i<a+c;i++){if(own[I[i]]>=0&&own[I[i]]!==gi)shared++;own[I[i]]=gi}})}
 const A=new Float32Array(e.v*3);for(let i=0;i<e.v;i++)for(let c=0;c<3;c++)A[i*3+c]=N[i*4+c]/127;
 const r=[e.i/3];const t=performance.now();for(const er of[.035,.1,.3]){const [q,x]=S.simplifyWithAttributes(I,P,3,A,3,[.03,.03,.03].map(v=>v*0+er*.5),null,0,er,['ErrorAbsolute','Prune','Permissive']);r.push(q.length/3)}
 const dt=performance.now()-t;t0+=dt;r.push((K[k+'@far']?.i??0)/3);o.push([k,r.map(Math.round).join('/'),dt|0,e.r]);}
o.sort((a,b)=>parseInt(b[1])-parseInt(a[1]));console.log(o.slice(0,60).map(x=>x.join(' ')).join('\n'),'\n',t0|0,'ms shared',shared);
