const out=[],H=new T.Qd.QuadBody('horse',T.R.scene,T.R),st=T.Qd.quadState();const pos=new T.V3(0,0,-60);for(let i=0;i<120;i++){st.dt=1/60;st.T+=1/60;H.apply(st,pos,0,()=>0)}
const at=(b,x,y,z)=>H.at(b,new T.V3(x,y,z),new T.V3());T.begin(6,3);const cam=(p,dir,d,h,l)=>{const c=T.R.cam;c.fov=50;c.near=.05;c.position.set(p.x+Math.sin(dir)*d,p.y+h,p.z+Math.cos(dir)*d);c.updateProjectionMatrix();c.lookAt(p);T.raw(l,pos)};
cam(at('head',.06,1.84,1.2),.9,.55,.05,'eye L .55m');cam(at('head',-.06,1.84,1.2),-1.2,.55,.05,'eye R .55m');cam(at('thorax',.15,1.45,.05),1.7,1.0,.25,'saddle 1m');cam(at('thorax',0,1.15,.8),.5,.9,.15,'peytral .9m');cam(at('pelvis',.05,1.5,-.5),2.4,.9,.35,'croup .9m');cam(at('neck2',.05,1.7,.75),1.6,.9,.1,'mane .9m');
out.push(['close2',T.end()]);return out;
