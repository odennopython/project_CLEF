const RT='/home/user/project_CLEF/choso/tools/';const L=require(RT+'review/lib.cjs');const {INIT}=require(RT+'check_stage.cjs'),fs=require('fs');
const [ver,out]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
(async()=>{const S=await L.open(ver,852,393,'/?test=1&dpr=1');await S.p.waitForFunction('window.__g&&__g.ready',{timeout:120000,polling:250});await S.p.evaluate(INIT,{W:852,H:393});console.log('起動');
for(const [n,h,tx,tz] of [['対照：岩から7m南東の地面',2.356,-2070.5,-355.6],['岩：北から',0,-2075.4,-350.7],['岩：西から',4.712,-2075.4,-350.7],['岩：南から',3.1416,-2075.4,-350.7]]){const r=await S.p.evaluate(async({h,tx,tz})=>{const g=window.__g,W=g.W,R=g.R,S=window.S,P=g.P,x=tx+6*Math.sin(h),z=tz+6*Math.cos(h),cv=document.getElementById('c');
const step=(n,y,my)=>{for(let i=0;i<n;i++){S.calm();if(y!=null)g.cam.yaw=y;g.IN.mx=0;g.IN.my=my;g.step(1/30);}};
const arrive=async()=>{await S.put(x,W.raw(x,z),z,0);for(let i=0;i<150;i++){S.calm();g.cam.yaw=Math.atan2(tx-P.pos.x,tz-P.pos.z);g.IN.mx=0;g.IN.my=1;g.step(1/30);if(Math.hypot(P.pos.x-tx,P.pos.z-tz)<.5)break;}step(20,null,0);};
await S.put(x,W.raw(x,z),z,0);await S.settle(()=>{P.pos.x=x;P.pos.z=z;},30);const o=[],res=[];
// 毎回、歩いて入り直してから、一方向へ4秒歩く。位置は書き換えない
for(let j=0;j<8;j++){await arrive();const a=[P.pos.x,P.pos.y,P.pos.z];const y=j*Math.PI/4,tr=[];for(let t=0;t<4;t++){step(30,y,1);tr.push(+Math.hypot(P.pos.x-a[0],P.pos.z-a[2]).toFixed(1));}let roll=null;if(tr[3]<1.5){for(let q=0;q<3;q++){S.calm();g.cam.yaw=y;g.IN.my=1;g.want?.('roll');step(30,y,1);}roll=+Math.hypot(P.pos.x-a[0],P.pos.z-a[2]).toFixed(1);}res.push({向き:j*45,着いた所:[+(a[0]-tx).toFixed(1),+a[1].toFixed(1),+(a[2]-tz).toFixed(1)],一秒ごとの動いたm:tr,避けを3回足した後:roll,状態:[P.c?.n??P.c?.name??'',P.inAir?1:0]});}
g.IN.my=0;return res;},{h,tx,tz}).catch(e=>({e:e.message.slice(0,300)}));console.log(n);if(r.e){console.log(r.e);continue;}for(const q of r)console.log('  ',JSON.stringify(q));}
await S.close();process.exit(0);})();
