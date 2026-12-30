// 全種を十ずつ湧かせて描き、消して、次の旅へ。A.b 組目まで。戻り：種の数・誤り
const g=__g,P=g.P,R=g.R,W=g.W,nap=t=>new Promise(o=>setTimeout(o,t)),M=globalThis.MG9??={i:0,K:null,ng:[]};const Y=await import('/js/yoroi.js');
if(!M.K){const C=g.ctx,K=new Set(Object.keys(C.waza8??{}));for(const k in C.waza9??{})K.add(k);for(const s of W.sites)for(const d of s.foes??[])K.add(d.k);M.K=[...K].filter(k=>!/^boss_(tk_no|nz|saigo|salt|ro\d|ya\d|oldrek)/.test(k)&&!/^boss_(ashi|kuro|shio|oto|sake|shimo)_/.test(k)).sort();for(const s of W.sites)s.foes=[];M.O=P.pos.clone()}
globalThis.SHITA0=1;const kesu=async()=>{g.mode='wait';await Promise.race([g.respawn(),nap(20000)]);for(let i=0;i<60&&g.mode!=='play';i++)await nap(50);M.O=P.pos.clone()};
const t0=performance.now();while(M.i<M.K.length*(A.s??1)&&performance.now()-t0<80000){await kesu();const L=[];for(let j=0;j<10&&M.i<M.K.length*(A.s??1);j++)L.push(M.K[M.i++%M.K.length]);await Promise.race([g.yomu9(L),nap(15000)]);let n=0;for(const k of L){let f=null;for(let q=0;q<25&&!f;q++){try{f=g.oku9(k,M.O.x+Math.cos(n)*7,M.O.z+Math.sin(n)*7)}catch(e){M.e=e.message}if(!f)await nap(120)}if(!f)M.ng.push(k+' '+(M.e??''));n++;M.e=null}
for(let i=0;i<34;i++){P.pos.copy(M.O);P.hp=100;P.safe=9;g.cam.yaw+=.4;g.mode='play';g.step(1/60);RF.call(R,P.pos,1/60);await nap(12)}}
return {済み:M.i,全:M.K.length*(A.s??1),出ない:M.ng,敵:g.foes.length};
