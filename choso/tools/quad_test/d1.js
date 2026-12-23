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
P.body.root.visible=false;P.pos.set(3,0,-60);T.begin(48,8);const H=new T.Qd.QuadBody('hound',T.R.scene,T.R,1.12),st=T.Qd.quadState(),pos=new V3(0,0,-60);
const step=(v,dt=1/60)=>{pos.z+=v*dt;st.dt=dt;st.T+=dt;if(st.act)st.t+=dt;H.apply(st,pos,0,(x,z)=>T.gfn(x,z))},sh=(l,o={})=>T.shot(0,Object.assign({label:l,a:Math.PI/2,d:2.5,h:.75,y:.45},o),pos);
for(const [nm,v,cr] of [['stalk',1.3,1],['trot',2.8,0],['run',8.4,0]]){st.crouch=cr;let ms=0,mo=0;for(let i=0;i<150;i++)step(v);for(let i=0;i<100;i++){step(v);ms=Math.max(ms,T.slip(H));for(const L of H.legs)if(L.pl)mo=Math.max(mo,L.over)}out.push([nm,{slip:+ms.toFixed(3),over:+mo.toFixed(3),g:H.g}]);for(let k=0;k<8;k++){let n=0;while(n++<200){const p0=H.ph;step(v);if(H.ph>=k/8&&(p0<k/8||p0>H.ph)&&H.ph<k/8+.2)break}sh(nm+' '+H.ph.toFixed(2)+' ['+H.legs.map((L,i)=>L.pl?['LH','LF','RH','RF'][i]:'').filter(Boolean).join(' ')+']')}}
st.crouch=0;for(let i=0;i<60;i++)step(0);
const act=(a,ts,mv)=>{st.act=a;st.t=0;for(const t of ts){while(st.t<t){const m=mv&&st.t>=mv[0]&&st.t<mv[1]?mv[2]/(mv[1]-mv[0]):0;step(m)}sh(a+' '+st.t.toFixed(2),{a:a==='die'?1.1:Math.PI/2})}st.act=null;for(let i=0;i<40;i++)step(0)};
act('bite',[.2,.42,.53,.60,.68,.76,.9,1.2],[.53,.76,3.4]);act('hurt',[.08,.16],null);act('howl',[.5,1.0],null);act('snap',[.42,.58,.66,.9],[.49,.64,.9]);act('die',[.2,.4,.6,.8,1,1.2,1.4,1.5]);
out.push(['hound',T.end()]);return out;
