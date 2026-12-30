// 地上を撮る（yaru.cjs の式。世界の座標）：A＝[{n:名, go:[x,z], a:向き, pi:見下ろし, p:[x,y,z], t:[x,y,z], P:主人公を写すか(既定 1), k:重ねる枚数, w,h, mae:撮る前に走らせる式, ki:撮る前に進めるコマ}]
const g=__g,R=g.R,W=g.W,P=g.P,絵={},数=[],nap=t=>new Promise(r=>setTimeout(r,t));if(R.chou)R.chou.ok=0;
for(const q of A){KARA=1;const[x,z]=q.go??[q.p[0],q.p[2]];if(!q.sonomama){g.mode='wait';P.dead=0;P.pos.set(x,W.ground(x,z,q.y??1e3),z);g.cam.f=null;P.inAir=0;P.cl=null;await W.ready(x,z);P.pos.y=W.ground(x,z,q.y??1e3);P.fy=undefined;P.face=q.a??0;}g.cam.yaw=q.a??0;g.cam.man=1e9;g.cam.pitch=q.pi??.1;g.mode='play';
const fix=()=>{P.hp=100;P.dead=0;P.safe=99;P.pos.x=x;P.pos.z=z;g.cam.yaw=q.a??0;g.cam.pitch=q.pi??.1;},c=R.cam,put=()=>{if(q.p){c.position.set(...q.p);c.lookAt(...q.t);c.updateMatrixWorld(true);}};
for(let i=0;i<(q.ki??240);i++){fix();g.step(1/60);if(i%8===0)await nap(6);}if(q.mae)new Function('g','q',q.mae)(g,q);const hid=q.P===0;if(hid){P.body.root.visible=false;if(P.cape?.m)P.cape.m.visible=false;}
for(let i=0;i<40;i++){R.hold=-1;fix();put();RF.call(R,P.pos,1/60);await nap(i%5?1:22);}KARA=0;R.eyeK=1;for(let i=0;i<(q.k??12);i++){R.hold=-1;fix();if(i)await nap(0);if(q.p)put();if(i===2)R.eyeK=1;RF.call(R,P.pos,1/60);}
const o=document.createElement('canvas'),d=R.r.domElement;o.width=q.w??844;o.height=q.h??Math.round(o.width*d.height/d.width);o.getContext('2d').drawImage(d,0,0,o.width,o.height);絵[q.n]=o.toDataURL('image/jpeg',.9);数.push([q.n,'y'+P.pos.y.toFixed(1),R.r.info.render.calls]);KARA=1;if(hid){P.body.root.visible=true;if(P.cape?.m)P.cape.m.visible=true;}}
return{絵,数};
