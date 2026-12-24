// 五つの深さで、普通の命のまま6秒：命の減り・泳ぎ・見え
const RT='/home/user/project_CLEF/choso/tools/';const L=require(RT+'review/lib.cjs');const {INIT}=require(RT+'check_stage.cjs'),fs=require('fs');
const [ver,out]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
(async()=>{const S=await L.open(ver,852,393,'/?test=1&dpr=1');await S.p.waitForFunction('window.__g&&__g.ready',{timeout:120000,polling:250});await S.p.evaluate(INIT,{W:852,H:393});console.log('起動');
const hp=await S.p.evaluate(()=>window.__g.P.hp);console.log('普通の命',hp);
for(const D of [1.2,1.3,1.4,1.5,1.6])for(const walk of [0,1]){const r=await S.p.evaluate(async({D,walk,hp})=>{const g=window.__g,W=g.W,R=g.R,S=window.S,P=g.P,x=2.2-1150,z=118+1960,a=Math.atan2(-8.2,-40),cv=document.getElementById('c');
W.tide=W.tideTo=-.55;await S.put(x,1.3,z,a);if(D===1.2&&!walk)await S.settle(()=>{P.pos.x=x;P.pos.z=z;},30);const gr=W.ground(x,z,1.6);P.pos.set(x,gr,z);const q=()=>{for(const f of g.foes){f.aggro=0;f.see=0;}g.lock=null;g.IN.last=1e9;g.cam.yaw=a;};
P.hp=hp;P.stm=100;P.dead=0;P.sk=0;for(let i=0;i<30;i++){q();g.IN.mx=g.IN.my=0;g.step(1/30);}
let k=D-.02-(W.waterLevel(x,z)-gr);W.tide=W.tideTo=W.tide+k;const d=[];let vmin=1;for(let t=0;t<6;t++){for(let i=0;i<30;i++){q();g.IN.mx=0;g.IN.my=walk?1:0;g.step(1/30);}R.resize(852,393,1);const v=S.vis();vmin=Math.min(vmin,v[0]);d.push(`${t+1}秒 深${(W.waterLevel(P.pos.x,P.pos.z)-W.ground(P.pos.x,P.pos.z,P.pos.y+1)).toFixed(2)} 泳${P.swim?1:0} 命${Math.round(P.hp)}${P.dead?' 死':''} 見え${v}`);}
for(let i=0;i<2;i++)R.render(P.pos,.05);R.r.getContext().finish();const u=cv.toDataURL('image/jpeg',.8);g.IN.my=0;return{u,d};},{D,walk,hp}).catch(e=>({e:e.message.slice(0,300)}));console.log(`== 深さ${D} ${walk?'歩く':'立つ'}`);if(r.e){console.log(r.e);continue;}r.d.forEach(q=>console.log('  '+q));L.save(`${out}/深${D}_${walk}.jpg`,r.u);}
await S.close();process.exit(0);})();
