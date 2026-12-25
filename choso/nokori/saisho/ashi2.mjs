// 押してから体が動くまで・足の滑り（画なし・本編・本物の世界）。HONPEN=<game> node ashi.mjs [所,…]
const T=process.env.TOOLS??'/home/user/project_CLEF/choso/tools';const {boot}=await import(T+'/honpen_sekai.mjs');console.warn=console.error=()=>{};import fs from 'node:fs';
const g=await boot(),{P,W,IN}=g,V3=g.THREE.Vector3,DT=1/60,b=()=>P.body;g.S.inv=1;
const PL={船の腹:[-1166,2196,0],浜の砂:[-1150,2100,0],村:[-1149,1983,0],大石段の上り:[-1098.4,1901,Math.PI,84.6],大石段の下り:[-1098.4,1901,0,84.6],大聖堂の床:[-1150,1866,Math.PI]},WH=(process.argv[2]??Object.keys(PL).join()).split(',');const only=process.argv[3];
const BN=['hips','chest','head','handL','handR','toeL','toeR','foreL','foreR'];const get=()=>{b().root.updateMatrixWorld(true);return BN.map(n=>b().wp(n,new V3()))};
const st=async(n,f)=>{for(let i=0;i<n;i++){P.hp=P.stm=100;P.dead=0;g.lock=f?.lk??null;for(const q of g.foes){q.aggro=0;if(q.pos.distanceTo(P.pos)<9&&!f?.lk)q.pos.set(q.pos.x+300,q.pos.y,q.pos.z)}g.step(DT);if(i%40===0)await g.wait();if(f?.each)f.each(i)}};
const hold=(x,y,r=0)=>{IN.mx=x;IN.my=y;IN.run=r};
// 場面：pre（助走）→ run（押す）。走る向きは画の奥
const SC={
 '立ち→小走り':[0,0,0,30,()=>hold(0,1),60],'立ち→走り':[0,0,0,30,()=>hold(0,1,1),60],'立ち→後ろへ振り向き':[0,0,0,30,()=>hold(0,-1),60],'立ち→真横へ':[0,0,0,30,()=>hold(1,0),60],
 '小走り→止まる':[0,1,0,75,()=>hold(0,0),50],'走り→止まる':[0,1,1,75,()=>hold(0,0),60],'小走り→真後ろ':[0,1,0,75,()=>hold(0,-1),60],'走り→真後ろ':[0,1,1,75,()=>hold(0,-1,1),70],'小走り→真横':[0,1,0,75,()=>hold(1,0),50],'走り→真横':[0,1,1,75,()=>hold(1,0,1),50],
 '小走りのまま':[0,1,0,75,()=>{},70],'走りのまま':[0,1,1,75,()=>{},70],'歩きのまま':[0,.42,0,75,()=>{},90],
 '立ち→斬る':[0,0,0,30,()=>g.want('atk'),50],'小走り→斬る':[0,1,0,75,()=>g.want('atk'),50],'走り→斬る':[0,1,1,75,()=>g.want('atk'),60],'立ち→三連':[0,0,0,30,()=>g.want('atk'),110,i=>{if(i===24||i===54)g.want('atk')}],'立ち→溜め':[0,0,0,30,()=>{g.want('atk');IN.atk=1;IN.atkT=P.q.T0},90],
 '立ち→斬って歩き出す':[0,0,0,30,()=>{hold(0,1);g.want('atk')},80],'立ち→斬って転がる':[0,0,0,30,()=>{hold(0,1);g.want('atk')},70,i=>{if(i===16)g.want('roll')}],'立ち→転がって走る':[0,0,0,30,()=>{hold(0,1,1);g.want('roll')},80],'立ち→転がって斬る':[0,0,0,30,()=>{hold(0,1);g.want('roll')},80,i=>{if(i===20)g.want('atk');if(i===30)hold(0,0)}],'立ち→後ろを斬る':[0,0,0,30,()=>{hold(0,-1);g.want('atk')},50],'斬り→後ろを斬る':[0,0,0,30,()=>g.want('atk'),90,i=>{if(i===12){hold(0,-1);g.want('atk')}}],
 '立ち→転がる':[0,0,0,30,()=>{hold(0,1);g.want('roll')},55],'走り→転がる':[0,1,1,75,()=>g.want('roll'),60],'立ち→瓶':[0,0,0,30,()=>g.want('drink'),70],
};
const rows=[],out=[];
for(const w of WH){const [x,z,a,hy]=PL[w];for(const [n,[mx,my,rn,pre,go,len,each]] of Object.entries(SC)){if(only&&!n.includes(only))continue;
 let R=null;for(let tr=0;tr<(hy?1:4)&&!R;tr++){const y0=W.ground(x,z,W.raw(x,z)+30)>W.raw(x,z)+6&&w!=='船の腹'?W.ground(x,z,W.raw(x,z)+1.5):W.ground(x,z,W.raw(x,z)+1.5);await g.at(x,z,w==='大聖堂の床'?W.ground(x,z,105):hy?W.ground(x,z,hy+.8):y0);const yaw=a+tr*Math.PI/2;P.face=yaw;g.cam.yaw=yaw;g.cam.man=1e9;g.cam.f=null;P.sp=0;P.q=null;P.flask=5;IN.atk=0;hold(0,0);await st(20);
 // 助走の分、後ろへ下がって始める
 const back=my?(rn?5.6:my<1?2.3:4.2)*1.0:0;if(back){const X=P.pos.x-Math.sin(yaw)*back,Z=P.pos.z-Math.cos(yaw)*back,Y=W.ground(X,Z,P.pos.y+(hy?(a?0:back*.6)+.8:2.5));if(Math.abs(Y-P.pos.y)>(hy?6:3)||!hy&&W.ray(new V3(X,Y+1,Z),new V3(P.pos.x,P.pos.y+1,P.pos.z),.3)<.97)continue;await g.at(X,Z,Y);P.face=g.cam.yaw=yaw;}
 hold(mx,my,rn);await st(pre);g.cam.yaw=yaw;if(my&&(P.sp??0)<(rn?5:my<1?1.2:3.4)||P.cl||P.inAir)continue;
 const f0=P.face,p0=get(),v0=p0.map(()=>new V3());{await st(1);const p1=get();p1.forEach((q,i)=>v0[i].copy(q).sub(p0[i]))}const s0=get(),pos0=P.pos.clone(),vr=v0.length?Math.hypot(v0[0].x,v0[0].z)/DT:0;
 let yw=0,yp=null;let mv=0,busy=0,fw=0,uki=0,tn=0,t1=0,t2=0,tf=0,tt=0,t9=0,hit=0;const TY=b().J.toeL.y,feet={L:null,R:null},S=[],tip0=b().tip.clone().sub(P.pos);let pp=P.pos.clone(),vv=[],air=0;go();
 const L=len;for(let i=1;i<=L;i++){if(each)each(i);await st(1,{});g.cam.yaw=yaw;if(P.cl||P.inAir)air++;const q=get();{const e=b().b.hips.getWorldQuaternion(new g.THREE.Quaternion()),v=new V3(0,0,1).applyQuaternion(e),c=Math.atan2(v.x,v.z);if(yp!==null)yw=Math.max(yw,Math.abs(Math.atan2(Math.sin(c-yp),Math.cos(c-yp)))*57.3);yp=c}
  // 押さなかった時に居た筈の所からのずれ（走りは、走り続けた時の腰の進みを引く）
  const d=q.map((p,k)=>{const e=s0[k].clone();if(my&&k<3)e.addScaledVector(v0[k],i);return p.distanceTo(e)});const m=my?Math.max(d[0],d[1],d[2]):Math.max(...d);if(!t1&&m>.02)t1=i;if(!t2&&m>.06)t2=i;if(!tt&&b().tip.clone().sub(P.pos).distanceTo(tip0)>.12)tt=i;const df=Math.abs(Math.atan2(Math.sin(P.face-f0),Math.cos(P.face-f0)));if(!tf&&df>.09)tf=i;const v=Math.hypot(P.pos.x-pp.x,P.pos.z-pp.z)/DT;if(P.c)busy=i;if(busy&&!P.c&&!mv&&v>2)mv=i;{const to=Math.abs(Math.atan2(Math.sin(P.face-f0-Math.PI),Math.cos(P.face-f0-Math.PI)));if(!tn&&to<.3)tn=i}pp.copy(P.pos);vv.push(v);if(!hit&&P.c?.hit&&P.t>=P.c.hit[0])hit=i;
  for(const s of 'LR'){const p=q[s==='L'?5:6],gy=W.ground(p.x,p.z,p.y+.5),h=p.y-gy-TY*1;if(h<.012&&h>-.2){uki=Math.max(uki,-h*1000);const o=feet[s]??={p:p.clone(),t:i,mx:0,w:0};const e=Math.hypot(p.x-o.p.x,p.z-o.p.z)*1000;if(e>o.mx)o.mx=e;o.n=i-o.t+1}else if(feet[s]){S.push({s,...feet[s]});feet[s]=null}}}
 for(const s of 'LR')if(feet[s])S.push({s,...feet[s]});if(air>4)continue;const top=Math.max(...vv.slice(-8));t9=vv.findIndex(v=>my&&!/真/.test(n)?false:v>=top*.9)+1;const stop=/止/.test(n)?vv.findIndex(v=>v<.08)+1:0;const K=S.filter(q=>q.n>=4).map(q=>Math.round(q.mx)).sort((a,b)=>b-a);
 R={段の上:!!W._p,所:w,場面:n,動き始め2cm:t1,見て分かる6cm:t2,刃が動く:tt,向き5度:tf,九割の速さ:/立ち→(小|走|後|真)/.test(n)?t9:'',真後ろを向く:/後ろ/.test(n)?tn:'',技が終わる:busy||'',技の後に歩ける:mv||'',腰の回り最大度毎コマ:Math.round(yw),埋まりmm:Math.round(uki),止まる:stop||'',当たり:hit||'',滑り最大mm:K[0]??0,滑り中央mm:K[K.length>>1]??0,着地:K.length,坂:+(P.pos.y-pos0.y).toFixed(1)};}
 rows.push(R??{所:w,場面:n,動き始め2cm:'測れない'});}}
console.table(rows);fs.writeFileSync(process.env.OUT??'ashi.json',JSON.stringify(rows));process.exit(0);
