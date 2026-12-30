// node rec3.js 口 場面 枚/秒 出力
const {chromium}=require('playwright'),fs=require('fs');const[,,port,name,fps='30',out='r3',from='0',to='99']=process.argv;const S=require('./shots.js')[name];(async()=>{
const b=await chromium.connectOverCDP('http://127.0.0.1:'+port),p=b.contexts()[0].pages()[0];const T0=Date.now();
const spec={...S,keys:null};console.log(name,await p.evaluate(async S=>{const g=__g,W=g.W,P=g.P;window.KARA=1;window.__skip=0;__vt.start();window.__cam=null;g.IN.my=0;g.lock=null;P.dead=0;g.R.fx&&(g.R.fx.dead=0,g.R.fx.hurt=0);P.c=null;P.cn='';P.hp=300;window.__S=S;if(P.gl)g.want('roll');
const tick=async(n,ms=16)=>{for(let i=0;i<n;i++){if(window.__B){__B.cd=9;__B.c=null;__B.pos.set(__bx,__by,__bz)}P.hp=300;P.stm=100;__vt.tick(1000/30);await nap(ms)}};window.__tk=tick;
let a=S.a,x,z;if(S.at)[x,z,a]=S.at;
if(S.zan){const z0=S.zan;const ang=z0[2]+Math.PI;x=z0[0]+Math.sin(ang)*(S.zd??17);z=z0[1]+Math.cos(ang)*(S.zd??17);a=ang+Math.PI}
window.__B=null;window.__dd=0;window.__hj=null;window.__uk=0;window.__cut=0;window.__K=null;window.__dt=1;
if(S.nushi){const q=W.sites.find(s=>s.foes?.some(f=>f.k===S.nushi)),bx=q.x+q.foes[0].x,bz=q.z+q.foes[0].z;x=bx+S.d;z=bz;a=-Math.PI/2;g.mode='wait';P.pos.set(x+8,930,z);await W.ready(x,z);const y=W.ground(x,z,2000);P.pos.set(x+8,(q.arena.y??y)+.1,z);g.mode='play';let B;for(let i=0;i<500&&!B;i++){__vt.tick(33);await nap(20);B=g.foes.find(f=>f.bid===S.nushi||f.boss&&Math.hypot(f.pos.x-bx,f.pos.z-bz)<12)}if(!B)return '主が居ない';for(let i=0;i<900;i++){P.hp=300;__vt.tick(33);if(i%15===0)await nap(1);if(i>200&&g.mode==='play'&&!B.c)break}
B.hp=B.max;B.c=null;B.cn='';B.pos.set(bx,q.arena.y??y,bz);B.face=Math.PI/2;P.pos.set(x,q.arena.y??y,z);window.__B=B;window.__by=q.arena.y??y;window.__bx=bx;window.__bz=bz}
else if(S.tk){x=S.tk[0];z=-3120+S.tk[1];g.mode='wait';P.pos.set(x,930,z);await W.ready(x,z);const y=W.ground(x,z,2000);P.pos.set(x,y+.2,z);g.mode='play'}
else{g.mode='wait';P.pos.set(x,W.raw(x,z)+.3,z);await W.ready(x,z);P.pos.y=W.raw(x,z)+.3;g.mode='play'}
P.face=g.cam.yaw=a;P.fy=undefined;window.__a=a;window.__o=null;
const cr=(p0,p1,p2,p3,u)=>.5*(2*p1+(p2-p0)*u+(2*p0-5*p1+4*p2-p3)*u*u+(3*p1-p0-3*p2+p3)*u*u*u);
window.__key=(K,t)=>{let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const A=K[Math.max(0,i-1)],B=K[i],C=K[i+1],D=K[Math.min(K.length-1,i+2)],u=Math.min(1,Math.max(0,(t-B[0])/(C[0]-B[0])));return B.slice(1).map((_,k)=>cr(A[k+1],B[k+1],C[k+1],D[k+1],u))};
window.__put=(C,t,K,o,a)=>{const[r,u,f,R,U,F,fov,ro]=__key(K,t),s=Math.sin(a),c=Math.cos(a),n=(q,w)=>(Math.sin(t*w+q)+.6*Math.sin(t*w*1.73+q*2.1))*.012*(1+Math.min(2,Math.abs(f)*.05));const w=(R,U,F)=>[o.x-c*R+s*F,o.y+U,o.z+s*R+c*F];const p=w(r+n(1,2.1),u+n(3,2.6),f),q=w(R+n(5,1.7),U+n(7,2.3),F);if(o.z>-2500)p[1]=Math.max(p[1],hi(p[0],p[2])+.22);const sk=window.__shk??0;p[0]+=Math.sin(t*71)*sk*.12;p[1]+=Math.sin(t*83+1)*sk*.12;__look(C,p,q,fov,ro)};
window.__cam=C=>{const t=Math.max(0,window.__t??0);const o=window.__o??P.pos;__put(C,t,window.__K??S.K,o,window.__a)};
// 空で一度通す：道の上の目へ順に置き、読み込みが尽きるまで待つ
window.__t=0;await tick(20,40);window.__o=P.pos.clone();const N=8;for(let k=0;k<=N;k++){window.__t=S.sec*k/N;await tick(6,60)}window.__t=0;for(let i=0;i<120;i++){await tick(1,60);const q=(W.cells?.pend??0)+(W.ones?.pend??0)+(W.mids?.pend??0);if(i>15&&!q)break}
if(S.ryuu){window.__t=0;await tick(S.warm2*8,8)}
P.pos.set(window.__o.x,window.__o.y,window.__o.z);P.face=g.cam.yaw=a;window.__o=null;if(S.ryuu&&0){}else if(S.nushi){const B=__B;B.pos.set(P.pos.x-S.d,__by,P.pos.z);B.face=Math.PI/2;B.c=null;B.cn='';B.cd=9}else if(S.ryuu){const q=g.KT.oo.L.find(q=>q.id===S.ryuu),f=q?.f;if(f){const sp=g.R.sun.position,st=g.R.sun.target.position,sa=Math.atan2(sp.x-st.x,sp.z-st.z),A=sa+Math.PI+.25;f.face=A;P.pos.x=f.pos.x+Math.sin(A)*24;P.pos.z=f.pos.z+Math.cos(A)*24;a=A+Math.PI;window.__a=a;P.face=g.cam.yaw=a;window.__rl=[q.st,f.pos.y]}}if(S.tk){}else P.pos.y=W.raw(P.pos.x,P.pos.z)+.2;await tick(4,30);SE.length=0;
return JSON.stringify([P.pos.x|0,P.pos.y|0,P.pos.z|0,g.mode,W.cells?.pend,g.foes.length])},spec));
const dir=`${__dirname}/${out}/${name}`;fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});await p.evaluate(e=>{window.__e=new Function('g','P','t','i',e)},S.each??'');
const down=new Set,sk=Math.round(30/+fps),pre=S.pre??10,M=Math.round(S.sec*30);let n=0;const CM={KeyW:1};
for(let i=-pre;i<M;i++){const W=new Set(S.keys(i/30));for(const k of down)if(!W.has(k)){await p.keyboard.up(k);down.delete(k)}for(const k of W)if(!down.has(k)){await p.keyboard.down(k);down.add(k)}
const show=i>=0&&i%sk===0&&i/30>=+from&&i/30<+to;const u=await p.evaluate(({i,show,fo,raw})=>{const g=__g,P=g.P,t=i/30;window.KARA=show||i>-4&&i<0||(show===false&&0)?0:1;window.__t=t;if(!raw){P.hp=300;P.stm=100;P.safe=9}if(t>=0&&fo<90&&t>=fo&&!window.__o){window.__o=P.pos.clone()}window.__shk=Math.max(0,(window.__shk??0)-.08);__e(g,P,t,i);__vt.tick(1000/30*(window.__dt??1));return show?__cv.toDataURL('image/jpeg',.94):null},{i,show,fo:S.follow??99,raw:!!S.raw});
if(u)fs.writeFileSync(`${dir}/${String(n++).padStart(4,'0')}.jpg`,Buffer.from(u.slice(23),'base64'));if(i%6===0)await p.waitForTimeout(12)}
for(const k of down)await p.keyboard.up(k);
fs.writeFileSync(`${dir}/se.json`,await p.evaluate(()=>{window.KARA=1;window.__o=null;return JSON.stringify(SE)}));
console.log(name,n,'枚',((Date.now()-T0)/1000)|0,'秒',await p.evaluate(()=>JSON.stringify([__g.P.pos.x|0,__g.P.pos.y|0,__g.P.pos.z|0,!!__g.P.gl,!!__g.P.cl,__g.P.dead,window.__log,__g.P.cn])));process.exit(0)})()
