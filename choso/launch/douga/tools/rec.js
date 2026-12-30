// 仮の時計で一コマずつ進めて録る。node rec.js 名 秒 幅 高 台本.js
const {chromium}=require('playwright');const fs=require('fs');const [,,name,sec0,w,h,only]=process.argv;const plan=require('../plan.js')[name],sec=+sec0||plan.sec;const FPS=30,DRY=+(process.argv[6]??0);(async()=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await(await b.newContext({viewport:{width:+w,height:+h}})).newPage();
await p.addInitScript(()=>{const pn=performance.now.bind(performance),dn=Date.now.bind(Date),ra=window.requestAnimationFrame.bind(window);let on=0,t=0,d0=0;const q=new Map;let id=1e6;
performance.now=()=>on?t:pn();Date.now=()=>on?d0+t:dn();window.requestAnimationFrame=f=>{if(!on)return ra(f);q.set(++id,f);return id};const ca=window.cancelAnimationFrame.bind(window);window.cancelAnimationFrame=i=>{q.delete(i);ca(i)};
window.__vt={start(){t=pn();d0=dn()-t;on=1},tick(ms){t+=ms;const L=[...q.values()];q.clear();for(const f of L)f(t)},n:()=>q.size}});
await p.goto('https://odennopython.github.io/project_soul/?nosw',{timeout:60000});await p.waitForFunction('window.__g&&__g.mode=="title"',null,{timeout:80000,polling:300});
await p.evaluate('__g.S.inv=1;__g.S.horse=1;__g.go()');await p.waitForTimeout(1500);
await p.evaluate(()=>{const s=document.createElement('style');s.textContent='body *{visibility:hidden!important}canvas.zz{visibility:visible!important}';const c=[...document.querySelectorAll('canvas')].sort((a,b)=>b.width*b.height-a.width*a.height)[0];c.classList.add('zz');document.head.append(s);window.__cv=c});
console.log(name,'setup',JSON.stringify(await p.evaluate(plan.setup)));if(plan.horse){await p.waitForTimeout(2500);await p.keyboard.press('KeyH')}await p.waitForTimeout(plan.warm??15000);if(plan.setup2)await p.evaluate(plan.setup2);await p.evaluate(()=>{const R=__g.R,r=R.render.bind(R);R.render=(...a)=>window.__skip?0:r(...a)});
await p.evaluate(()=>{if(__g.R.scale!==1){__g.R.scale=1;dispatchEvent(new Event('resize'))}});await p.waitForTimeout(3000);await p.evaluate(()=>__vt.start());await p.waitForTimeout(400);
const dir=`${__dirname}/f_${name}`;fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir);const down=new Set;const t0=Date.now();const pre=plan.pre??20,N=Math.round(sec*FPS);
for(let i=-pre;i<N;i++){const want=new Set(i<0?(plan.preKeys??[]):plan.keys(i/FPS));for(const k of down)if(!want.has(k)){await p.keyboard.up(k);down.delete(k)}for(const k of want)if(!down.has(k)){await p.keyboard.down(k);down.add(k)}
const u=await p.evaluate(({i,fn,t,sk})=>{window.__skip=sk;(0,eval)('('+fn+')')(t,i);__vt.tick(1000/30);return i<0||sk?null:__cv.toDataURL('image/jpeg',.93)},{i,fn:String(plan.each??(()=>{})),t:i/FPS,sk:DRY?i%DRY!==0:false});
if(i%30==0)console.log(name,i,Date.now()-t0,await p.evaluate(()=>[__g.P.pos.x|0,__g.P.pos.y|0,__g.P.pos.z|0,__g.P.gl?'GL':'',__g.P.cl?'CL':'',__g.P.inAir?'air':'',__g.mode].join(' ')));
if(u)fs.writeFileSync(`${dir}/${String(i).padStart(4,'0')}.jpg`,Buffer.from(u.slice(23),'base64'));if(i%10===0)await p.waitForTimeout(30)}
console.log(name,'ms/frame',(Date.now()-t0)/(N+pre)|0,await p.evaluate(()=>JSON.stringify({cv:[__cv.width,__cv.height],pos:[__g.P.pos.x|0,__g.P.pos.y|0,__g.P.pos.z|0],gl:!!__g.P.gl,cl:!!__g.P.cl,mode:__g.mode,sc:__g.R.scale})));await b.close()})()
