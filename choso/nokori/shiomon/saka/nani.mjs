import { boot } from '/home/user/project_CLEF/choso/tools/honpen_sekai.mjs';const log=console.log;console.error=console.warn=()=>{};const g=await boot(),{W}=g;W.fit(-1140,1985);log(Object.keys(W.grid),Object.getOwnPropertyNames(Object.getPrototypeOf(W.grid)));
const near=(x,z,R)=>{return [...new Set([...W.grid.m.values()].flatMap(v=>[...v.c,...v.p.map(p=>({...p,PL:1}))]))].filter(c=>c&&typeof c==='object'&&'x'in c&&Math.hypot(c.x-x,c.z-z)<R+Math.max(c.w??0,c.l??0,c.r??0));};
for(const [n,x,y,z] of [['22',-1139.3,7.6,2006.5],['08',-1149.4,22.4,1973.3],['09',-1138.3,21.4,1975.6],['06',-1138,12.2,2000],['12',-1137.6,24.6,1965.9],['26',-1128.4,28.7,1959]]){log(n);for(const c of near(x,z,2.6))log('  ',JSON.stringify(c,(k,v)=>typeof v==='number'?+v.toFixed(2):v).slice(0,260));}
process.exit(0)
