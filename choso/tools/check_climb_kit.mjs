// 部品に登れるか・渡れるかの試験。画面は使わない（1分かからない）。部品を足した時・当たりを変えた時は、必ず通す
//   node tools/check_climb_kit.mjs            世界に置いた部品と、名簿の無い新しい部品を全部。不合格があれば終了コード1
//   node tools/check_climb_kit.mjs 名前…      その部品だけを、方向ごとに詳しく
//   --kit=約束表.json                         design/kit.json の代わりに使う
// climb.js・world.js・stream.js の決まりを、そのまま読み込んで動かす（写しの式は持たない）。8方向×横ずれ5〜15通りから歩いて登る。
// 不合格：(1) 登り切った所に立つ面が無くて落ちる向きが3つ以上 (2) いちばん高い立つ面へ（その8割の高さへも）、どこからも着けない。竿や帆柱の先は数えない (3) 橋・掛け道を渡り切れない
// 見ない事：形と当たりのずれ、ゲームの画、敵、風。平らな地面に置いた時だけを見る
import fs from 'fs'; import os from 'os'; import path from 'path'; import {fileURLToPath} from 'url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')+'/', ARGV=process.argv.slice(2), KIT=(ARGV.find(a=>a.startsWith('--kit='))??'').slice(6)||ROOT+'design/kit.json', NAMES=ARGV.filter(a=>!a.startsWith('--'));
const J=ROOT+'game/js/',s=fs.readFileSync(J+'stream.js','utf8'),w=fs.readFileSync(J+'world.js','utf8');let cl=fs.readFileSync(J+'climb.js','utf8').replace(/^import .*$/m,'class V3_{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}set(x,y,z){this.x=x;this.y=y;this.z=z;return this}clone(){return new V3_(this.x,this.y,this.z)}copy(o){return this.set(o.x,o.y,o.z)}}const THREE={Vector3:V3_};export{V3_};');
const D=fs.mkdtempSync(path.join(os.tmpdir(),'climbkit-'));process.on('exit',()=>fs.rmSync(D,{recursive:true,force:true}));fs.writeFileSync(D+'/climb.mjs',cl);
const gr=s.slice(s.indexOf('export class Grid'),s.indexOf('// 人の周りの正方形')),so=s.slice(s.indexOf('  solid(name, r, own, keys)'));const sb=so.slice(0,so.indexOf('\n  }')+4);
const gm=w.slice(w.indexOf('  ground(x, z, y = 1e9)'),w.indexOf('  normal(x, z, o)')),mv0=w.slice(w.indexOf('  move(p, dx, dz, r)')),mv=mv0.slice(0,mv0.indexOf('\n  }')+4);
const nat=(s+w).match(/const NAT *= *\/[^\n]*?\/;/)?.[0];if(!nat)throw Error('NAT（野の岩と木の名）が stream.js・world.js に無い');
fs.writeFileSync(D+'/w.mjs',`${nat}\nconst CELL=8,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));${gr}\nexport class W{constructor(){this.grid=new Grid();this.plat=[];this.dyn=[];this.kit={}}raw(x,z){return this.floor?.(x,z)??0}hid(){return 0}\n${sb}\n${gm}\n${mv}\n}`);
const{Climb,V3_}=await import(D+'/climb.mjs'),{W}=await import(D+'/w.mjs');
const KJ=JSON.parse(fs.readFileSync(KIT)),M=KJ.modules,use={};
// 村の家は、壁と屋根を組んだ形で見る（家_父の家 など）
for(const[h,v]of Object.entries(KJ.mura_kumi??{})){const e={col:[],plat:[]};for(const p of v.put??[]){const d=M[p.m];if(!d)continue;const a=p.a??0,c=Math.cos(a),q=Math.sin(a),y=p.y??0,mv=o=>({...o,x:p.x+o.x*c+o.z*q,z:p.z-o.x*q+o.z*c,a:(o.a??0)+a});for(const o of d.col??[])e.col.push({...mv(o),h:o.h+y,b:(o.b??-3)+y});for(const o of d.plat??[])e.plat.push({...mv(o),y0:o.y0+y,y1:(o.y1??o.y0)+y})}M['家_'+h]=e}
for(const f of fs.readdirSync(ROOT+'design/regions').filter(f=>f.endsWith('.json')))for(const q of JSON.parse(fs.readFileSync(ROOT+'design/regions/'+f)).sites??[])for(const b of q.build??[])use[b.m]=(use[b.m]??0)+1;
for(const[n,v]of Object.entries(KJ.env_col??{}))M[n]??=v;   // env.bin の部品（壁・折れ柱・石の家）
// 家の壁・小屋組みは屋根と組に、土留めは上の地面と組になって初めて登れる。聖堂の扉は開く物。どれも単体では見ない。村の家は 家_名 で、組んだ形を見る。梯子と綱は、上が崖の縁なので落ちて当たり前
const SKIP=/^(mura_|kiwa_|v_(?!ishi|hei|tower|broken|kuzure|hashira))|^cliff_(ladder|rope)|^gake_tsuri|^iwa_tobira/;
const L=NAMES.length?NAMES:Object.keys(M).filter(n=>!SKIP.test(n)&&((M[n].col??[]).some(c=>c.h>=1.6&&!c.thin)||/bridge|gake_michi/.test(n))).filter((n,i)=>{const h=ARGV.find(a=>a.startsWith('--han='));if(!h)return true;const[a,b]=h.slice(6).split('/').map(Number);return i%b===a-1});let ng=0;const bad=[];
for(const n of L){const d=M[n];if(!d){console.log(n,'約束表に無い');ng++;continue}const br=/^sus_bridge/.test(n);
 let ext=0;for(const c of[...(d.col??[]),...(d.plat??[])])ext=Math.max(ext,Math.hypot(c.x??0,c.z??0)+(c.r??Math.hypot(c.w,c.l)));
 const mk=y0=>{const q=new W();q.kit[n]={col:d.col??[],plat:d.plat??[]};q.solid(n,{x:0,y:y0,z:0,s:1,fl:0,m:[1,0,0,0,0,1,0,0,0,0,1,0]},'q',[]);return q};
 if(br||/^gake_michi/.test(n)){const q=mk(6),P=new V3_(),pl=d.plat??[],ax=br?'z':'x',E=Math.max(0,...pl.map(p=>Math.abs(p[ax])+(br?p.l:p.w)));P.set(br?0:-E+.3,6.05,br?-E+.3:.72);let t=0,lo=9,r='';for(;t<90&&P[ax]<E-.3;t+=1/30){q.move(P,br?0:2.2/30,br?2.2/30:0,.36);const G=q.ground(P.x,P.z,P.y);if(G<P.y-1){r='×落ちた '+P[ax].toFixed(1);break}P.y=G;lo=Math.min(lo,G-6)}
  const ok=(!r&&P[ax]>=E-.3)||/_ware$/.test(n);if(!ok){ng++;bad.push(n)}if(NAMES.length||!ok)console.log(ok?'合':'否',n,r||(P[ax]>=E-.3?'渡れた':'止まった '+P[ax].toFixed(1)),'いちばん低い所',lo.toFixed(2)+'m');continue}
 const W1=mk(0),R=[],OFF=[0,.8,-.8,1.6,-1.6];if(ext>4)for(const q of[.2,.27,.36,.45,.6])OFF.push(ext*q,-ext*q);let hi=0,edge=0,tired=0;
 for(let k=0;k<8;k++){const a=k*Math.PI/4;let best=null;for(const off of OFF){const f=a+Math.PI,r0=ext+2,P={pos:new V3_(Math.sin(a)*r0+Math.cos(a)*off,0,Math.cos(a)*r0-Math.sin(a)*off),stm:100,r:.36,face:f,yv:0,sp:2.4},C=new Climb(W1);let t=0,top=0,fall=0,tr=0;
  for(;t<150;t+=1/30){if(P.cl){const e=C.step(P,{mx:0,my:1},1/30,{});if(!P.cl&&e==='fall'){fall=P.pos.y;tr=P.stm<=0?1:0;break}if(!P.cl)top=Math.max(top,P.pos.y)}else{W1.move(P.pos,Math.sin(f)*2.4/30,Math.cos(f)*2.4/30,P.r);const G=W1.ground(P.pos.x,P.pos.z,P.pos.y);if(G<P.pos.y-1.2)break;P.pos.y=G;top=Math.max(top,G);if(P.stm<100&&top>1&&G>top-.5&&P.wait!==0){P.stm=100;t+=4.5}C.try(P,{m:1,a:f},1/30,0)}}
  const q={fall,top,tr};if(!best||q.top>best.top||(q.top===best.top&&!q.fall&&best.fall))best=q}hi=Math.max(hi,best.top);if(best.fall)best.tr?tired++:best.fall>best.top+1.2&&edge++;R.push(best.top.toFixed(1)+(best.fall?(best.tr?'息':'落')+best.fall.toFixed(1):''))}
 const fl=Math.max(0,...(d.plat??[]).filter(p=>Math.max(p.w,p.l)>=.35).map(p=>Math.max(p.y0,p.y1??p.y0))),ok=edge<3&&(fl<1.2||hi>fl-1.0||hi>fl*.8);if(!ok){ng++;bad.push(n)}
 if(NAMES.length||!ok)console.log(ok?'合':'否',n.padEnd(16),`世界に${use[n]??0}　着いた高さ${hi.toFixed(1)}／いちばん高い面${fl.toFixed(1)}　落${edge} 息${tired}　+z から回って8方： ${R.join(' ')}`)}
console.log(`登る試験：${L.length}種、不合格 ${ng}`+(bad.length?'　'+bad.join(' '):''));process.exitCode=ng?1:0;
