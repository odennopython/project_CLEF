const {V3}=T,cl=(x,a,b)=>Math.min(b,Math.max(a,x)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const W={ground:(x,z)=>T.gfn(x,z),normal:(x,z,o)=>{const e=.7;return o.set(T.gfn(x-e,z)-T.gfn(x+e,z),2*e,T.gfn(x,z-e)-T.gfn(x,z+e)).normalize()},move:(p,dx,dz)=>{const n=Math.ceil(Math.hypot(dx,dz)/.2)||1;for(let i=0;i<n;i++){const g=T.gfn(p.x+dx/n,p.z+dz/n),d=Math.hypot(dx,dz)/n;if(g-T.gfn(p.x,p.z)>d*1.25+.02&&g>p.y-.3)return;p.x+=dx/n;p.z+=dz/n}}};
class Actor{constructor(o){Object.assign(this,o);this.pos=new V3(o.x,T.gfn(o.x,o.z),o.z);this.home=this.pos.clone();this.buf=Float32Array.from(o.st);this.face??=0;this.hitSet=new Set();this.t=0;this.c=null;this.yv=0}
 go(dt,wx,wz){W.move(this.pos,wx*dt,wz*dt,this.r);this.pos.y=T.gfn(this.pos.x,this.pos.z)} turn(a,sp,dt){const d=wrap(a-this.face);this.face=wrap(this.face+cl(d,-sp*dt,sp*dt));return d}
 strike(list,on){const b=this.body;this.trk=b.tip.clone();if(on)for(const o of list){if(this.hitSet.has(o))continue;if(Math.hypot(b.tip.x-o.pos.x,b.tip.z-o.pos.z)<o.r+.2||Math.hypot(b.mid.x-o.pos.x,b.mid.z-o.pos.z)<o.r+.2){this.hitSet.add(o);on(o)}}}
 play(c){this.cn=c;this.t=0}}
const M_=await import('./js/moves.js').catch(e=>({}));const ST={player:T.Ch.ZERO,soldier:T.Ch.ZERO,...(M_.ST||{})};
const P=new Actor({x:0,z:0,st:ST.player,r:.34,h:1.8});P.body=new T.Ch.Body('player',T.R.scene,T.R);
const sw=new T.THREE.Mesh(new T.THREE.BoxGeometry(.05,1.1,.012).translate(0,.5,0),new T.THREE.MeshStandardMaterial({color:0xcccccc,metalness:.9,roughness:.3}));P.body.arm(sw.geometry,sw.material,1.1,1.06);
let TT=0;const ctx={THREE:T.THREE,R:T.R,W,FX:null,A:null,M:null,ST,Actor,near:(a,b)=>Math.hypot(a.pos.x-b.pos.x,a.pos.z-b.pos.z),angTo:(a,b)=>Math.atan2(b.pos.x-a.pos.x,b.pos.z-a.pos.z),clamp:cl,wrap,rnd:(a=0,b=1)=>a+Math.random()*(b-a),get P(){return P},get T(){return TT},waterDepth:()=>0,foes:[]};
const N=new T.Mt.Mount(ctx),tick=(inp,dt=1/60)=>{TT+=dt;N.update(dt,inp);if(N.riding)N.applyRider();else P.body.apply(P.buf,P.pos,P.face,(x,z)=>T.gfn(x,z))};
const out=[];
T.begin(32,8);const I=(my,run=0,mx=0)=>({mx,my,run,camYaw:0});
P.pos.set(0,0,-90);N.newCall=true;out.push(['toggle',N.toggle()]);let k=0;const go=(n,i)=>{for(let j=0;j<n;j++)tick(i)};
const sh=(l,o={})=>T.shot(0,Object.assign({label:l,a:Math.PI/2,d:5.2,h:1.4,y:1.2},o),N.pos,N.face);
let f=0;for(const w of [8,16,22,28,33,38,43,52]){while(f<w){tick(I(0));f++}sh(N.state+' '+N.t.toFixed(2),{a:2.2,d:4.6,h:1.8})}
for(let i=0;i<8;i++){go(12,I(0));sh('rear '+N.st.act+' '+N.st.t.toFixed(2))}
for(const [l,i,n] of [['walk',I(.5),150],['trot',I(.8),120],['canter',I(1),150],['sprint',I(1,1),200]]){go(n,i);const t0=N.B.ph;sh(l+' v'+N.speed.toFixed(1));let j=0;while(j++<80&&Math.abs(((N.B.ph-t0+1)%1)-.5)>.04)tick(i);sh(l+' half',{a:2.4})}
go(20,I(1));N.jump();for(let i=0;i<8;i++){go(6,I(1));sh('jump '+(N.air?N.st.ju.toFixed(2):'gnd')+' '+(N.st.act||''))}
out.push(['ride',T.end()]);return out;
