import fs from 'fs'; import vm from 'vm'; import {pathToFileURL} from 'url';
// 段ごとの三角の数を、前と後で比べる
const C='/home/user/project_CLEF/choso/game/';
const pk=fs.existsSync(C+'assets/world/k')?fs.readdirSync(C+'assets/world/k').map(f=>f.replace('.bin','')):[];
const pj=JSON.parse(fs.readFileSync(process.argv[3]??C+'assets/world/k.json','utf8'));
globalThis.onmessage=null;globalThis.fetch=async u=>new Response(fs.readFileSync(C+'assets/world/k/'+u));
const res=[];globalThis.postMessage=d=>res.push(d); await import(pathToFileURL(process.argv[2]).href);
const THIN=/./;const out={};const want=(process.argv[4]??'').split(',').filter(Boolean);
for(const k of pk){const m=pj[k];if(!m||want.length&&!want.some(w=>k.startsWith(w)))continue;res.length=0;const t=performance.now();globalThis.onmessage({data:{id:1,url:k+'.bin',m,ids:m.g.map(()=>0),thin:false,rock:/^(cliff|face|coast|stack|basalt|slag|ice_wall|boulder|greyrock|mossrock)/.test(k),small:k}});while(!res.length)await new Promise(r=>setTimeout(r,1));const r=res[0];if(r.err){console.log(k,r.err);continue}out[k]=[r.I.length/3,...r.out.map(o=>o.length/3),Math.round(performance.now()-t)];}
console.log(JSON.stringify(out));process.exit(0);
