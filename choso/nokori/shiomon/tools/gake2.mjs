// 直した敵を、その潮で・その場所で、20秒（巡る者は90秒）見る。続けて近くへ寄って12秒
import { boot } from '/home/user/project_CLEF/choso/tools/honpen_sekai.mjs';console.error=console.warn=()=>{};const g=await boot(),{W,P,S}=g;S.inv=1;
const T=[['shima_cathedral','spear'],['shima_nanzan','spear'],['ume_kuro_4','spear'],['ashi_kiri_kudari','reedknight'],['shimo_hashira2','axe'],['shima_kitahama','hound'],['hashi_shimo_6','axe'],['ume_ashi_r399','giant'],['kuro_m_kohaku','slagblob']];
for(const [sid,k] of T){const s=g.idx.sites.find(s=>s.id===sid),i=s.foes.findIndex((f,j)=>f.k===k&&(sid!=='shima_cathedral'||f.role.includes('裏口'))),d=s.foes[i],X=s.x+d.x,Z=s.z+d.z,hi=d.tide==='high';
 W.tideTo=W.tide=hi?2.75:g.LOW;S.tide=hi?1:0;W.rift=W.mk=0;if(s.after)S.dead?.add?.(s.after);g.renew();let f,D;for(D of [24,12]){await g.at(X,Z+D);await g.run(1.5);W.fit(X,Z);f=g.foes.find(f=>f.key===sid+'#'+i);if(f)break;}
 if(!f){console.log('？居ない',sid,i,'地',W.raw(X,Z).toFixed(1),'近くの敵',g.foes.filter(f=>f.key).length,'after',s.after,'場の敵',g.foes.filter(f=>f.key?.startsWith(sid)).map(f=>f.key).join());continue;}
 const y0=f.pos.y;let mn=y0,mx=y0,far=0;const px=P.pos.clone(),x0=f.pos.x,z0=f.pos.z;for(let t=0;t<(d.job?90:20)&&!f.dead;t+=1/30){P.hp=100;P.dead=0;P.pos.copy(px);g.step(1/30);mn=Math.min(mn,f.pos.y);mx=Math.max(mx,f.pos.y);far=Math.max(far,Math.hypot(f.pos.x-x0,f.pos.z-z0));}
 const d1=f.dead;let m2=f.pos.y;const b=Math.atan2(s.x-f.pos.x,s.z-f.pos.z);P.pos.set(f.pos.x+Math.sin(b)*6,0,f.pos.z+Math.cos(b)*6);P.pos.y=W.ground(P.pos.x,P.pos.z,f.pos.y+3);for(let t=0;t<12&&!f.dead;t+=1/30){P.hp=100;P.dead=0;g.IN.mx=g.IN.my=0;g.step(1/30);m2=Math.min(m2,f.pos.y);}
 console.log(sid,i,k,'始め',y0.toFixed(1),'床',W.raw(x0,z0).toFixed(1),'下',mn.toFixed(1),'上',mx.toFixed(1),'歩いた',far.toFixed(1),d1?'死ぬ':'○','｜気づいて 下',m2.toFixed(1),f.dead?'死ぬ':'○');await g.wait?.();}
process.exit(0)
