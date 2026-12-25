import { boot } from '/home/user/project_CLEF/choso/tools/honpen_sekai.mjs';const er=[];console.error=(...a)=>er.push(a.join(' ').slice(0,300));console.warn=()=>{};const g=await boot(),{W,P,S}=g;S.inv=1;
for(const [x,z] of [[-836,1599],[-868,1618],[-884,1640],[-872,1650]]){await g.at(x,z);await g.run(3);console.log(x,z,g.foes.filter(f=>/shiomon/.test(f.key??'')).map(f=>f.kind+' '+f.key+' '+f.pos.toArray().map(v=>v.toFixed(1)).join(',')+' '+(f.cn??'')).join(' ｜ '));}
console.log('誤り',[...new Set(er)].slice(0,5));process.exit(0)
