// 高さの書かれていない品が、置き物の上（柱の頭・家の屋根）に載っていないか
import { boot } from './honpen_sekai.mjs';import fs from 'fs';console.error=console.warn=()=>{};const g=await boot(),{W}=g,O=[];let n=0;
for(const s of g.idx.sites)for(const i of s.items??[]){if(i.y!==undefined)continue;n++;const x=s.x+i.x,z=s.z+i.z;W.fit(x,z);const r=W.raw(x,z),t=W.ground(x,z);if(t-r>1.6)O.push([+(t-r).toFixed(1),s.id,s.kind,i.id,i.name,i.kind,+x.toFixed(1),+z.toFixed(1),i.v??'']);if(n%200===0)await g.wait();}
O.sort((a,b)=>b[0]-a[0]);console.log('高さ無し',n,'1.6m より上に載る',O.length);const K={};for(const o of O)K[o[2]]=(K[o[2]]??0)+1;console.log(K);for(const o of O.slice(0,80))console.log(o.join(' '));fs.writeFileSync(process.argv[2],JSON.stringify(O));process.exit(0)
