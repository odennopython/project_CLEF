import { boot } from '/home/user/project_CLEF/choso/tools/honpen_sekai.mjs';const log=console.log;console.error=console.warn=()=>{};const g=await boot(),{W}=g;const CX=-58,CZ=194;W.fit(CX,CZ);
const s=W.sites.find(s=>s.id==='oto_naien');log('site y',s.y,JSON.stringify(s.arena),'raw0',W.raw(CX,CZ).toFixed(2));
const f=(q)=>{let h='z\\x ';for(let x=-30;x<=30;x+=2)h+=String(x).padStart(5);log(h);for(let z=-16;z<=30;z+=1){let l=String(z).padStart(4);for(let x=-30;x<=30;x+=2)l+=q(CX+x,CZ+z).toFixed(1).padStart(5);log(l);}};
log('立つ面（場の高さ+1から下へ）- 場');f((x,z)=>W.ground(x,z,s.y+1.2)-s.y);log('地面');f((x,z)=>W.raw(x,z)-s.y);process.exit(0)
