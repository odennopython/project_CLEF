// 本物のブラウザで、仕掛けの種類ごとに一か所ずつ訪ね、起きる・描ける・誤りが無い事を見る：node tools/check_shikake.cjs <公開の形> <出力> [i/n]
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');const [,,root,out,sel='1/1']=process.argv;const [I,N]=sel.split('/').map(Number);fs.mkdirSync(out,{recursive:true});
const mt={js:'text/javascript',html:'text/html',json:'application/json',webp:'image/webp',wasm:'application/wasm'};
const s=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html');fs.readFile(path.join(root,u),(e,d)=>{r.writeHead(e?404:200,{'content-type':mt[u.split('.').pop()]||'application/octet-stream'});r.end(d)})}).listen(0,async()=>{let ng=0;
const IX=JSON.parse(fs.readFileSync(root+'/assets/world/index.json')),T={};for(const q of IX.sites)for(const m of q.mech??[])if(!T[m.type]||q.mech.length>T[m.type].n)T[m.type]={id:q.id,x:q.x,z:q.z,n:q.mech.length,mx:m.x??0,mz:m.z??0};
const L=Object.entries(T).filter((_,i)=>i%N===I-1);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:480,height:222},deviceScaleFactor:1});
const er=[];p.on('pageerror',e=>er.push('例外 '+e.message));p.on('console',m=>{const t=m.text();if(m.type()==='error'||/仕掛けを止めた|Shader|undefined|NaN/.test(t))er.push(t.slice(0,300))});
await p.goto(`http://localhost:${s.address().port}/?test=1&dpr=1`);await p.waitForFunction('window.__g&&__g.ready',null,{timeout:200000,polling:300});console.log('起動',L.length,'種');
for(const [k,q] of L){const t0=Date.now();er.length=0;let r;try{r=await p.evaluate(async([k,q])=>{const g=__g,W=g.W,P=g.P;g.go();g.mode='play';const x=q.x+q.mx+2,z=q.z+q.mz+3;P.pos.set(x,W.raw(x,z)+.3,z);await W.ready(x,z);P.pos.y=W.ground(x,z,W.raw(x,z)+3);P.hp=P.mhp??P.hp;for(let i=0;i<90;i++){g.step(1/30);if(i%30===0)g.R.render(P.pos,.03)}
 g.R.render(P.pos,.03);const A=g.mech?.awakeList?.()??[];return{起き:A.length,同種:A.filter(m=>(m.d?.type??m.type)===k).length,y:+P.pos.y.toFixed(1),nan:!isFinite(P.pos.x+P.pos.y+P.pos.z),命:P.hp|0,死:!!P.dead}},[k,q]);}catch(e){r={止まった:e.message.slice(0,160)}}
 const bad=!r.同種||r.nan||er.length||r.止まった;if(bad)ng++;console.log(bad?'×':'○',k,q.id,JSON.stringify(r),((Date.now()-t0)/1000).toFixed(1)+'秒',[...new Set(er)].slice(0,3).join(' ／ '));await p.screenshot({path:`${out}/${k}.jpg`,quality:80,type:'jpeg'}).catch(()=>{});}
console.log(ng?'【だめ '+ng+'】':'通った');await b.close();process.exit(ng?1:0)});
