// 便13A：迷宮と城の36の品へ渡り、本編の「拾う」で取り、札の文を読む。続けて、張り糸を鳴らして聴き女が向くか・詰まらないか
import fs from 'node:fs';import { boot } from './honpen_sekai.mjs';console.error=console.warn=()=>{};const g=await boot(),{W,P,S,ctx}=g;S.inv=1;let ok=0,n=0,sum=[];
const pk=JSON.parse(fs.readFileSync(process.env.HONPEN+'/assets/arsenal/pick.json')).place;
if(!process.env.ITO)for(const s of g.idx.sites)for(const i of s.items??[])if(i.na){n++;W.tideTo=W.tide=i.tide==='high'?g.HIGH:g.LOW;S.tide=W.tideTo>1?1:0;W.rift=W.mk=S.tide;const x=s.x+i.x,z=s.z+i.z;g.renew();await g.at(x+.5,z+.5,i.y!==undefined?s.y+i.y+1:undefined);await g.run(.5);for(const f of g.foes){f.dead=1;}
 let q=null;for(let a=0;a<17&&!q;a++){const r=a?1.2:.4,px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r;P.pos.set(px,W.ground(px,pz,(i.y!==undefined?s.y+i.y:W.raw(px,pz))+1.2),pz);P.inAir=0;P.c=null;P.dead=0;g.mode='play';await g.run(.1);const u=g.near1();if(u?.s==='拾う')q=u;}
 if(!q){console.log('×取れない',s.id,i.id,i.na,'品',x.toFixed(1),z.toFixed(1),'地',W.raw(x,z).toFixed(1),'y',i.y,P.pos.y.toFixed(1),JSON.stringify(g.near1()?.s));continue;}
 const b0=S.got.length;q.f();await g.run(.1);const nx=g.near1()?.s;const c=globalThis.document?.getElementById?.('got'),v=pk[i.id]??i.gear,G=globalThis.CARD9;const own=nx===(v[0]==='w'?'持つ':'着ける')||nx==='着け替える';const nn=g.near1()?.f;if(own&&nn)nn();if(S.got.length>b0&&own)ok++;else console.log('×入らない',s.id,i.id,v,S.got.at(-1),nx);sum.push(s.id);}
if(!process.env.ITO)console.log('拾えた',ok,'/',n);
// 張り糸
const D=g.idx.sites.find(s=>s.id==='ashi_miya');W.tideTo=W.tide=g.LOW;S.tide=0;W.rift=W.mk=0;g.renew();const f0=D.foes.find(f=>f.k==='boss_ashi_orusu')??{x:D.arena?.x??0,z:D.arena?.z??0};
const it=D.mech.filter(m=>m.id?.startsWith('ashi_miya_ito'));console.log('糸',it.length,it.map(m=>[m.x,m.z,m.y]));
await g.at(D.x+it[0].x+1.2,D.z+it[0].z+1.2,it[0].y!==undefined?D.y+it[0].y+1:undefined);await g.run(1);let f=g.foes.find(f=>f.kind==='boss_ashi_orusu');console.log('聴き女',f&&[f.pos.x.toFixed(1),f.pos.y.toFixed(1),f.pos.z.toFixed(1)],'眠り',f?.sleep,'主人公',P.pos.toArray().map(v=>+v.toFixed(1)),'場',JSON.stringify(D.arena)?.slice(0,200));
const press=async k=>{const m=it[k],x=D.x+m.x,z=D.z+m.z;for(let a=0;a<12;a++){const px=x+Math.sin(a*.52+f.pos.x)*1.3,pz=z+Math.cos(a*.52+f.pos.x)*1.3;P.pos.set(px,W.ground(px,pz,P.pos.y+1.5),pz);P.inAir=0;P.c=null;P.dead=0;P.hp=1e4;g.step(1/60);const u=g.near1();if(u&&/鳴|弾|触/.test(u.s)){u.f();return u.s;}}return null;};
if(f){const s0=f.snd;console.log('眠っている間に鳴らす',await press(0),'耳が変わったか',f.snd!==s0,'まだ眠り',f.sleep);
 // 起こす
 P.pos.set(f.pos.x+4,W.ground(f.pos.x+4,f.pos.z,f.pos.y+1),f.pos.z);P.hp=1e4;await g.run(4);console.log('起きた',!f.sleep,f.cn);
 let mx=0,tk=0,ut=0;for(let n=0;n<10;n++){const u=await press(n%2);const s=f.snd,k=s?.p&&Math.hypot(s.p.x-(D.x+it[n%2].x),s.p.z-(D.z+it[n%2].z))<.6;let st=0,mxs=0,dir=0,sl=0,d0=Math.hypot(f.pos.x-s.p.x,f.pos.z-s.p.z),dm=d0,px=f.pos.x,pz=f.pos.z;P.pos.set(D.x+it[n%2].x+Math.sin(n)*2,P.pos.y,D.z+it[n%2].z+Math.cos(n)*2);
  for(let t=0;t<5;t+=1/60){P.hp=1e4;P.dead=0;g.IN.mx=g.IN.my=0;g.step(1/60);const v=Math.hypot(f.pos.x-px,f.pos.z-pz)*60;px=f.pos.x;pz=f.pos.z;const w=f.cn||'';const walk=!f.c||/walk|run/.test(w);st=walk&&v<.15&&(f.sp??0)>.4?st+1/60:0;mxs=Math.max(mxs,st);dm=Math.min(dm,Math.hypot(px-s.p.x,pz-s.p.z));dir=Math.max(dir,Math.cos(f.face-Math.atan2(s.p.x-px,s.p.z-pz)));if(w.startsWith('or_'))sl=w;}
  mx=Math.max(mx,mxs);console.log(' ',n+1,u,'音の所',!!k,'遠さ',d0.toFixed(1),'→',dm.toFixed(1),'向き',dir.toFixed(2),'技',sl,'足踏み',mxs.toFixed(2),'y',f.pos.y.toFixed(1),'命',Math.round(f.hp));}
 console.log('足踏みのいちばん長い',mx.toFixed(2),'last3',f.last3?.length);}
process.exit(0)
