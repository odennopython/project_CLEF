const {V3}=T,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));const out=[];const q0=new T.THREE.Quaternion(),q1=new T.THREE.Quaternion();
// 蹄（足）の底の実際の位置が、接地した瞬間からどれだけ動いたか。関節の角の範囲と、1コマで 60°以上回った骨の数
function test(name,B,gfn){const st=T.Qd.quadState(),pos=new V3(0,gfn(0,0),0);let face=0;const res={};
 const run=(label,frames,ctl)=>{let slip=0,flips=0,neg=0,worst='',maxA=0;const base=B.legs.map(()=>null),prev={};for(let i=0;i<frames;i++){const c=ctl(i);face+=c.w/60;pos.x+=Math.sin(face)*c.v/60;pos.z+=Math.cos(face)*c.v/60;const g=gfn(pos.x,pos.z);pos.y+=g-(test.g??g);test.g=g;pos.y+=(g-pos.y)*(1-Math.exp(-16/60));st.dt=1/60;st.T+=1/60;B.apply(st,pos,face,gfn);
  B.legs.forEach((L,k)=>{const n=L.N[4],p=new V3();B.at(n,new V3(L.toe.x,0,L.toe.z),p);if(L.pl){if(!base[k])base[k]=p.clone();const d=Math.hypot(p.x-base[k].x,p.z-base[k].z);if(i>5&&d>slip){slip=d;worst=['LH','LF','RH','RF'][k]+'@'+i}}else base[k]=null;const a=L.a;if(L.h){if(a[1]-a[0]>0||a[2]-a[1]<0)neg++}else if(a[1]-a[0]<0||a[1]-a[2]<0)neg++;
   for(let b=0;b<5;b++){const o=B.b[L.N[b]];o.getWorldQuaternion(q0);const pr=prev[L.N[b]];if(pr&&i>5){const an=2*Math.acos(Math.min(1,Math.abs(pr.dot(q0))))*57.3;maxA=Math.max(maxA,an);if(an>60)flips++}prev[L.N[b]]=q0.clone()}})}
  return res[label]={cm:+(slip*100).toFixed(1),rev:neg,flip:flips,deg:+maxA.toFixed(0),at:worst}};
 const S=B.dog?[.6,1.3,2,2.8,3.6,4.5,6,7.2,8.4]:[.6,1.2,1.8,2.5,3.2,4,5.2,6.2,7.2,8.2,9,10.5,12,14];for(const v of S){run('w'+v,90,()=>({v,w:0}));run('v'+v,240,()=>({v,w:0}))}
 for(const v of S){const w=B.dog?Math.min(3.4,2.2):Math.min(2.7,Math.max(v,1.6)/(.85+.046*v*v));run('w',60,()=>({v,w}));run('turn'+v,200,()=>({v,w}));run('turnR'+v,200,()=>({v,w:-w}))}
 let v=0;const mx=B.dog?8.4:14;run('accel',150,()=>{v=Math.min(mx,v+13*(1-v/19)/60);return{v,w:0}});run('stop',120,()=>{v=Math.max(0,v-16/60);return{v,w:0}});run('spin',160,i=>({v:0,w:i<90?2.4:0}));delete res.w;for(const s of S)delete res['w'+s];return res}
const flat=()=>0,hill=(x,z)=>1.6*Math.sin(z*.16)+1.2*Math.sin(x*.13+1)+.10*Math.sin(x*.9)*Math.cos(z*.8);
for(const n of T.names){const B=new T.Qd.QuadBody(n,T.R.scene,T.R,n==='hound'?1.12:1,1,{kelp:false});for(const [gn,g] of [['flat',flat],['rough',hill]]){B.first=true;const r=test(n,B,g);const bad=Object.entries(r).filter(([k,x])=>x.cm>2||x.rev||x.flip);out.push([n+' '+gn,{max:Math.max(...Object.values(r).map(x=>x.cm)),n:Object.keys(r).length,bad:bad.map(([k,x])=>k+':'+x.cm+'/'+x.rev+'/'+x.flip+'/'+x.deg+' '+x.at)}])}B.dispose()}
return out;
