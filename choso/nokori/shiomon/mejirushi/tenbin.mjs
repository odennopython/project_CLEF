// 天秤：本編の中で、画なしで。遠い姿・近い姿・屋根の足場から皿へ走って乗れるか・乗ると下がるか・落ちないか
import { boot } from '/home/user/project_CLEF/choso/tools/honpen_sekai.mjs';const log=console.log;const E=[];console.error=(...a)=>E.push(a.join(' ').slice(0,200));console.warn=()=>{};const g=await boot(),{W,P,IN,S}=g;S.inv=1;for(const s of W.sites)s.foes=[];
const s=W.sites.find(s=>s.id==='shio_toll'),gx=s.x-27,gz=s.z-6;W.fit?.(gx,gz);
const go=async(x,y,z,TT,T,n)=>{let k=0;await g.at(x,z);P.pos.y=y;for(let i=0;i<30;i++)g.step(1/30);const L=[];let t=0;for(;t<T;t+=1/30){let [tx,tz]=TT[k];if(k<TT.length-1&&Math.hypot(tx-P.pos.x,tz-P.pos.z)<.6)[tx,tz]=TT[++k];const dx=tx-P.pos.x,dz=tz-P.pos.z;g.cam.yaw=Math.atan2(dx,dz);IN.mx=0;IN.my=Math.hypot(dx,dz)>.4?1:0;P.stm=100;g.step(1/30);if(Math.round(t*30)%15===0)L.push(P.pos.toArray().map(v=>v.toFixed(1)).join(','));if(P.dead)break;}log(n,L.join(' | '),'体',P.hp);};
log('屋根',W.ground(gx,gz,17).toFixed(2),'足場',W.ground(gx-1.32,gz+8.6,17).toFixed(2),W.ground(gx+1.32,gz-8.6,17).toFixed(2));
// 皿の中心（向き 4.905）：南＝塩、北＝棺
const a=4.5197,c=Math.cos(a),sn=Math.sin(a),pt=l=>[gx+l*c,gz-l*sn];
const q=-1;await go(gx-1.3*q,16.4,gz+q*2.2,[[gx-1.32*q,gz+q*8.6],[pt(-14.4)[0]-.2,pt(-14.4)[1]+3.6]],16,'棺の皿へ');
const M=()=>[...P.pos.toArray()].map(v=>v.toFixed(1)).join(',');{const c0=pt(-14.45),w=(x,z)=>[c0[0]+x*c+z*sn,c0[1]-x*sn+z*c],Q=[w(3.0,-.8),w(1.8,-2.5),w(-.3,-3.5)],dx=s.x-18.4,dz=s.z-19.4,L=[];let k=0,st=0,t=0;for(;t<45;t+=1/30){let [tx,tz]=st?[dx,dz+.6]:Q[k];const D=Math.hypot(tx-P.pos.x,tz-P.pos.z);if(!st&&D<.45){if(k<2)k++;else if(P.pos.y>s.y+8.35)st=1;}g.cam.yaw=Math.atan2(tx-P.pos.x,tz-P.pos.z);IN.my=st?1:D>.3?.5:0;P.stm=100;g.step(1/30);if(Math.round(t*30)%30===0)L.push(k+''+st+':'+M());if(st&&Math.hypot(dx-P.pos.x,dz+.6-P.pos.z)<.8)break;}log('皿から荷降ろし場へ',t.toFixed(1)+'秒',L.join(' | '),'→',M(),'床',W.ground(dx,dz+.6,13).toFixed(2));}
log(E.slice(0,8));process.exit(0)
