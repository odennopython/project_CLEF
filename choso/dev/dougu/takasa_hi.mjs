// 天空の野の高さの式を速くした時の確かめ：前の版と、値が一つも違わないか・一点の時間
//   git show <前>:choso/dev/js/tenkuu/chikei.js > choso/dev/js/tenkuu/zz_mae.js ; node takasa_hi.mjs ; rm …/zz_mae.js
const o=Math.hypot,q=Math.sqrt;if(!process.env.MOTO)Math.hypot=function(a,b,c,d,e){return e!==undefined?o.apply(Math,arguments):c===undefined?b===undefined?a===undefined?0:Math.abs(a):q(a*a+b*b):d===undefined?q(a*a+b*b+c*c):q(a*a+b*b+c*c+d*d)};
const D=new URL('../js/tenkuu/',import.meta.url).href,A=await import(D+'zz_mae.js'),B=await import(D+'chikei.js');
let n=0,bad=0,mx=0,nul=0;const t=(x,z)=>{const a=A.ue(x,z),b=B.ue(x,z);n++;if(a===null)nul++;if(!Object.is(a,b)){bad++;if(bad<4)console.log('違い',x,z,a,b);mx=Math.max(mx,Math.abs(a-b))}};
let s=7;const R=()=>(s=Math.imul(s,1103515245)+12345|0,(s>>>1)/2147483648);
for(let i=0;i<1500000;i++)t(-1980+R()*3960,-2080+R()*2580); // 全体
for(let c=0;c<60;c++){const x0=Math.floor(-1700+R()*3300),z0=Math.floor(-1900+R()*1700);for(let j=0;j<67;j++)for(let i=0;i<67;i++)t(x0+i*.5,z0+j*.5)}
for(const [x,z] of [[1053,-1308],[-420,-1156],[430,-860],[900,-1320],[750,-900],[-200,-300]])for(let i=0;i<20000;i++)t(x+(R()-.5)*200,z+(R()-.5)*200);
console.log('比べた点',n,'陸の外',nul,'違い',bad,mx);
const P=[];for(const [x0,z0] of [[1053,-1310],[980,-1350],[600,-1500],[-900,-900],[-1200,-600],[1300,-600]])for(let j=0;j<67;j++)for(let i=0;i<67;i++)P.push(x0+i*.5,z0+j*.5);
for(let k=0;k<3;k++)for(const [na,M] of [['前',A],['後',B]]){const t0=performance.now();let v=0;for(let r=0;r<20;r++)for(let i=0;i<P.length;i+=2)v+=M.ue(P[i],P[i+1])??0;console.log(na,((performance.now()-t0)*1e6/(20*P.length/2)).toFixed(0)+'ns/点')}
