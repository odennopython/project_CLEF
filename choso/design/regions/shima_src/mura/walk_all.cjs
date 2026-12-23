// 通しで歩く試験：主人公と同じ当たり（W.move・W.ground、半径 P.r）で道を探し、小走り4.25m/秒で実際に歩かせる。
// node walk_all.cjs <根（game/ のある所）> [区切りの番号,…]　座標は島の中心からの L（x+1150, z-1960）
const L=require('../../../../tools/review/lib.cjs'),fs=require('fs');
const LEG=[
 ['船 → 稜線 → 漂着の鐘',[-25.4,237.5],[-5,235.6],[13,231],[14.6,217.2],[-4.6,206.6],[1.2,197.4],[6.6,198.4]],
 ['稜線 → 干潟 → 堰',[1.2,197.4],[3,176],[2,112],[-13.4,50]],
 ['①表：堰 → 狭い口 → 広場 → 沢の石段 → 折り返し',[-13.4,50],[-9.6,35.6],[-8.1,30],[-7.4,23],[0,20],[11.4,20],[11.9,11],[12,8.8],[12.4,-6.2],[8.6,5.2]],
 ['②裏：堰 → 中の道 → 沢沿い → 上の道',[-13.4,50],[-9.6,35.8],[0,35.4],[12.6,34.8],[13.9,30],[13.4,21.6],[11.9,11],[12,8.8]],
 ['③外：堰 → 塀の外 → 上の道',[-13.4,50],[-13,36.8],[-17.6,24],[-14.8,11],[0,9.5],[12,8.8]],
 ['広場 → 父の庭 → 戸の前',[-7.4,23],[-1,21],[1.5,24.2],[7.6,24.2]],
 ['下の道 → 舟の段',[-10,36],[-4,43.8],[8,43.9],[6,50]],
 ['折り返し → 裂け目 → 滝の橋 → 東の裂け目',[8.6,5.2],[5.2,1],[7.4,-20],[12.4,-12.8],[20,-11.4],[35,-16.4],[43,-21.6]],
 ['崖の足場 → 頂 → 聖堂の扉',[43,-21.6],[49.4,-33],[51,-50],[51,-62],[34.8,-64.6],[26.2,-66.2],[0,-66.6]],
 ['屋根い：下の石段 → 下屋 → 棟 → 中の道',[-9.5,41.2],[-5.6,40.6,10.9],[-3.2,38.6,11.8],[-.7,40.2,14],[-.7,36.2,13.5]],['屋根ろ：屋根の上（家8）→ 父の庭の縁',[4.6,33.0,18.6],[3.6,28.4]],['屋根は：屋根の上（家1）→ 上の道',[-5.0,17.6,21.4],[-4.6,15.3],[-4.6,11.2]],['家8の外階段',[-3,35],[-.6,33.9],[4.2,33.4,16]],['縁の家：若者の戸口・長の前庭・墓',[9,9],[2,6.9],[9,9],[-14,10.6],[-13,3.5],[-20.8,4.2],[-23.6,3.8],[-25.2,.4],[-24.8,-5.4],[-21,-8.2],[-16,-8.4]],['沢向こう → 干し場 → 上の道',[13.4,20.4],[25.4,21],[30,9],[12.2,8.7]]];
(async()=>{const root=process.argv[2],pick=(process.argv[3]??LEG.map((_,i)=>i).join()).split(',').map(Number),t0=Date.now(),S=await L.open(root,320,200,'/?test=1&dpr=1');
await S.p.waitForFunction('window.__g&&__g.ready',{timeout:55000,polling:200});await S.p.evaluate(()=>Object.defineProperty(document,'hidden',{configurable:true,get:()=>true}));let bad=0;
for(const n of pick){const r=await S.p.evaluate(async P=>{const g=__g,W=g.W,V=g.THREE.Vector3,R=g.P.r??.36,nm=P[0],pts=P.slice(1).map(([x,z,y])=>[x-1150,z+1960,y]),C=.5,out={nm,m:0,s:0,fail:null,up:0,trace:[]};W.tideTo=-.55;W.tide=-.55;
 const load=async(x,z)=>{if(W.ready)await Promise.race([W.ready(x,z),new Promise(k=>setTimeout(k,12000))]);};await load(...pts[0]);
 const p=new V(pts[0][0],0,pts[0][1]);p.y=W.ground(p.x,p.z,P[1][2]??W.raw(p.x,p.z)+1);let last=[p.x,p.z];
 const settle=q=>{const gy=W.ground(q.x,q.z,q.y);q.y=q.y-gy>.5?Math.max(gy,q.y-.25):gy;};
 let redo=0;for(let i=1;i<pts.length&&!out.fail;i++){const T=pts[i];if(Math.hypot(p.x-last[0],p.z-last[1])>45||Math.hypot(T[0]-last[0],T[1]-last[1])>60){await load((p.x+T[0])/2,(p.z+T[1])/2);last=[(p.x+T[0])/2,(p.z+T[1])/2];}
  // 0.5m の升で、隣へ本当に動けるかを試しながら探す
  const key=(a,b,y)=>a+','+b+','+Math.round(y/1.5),o=[p.x,p.z],open=[],best=new Map(),q=new V(),push=(f,n)=>{let i=open.push([f,n])-1;while(i){const j=i-1>>1;if(open[j][0]<=open[i][0])break;[open[i],open[j]]=[open[j],open[i]];i=j;}},pop=()=>{const r=open[0],l=open.pop();if(open.length){open[0]=l;let i=0;for(;;){let a=2*i+1;if(a>=open.length)break;if(a+1<open.length&&open[a+1][0]<open[a][0])a++;if(open[i][0]<=open[a][0])break;[open[i],open[a]]=[open[a],open[i]];i=a;}}return r;};
  const s={a:0,b:0,x:p.x,y:p.y,z:p.z,d:0,pr:null};best.set(key(0,0,p.y),0);push(0,s);let goal=null,cnt=0,near=s,nd=1e9;
  while(open.length&&cnt<60000){const[,c]=pop();if(c.dead)continue;cnt++;const h=Math.hypot(T[0]-c.x,T[1]-c.z);{const hh=h+(T[2]===undefined?0:Math.abs(c.y-T[2])*.5);if(hh<nd){nd=hh;near=c;}}if(h<.6&&(i<1||T[2]===undefined||Math.abs(c.y-T[2])<1)){goal=c;break;}
   for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){if(!a&&!b)continue;const tx=o[0]+(c.a+a)*C,tz=o[1]+(c.b+b)*C;q.set(c.x,c.y,c.z);for(let k=0;k<22;k++){const dx=tx-q.x,dz=tz-q.z,d=Math.hypot(dx,dz);if(d<.05)break;const st=Math.min(.07,d);W.move(q,dx/d*st,dz/d*st,R);settle(q);}
    if(Math.hypot(tx-q.x,tz-q.z)>.16||c.y-q.y>1.4)continue;const wd=W.waterLevel?W.waterLevel(q.x,q.z)-q.y:0;if(wd>1.15)continue;const nd2=c.d+Math.hypot(a,b)*C*(wd>.4?2:1)+Math.abs(q.y-c.y)*.3,k=key(c.a+a,c.b+b,q.y);if((best.get(k)??1e9)<=nd2)continue;best.set(k,nd2);push(nd2+Math.hypot(T[0]-q.x,T[1]-q.z),{a:c.a+a,b:c.b+b,x:q.x,y:q.y,z:q.z,d:nd2,pr:c});}}
  if(!goal){out.fail=`${i}番目の点 (${T[0]+1150}, ${T[1]-1960}) へ行けない。いちばん近づいた所 (${(near.x+1150).toFixed(1)}, ${near.y.toFixed(1)}, ${(near.z-1960).toFixed(1)}) 残り${nd.toFixed(1)}m 調べた升${cnt}`;break;}
  const way=[];for(let c=goal;c;c=c.pr)way.unshift(c);let w=1,stuck=0;while(w<way.length){const A=way[w],dx=A.x-p.x,dz=A.z-p.z,d=Math.hypot(dx,dz);if(d<.12){w++;stuck=0;continue;}const x0=p.x,z0=p.z,y0=p.y,st=Math.min(4.25/60,d);W.move(p,dx/d*st,dz/d*st,R);settle(p);out.m+=Math.hypot(p.x-x0,p.z-z0);out.up+=Math.max(0,p.y-y0);out.s+=1/60;if(++stuck>90){if(redo<3){redo++;out.redo=(out.redo??'')+` やり直し(${(p.x+1150).toFixed(1)},${(p.z-1960).toFixed(1)})`;w=-1;break;}out.fail=`(${(p.x+1150).toFixed(1)}, ${p.y.toFixed(1)}, ${(p.z-1960).toFixed(1)}) で引っかかる`;break;}}
  if(w===-1){i--;continue;}out.trace.push(p.y.toFixed(1));}
 return out;},LEG[n]);if(r.fail)bad++;console.log(`${r.fail?'×':'○'} ${n} ${r.nm}　${r.m.toFixed(0)}m ${r.s.toFixed(0)}秒 登り${r.up.toFixed(0)}m　高さ ${r.trace.join('→')}${r.redo??''}${r.fail?'　'+r.fail:''}　(${((Date.now()-t0)/1000).toFixed(0)}秒)`);}
console.log(bad?`通れない区切り ${bad}`:'全部通れた');await S.close();process.exit(bad?1:0);})().catch(e=>{console.log('失敗',e.message.slice(0,300));process.exit(2)});
