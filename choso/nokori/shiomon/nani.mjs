import { boot } from '/home/user/project_CLEF/choso/tools/honpen_sekai.mjs';console.error=console.warn=()=>{};const g=await boot(),{W}=g;
for(const a of process.argv.slice(2)){const [x,z]=a.split(',').map(Number);await g.at(x,z);console.log('##',x,z,'raw',W.raw(x,z).toFixed(1),'ground',W.ground(x,z,W.raw(x,z)+4).toFixed(1));
const seen=[];W.each?.(x,z,5,(n,e)=>seen.push(n));console.log(seen.join());}
process.exit(0)
