// 動かした岩の下から、その岩のあった高さへ登る。前と後で、届いた高さを比べる。体力（スタミナ）は本編どおり減る
import fs from 'fs';import { boot } from '/home/user/project_CLEF/choso/tools/honpen_sekai.mjs';const log=console.log;console.error=console.warn=()=>{};const g=await boot(),{W,P,IN,S}=g;S.inv=1;for(const s of W.sites)s.foes=[];
const D=JSON.parse(fs.readFileSync('naoshi.json')).filter(d=>d.how!=='外'&&d.e0.sl>1&&d.w>1.8),st=Math.max(1,Math.floor(D.length/+(process.argv[2]??70))),o=[];
for(let n=0;n<D.length;n+=st){const d=D[n];let [x,y,z]=d.from;const x0=x,z0=z;const gr=(x,z)=>{const e=1,a=(W.raw(x+e,z)-W.raw(x-e,z))/2,b=(W.raw(x,z+e)-W.raw(x,z-e))/2;return [a,b,Math.hypot(a,b)];};let ok=0;for(let t=0;t<120;t++){const [a,b,m]=gr(x,z);if(m<.6&&Math.hypot(x-x0,z-z0)>d.w*.7+.8){ok=1;break;}x-=a/(m||1)*.4;z-=b/(m||1)*.4;}if(!ok||W.raw(x,z)<W.waterLevel(x,z)-.3)continue;
 g.renew();await g.at(x,z);await g.run(.4);P.stm=100;const ys=P.pos.y,a=Math.atan2(x0-x,z0-z);let mx=ys,rest=0,T=0;for(;T<45;T+=1/30){g.cam.yaw=a;IN.mx=0;IN.my=1;P.hp=100;P.dead=0;g.step(1/30);mx=Math.max(mx,P.pos.y);if(!P.cl&&P.grounded!==false&&P.pos.y>ys+2&&P.pos.y<y+3)rest+=1/30;if((T*30|0)%60===0)await g.wait();}
 o.push({n,k:d.k,how:d.how,h:+(y-ys).toFixed(1),up:+(mx-ys).toFixed(1),rest:+rest.toFixed(1)});}
fs.writeFileSync(process.argv[3],JSON.stringify(o));log(o.length);process.exit(0)
