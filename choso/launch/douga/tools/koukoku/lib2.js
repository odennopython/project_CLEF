const {chromium}=require('playwright'),fs=require('fs');exports.open=async(w,h,R0=160)=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await(await b.newContext({viewport:{width:w,height:h}})).newPage();
const js=fs.readFileSync(__dirname+'/pub/all2.js','utf8').replace('R0=160,K=','R0='+R0+',K=');
await p.route('**/js/all.js*',r=>r.fulfill({contentType:'text/javascript',body:js}));p.on('pageerror',e=>console.log('ERR',e.message.slice(0,120)));
await p.goto('https://odennopython.github.io/project_soul/?nosw',{timeout:60000});await p.waitForFunction('window.__g&&__g.mode=="title"',null,{timeout:90000,polling:300});
await p.evaluate('__g.S.inv=1;__g.go()');await p.waitForTimeout(1500);
await p.evaluate(()=>{const s=document.createElement('style');s.textContent='body *{visibility:hidden!important}canvas.zz{visibility:visible!important}';const c=[...document.querySelectorAll('canvas')].sort((a,b)=>b.width*b.height-a.width*a.height)[0];c.classList.add('zz');document.head.append(s);window.__cv=c;
const R=__g.R,r=R.render.bind(R);R.render=(...a)=>{if(window.__skip)return 0;if(window.__cam)__cam(R.cam);return r(...a)};const v=R.view?.bind(R);if(v)R.view=(c,dt)=>{if(window.__cam)__cam(c);return v(c,dt)};
window.__look=(c,p,t,f)=>{c.position.set(...p);c.up.set(0,1,0);c.lookAt(...t);if(f&&c.fov!==f){c.fov=f;c.updateProjectionMatrix()}c.updateMatrixWorld(true)};setInterval(()=>{__g.P.hp=300;__g.P.stm=100},30)});return{b,p}}
