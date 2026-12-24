// 浜の道から、棺の竿の布が見えるか（地面と、置き物の当たり）と、仕掛けが起きる遠さ
import { boot } from './honpen_sekai.mjs';import path from 'path';import { pathToFileURL } from 'url';console.error=console.warn=()=>{};const g=await boot(),{W,P,S}=g;S.inv=1;const { Climb } = await import(pathToFileURL(path.resolve(process.env.HONPEN, 'js/climb.js')).href), C = new Climb(W);
const MM=[[-1146.5,2146.7],[-1147,2134.5],[-1147,2122.3],[-1147,2116],[-1147,2112.3],[-1147.2,2104.6],[-1147.4,2095.5],[-1147.7,2085.8],[-1147.9,2076],[-1149.3,2066.4]];
const s=g.idx.sites.find(s=>s.id==='shima_flat'),d=s.mech[0],cx=s.x+d.x,cz=s.z+d.z,a=d.a,hx=cx-1.6*Math.sin(a),hz=cz-1.6*Math.cos(a),y0=W.raw(cx,cz);console.log('棺',cx,cz,'地面',y0.toFixed(2),'竿',hx.toFixed(1),hz.toFixed(1));
W.tideTo=W.tide=g.LOW;S.tide=0;W.rift=W.mk=0;for(const [x,z] of MM){await g.at(x,z);await g.run(.6);W.fit(x,z);W.fit((x+hx)/2,(z+hz)/2);const dx=hx-x,dz=hz-z,l=Math.hypot(dx,dz),ex=x-dx/l*4.6,ez=z-dz/l*4.6,ey=P.pos.y+2.3;const out=[];for(const h of[.9,2.6,3.6,4.3,4.7]){let by=null;const L=l+4.6;for(let t=.8;t<L-.7;t+=.3){const X=ex+(hx-ex)*t/L,Z=ez+(hz-ez)*t/L,Y=ey+(y0+h-ey)*t/L;if(W.raw(X,Z)>Y){by='地'+Z.toFixed(0);break;}if(C.solid(X,Y,Z)>1){by='物'+X.toFixed(0)+','+Z.toFixed(0);break;}}out.push(h+(by?'×'+by:'○'));}
 const M=g.mech.awakeList().find(M=>M.type==='hitsugi');console.log('道',x,z,'遠さ',l.toFixed(0),'起きている',!!M,out.join(' '));}
process.exit(0)
