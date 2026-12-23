const out=[],H=new T.Qd.QuadBody('horse',T.R.scene,T.R),st=T.Qd.quadState();const pos=new T.V3(0,0,-60);
T.begin(32,8);
for(const [nm,v] of [['walk',2],['trot',4.6],['canter',9],['gallop',14]]){pos.set(0,0,-80);H.first=true;let ms=0,mo=0,sum=0,c=0;const step=()=>{pos.z+=v/60;st.dt=1/60;st.T=(st.T||0)+1/60;H.apply(st,pos,0,(x,z)=>T.gfn(x,z));};
 for(let i=0;i<150;i++)step();for(let i=0;i<120;i++){step();const s=T.slip(H);ms=Math.max(ms,s);sum+=s;c++;for(const L of H.legs)if(L.pl)mo=Math.max(mo,L.over)}out.push([nm,{slipMax:+ms.toFixed(3),slipAvg:+(sum/c).toFixed(3),over:+mo.toFixed(3),drop:+H.drop.toFixed(3),g:H.g}]);
 for(let k=0;k<8;k++){let n=0;while(n++<200){const p0=H.ph;step();if(H.ph>=k/8&&(p0<k/8||p0>H.ph)&&H.ph<k/8+.2)break}const pl=H.legs.map((L,i)=>L.pl?['LH','LF','RH','RF'][i]:'').filter(Boolean).join(' ');T.shot(0,{label:nm+' '+H.ph.toFixed(2)+' ['+pl+']',a:Math.PI/2,d:5.2,h:1.3},pos)}}
out.push(['gaits',T.end()]);return out;
