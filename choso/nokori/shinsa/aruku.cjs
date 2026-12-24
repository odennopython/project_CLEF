const RT='/home/user/project_CLEF/choso/tools/';const L=require(RT+'review/lib.cjs');const C=require(RT+'check_stage.cjs');const INIT=C.INIT,fs=require('fs');
const [ver,out]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
(async()=>{const S=await L.open(ver,852,393,'/?test=1&dpr=1');await S.p.waitForFunction('window.__g&&__g.ready',{timeout:120000,polling:250});await S.p.evaluate(INIT,{W:852,H:393});console.log('起動');
for(let k=0;k<8;k++){const r=await S.p.evaluate(async({k})=>{const g=window.__g,W=g.W,R=g.R,S=window.S,P=g.P,tx=-2075.4,tz=-350.7,h=k*Math.PI/4,x=tx+7*Math.sin(h),z=tz+7*Math.cos(h),a=Math.atan2(tx-x,tz-z);
const cv=document.getElementById('c'),shot=()=>{R.resize(852,393,1);for(let i=0;i<2;i++)R.render(P.pos,.05);R.r.getContext().finish();return cv.toDataURL('image/jpeg',.8);};
await S.put(x,W.raw(x,z),z,a);if(k===0)await S.settle(()=>{P.pos.x=x;P.pos.z=z;},30);P.pos.set(x,W.ground(x,z,W.raw(x,z)+.3),z);for(let i=0;i<10;i++){S.calm();g.IN.mx=g.IN.my=0;g.step(1/30);}
const p=()=>[+(P.pos.x-tx).toFixed(1),+P.pos.y.toFixed(1),+(P.pos.z-tz).toFixed(1)],d=()=>+Math.hypot(P.pos.x-tx,P.pos.z-tz).toFixed(1),st=p(),log=[];let mn=99;const o=[];
for(let t=0;t<8;t++){for(let i=0;i<15;i++){S.calm();g.cam.yaw=Math.atan2(tx-P.pos.x,tz-P.pos.z);g.IN.mx=0;g.IN.my=1;g.step(1/30);mn=Math.min(mn,d());}log.push([d(),+P.pos.y.toFixed(1),S.vis()[0],+g.cam.d.toFixed(1)]);if(mn<.8)break;}
g.IN.my=0;o.push(shot());const end=p();let mawari=null,deru=null;if(log.at(-1)[2]<.3){mawari=[];deru=[];const q=P.pos.clone();for(let j=0;j<8;j++){P.pos.copy(q);const y=j*Math.PI/4;for(let i=0;i<20;i++){S.calm();g.cam.yaw=y;g.step(1/30);}if(j%2===0)mawari.push(S.vis()[0]);for(let i=0;i<60;i++){S.calm();g.cam.yaw=y;g.IN.my=1;g.step(1/30);}g.IN.my=0;deru.push([+Math.hypot(P.pos.x-q.x,P.pos.z-q.z).toFixed(1),S.vis()[0]]);}}
return{o,d:{方向:k*45,始め:st,'目当てからm・高さ・見え・目':log,最も近い:mn,終わり:end,向き4つの見え:mawari,八方へ2秒歩く:deru}};},{k}).catch(e=>({e:e.message.slice(0,300)}));
if(r.e){console.log(k,r.e);continue;}r.o.forEach((u,i)=>L.save(`${out}/歩${k}_${i}.jpg`,u));console.log(JSON.stringify(r.d));}
await S.close();process.exit(0);})();
