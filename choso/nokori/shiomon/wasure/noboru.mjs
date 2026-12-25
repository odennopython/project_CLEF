// 穴の底から、壁へ向かって登る。棚に立てたら息が戻るまで待ち、また登る。 node noboru.mjs
import { boot } from '/home/user/project_CLEF/choso/tools/honpen_sekai.mjs';const log=console.log;console.error=console.warn=()=>{};const g=await boot(),{W,P,IN,S}=g;S.inv=0;for(const s of W.sites)s.foes=[];const CX=-251,CZ=-635;
for(const f of (process.argv[2]??'200,240,250,260,275,290,305,320,335,20,90').split(',').map(Number)){g.renew?.();const a=f*Math.PI/180;await g.at(CX+Math.cos(a)*7,CZ+Math.sin(a)*7);await g.run(.3);P.stm=100;P.hp=100;let t=0,mx=P.pos.y,rest=0,tana=[],k=0,fell=0,wait=0;
 for(;t<120;t+=1/30){const r=Math.hypot(P.pos.x-CX,P.pos.z-CZ);if(P.pos.y>61&&!P.cl&&!P.inAir){k=1;break;}if(P.grounded!==false&&!P.cl&&!P.inAir&&P.pos.y>41.5&&P.stm<96&&!wait){wait=1;tana.push(+P.pos.y.toFixed(1));}if(wait&&P.stm>97)wait=0;
  const b=Math.atan2(P.pos.x-CX,P.pos.z-CZ);g.cam.yaw=b;IN.mx=0;IN.my=wait?0:1;const y0=P.pos.y;g.step(1/30);mx=Math.max(mx,P.pos.y);if(y0-P.pos.y>.25)fell++;}
 IN.my=0;log(f+'度',k?'○ 出た':'× 出られない','秒',t.toFixed(0),'いちばん上',mx.toFixed(1),'息を継いだ高さ',tana.join(' '),'体',P.hp|0);}process.exit(0)
