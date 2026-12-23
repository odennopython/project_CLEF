const out=[],nm="hound",H=new T.Qd.QuadBody(nm,T.R.scene,T.R),st=T.Qd.quadState();const pos=new T.V3(0,0,-60);const k=nm==='hound'?.47:1;
for(let i=0;i<120;i++){st.dt=1/60;st.T+=1/60;H.apply(st,pos,0,()=>0)}
// 光：太陽は -z 側。体の向きを変えて 逆光/順光、影の箱で日陰
const box=new T.THREE.Mesh(new T.THREE.BoxGeometry(14,14,.2),new T.THREE.MeshStandardMaterial());box.castShadow=true;box.material.colorWrite=false;box.material.depthWrite=false;T.R.scene.add(box);box.position.set(3,4,-68);box.visible=false;
const at=(b,x,y,z)=>H.at(b,new T.V3(x,y,z),new T.V3());const hd=nm==='horse';
const V=hd?[['head',at('head',0,1.78,1.27),.8,.05,8],['fore',at('canL',.138,.36,.49),.6,.12,1],['hind',at('hcanL',.13,.5,-.63),.6,.12,1],['body',at('thorax',0,1.25,.1),2,.35,1]]:[['head',at('head',0,.81,.72),.8,.05,1],['legs',at('canL',.07,.2,.23),.6,.12,1],['body',at('thorax',0,.55,.0),2,.35,1]];
T.begin(V.length*3,V.length);const cam=(p,dir,d,h,l)=>{const c=T.R.cam;c.fov=50;c.near=.05;c.position.set(p.x+Math.sin(dir)*d,p.y+h,p.z+Math.cos(dir)*d);c.updateProjectionMatrix();c.lookAt(p);T.raw(l,pos)};
for(const [ln,rot,sh] of [['front',2.4,0],['back',-.5,0],['shade',2.4,1]]){for(const [n,p,d,h] of V){box.visible=!!sh;H.st=0;cam(p,ln==='back'?.75:2.3,d,h,nm+' '+n+' '+ln+' '+d+'m')}}
out.push(['gate_'+nm,T.end()]);return out;
