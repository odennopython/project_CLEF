localStorage.removeItem('choso.mita'); window.JK={L:[],last:{},t:0,i:0,seen:new Set(),fl:new Map(),sites:null,ura:0,bell:new Set()};
const g=__g,W=g.W; const J=JK;
J.txt=e=>!e?'':[...e.childNodes].map(n=>n.nodeType===3?n.textContent:n.nodeType===1&&getComputedStyle(n).display!=='none'?J.txt(n)+(/^(P|DIV|BUTTON|H\d|LI)$/.test(n.tagName)?'／':' '):'').join('').replace(/\s+/g,' ').replace(/(／\s*)+/g,'／').trim();
J.log=(k,s)=>{ if(s&&J.last[k]!==s)J.L.push([+J.t.toFixed(0),k,s]); J.last[k]=s; };
J.rec=()=>{ const q=i=>document.getElementById(i),on=e=>e&&/\bon\b/.test(e.className); for(const k of ['tip','area','got','use','use2','big','boss']){const e=q(k);J.log(k,on(e)?J.txt(k==='boss'?q('bname'):e):'')} const E=q('eiga'); J.log('字幕',E?[...E.querySelectorAll('p')].filter(p=>p.textContent&&(p.className||p.style.opacity!=='0')).map(p=>p.textContent).join('／'):''); const m=q('menu'); J.log('板',on(m)||g.mode==='rest'?J.txt(m):''); };
J.step=async(n,dt=1/20)=>{ for(let i=0;i<n;i++){ g.step(dt); J.t+=dt; J.rec(); if(++J.ura%40===0){KARA=1;RF.call(g.R,g.P.pos,dt);await nap(2)} else if(J.ura%8===0)await nap(0); } };
const t=document.getElementById('title'); J.log('題名',J.txt(t)); J.L.push([0,'題名の釦',[...document.querySelectorAll('#title button,#title .k')].filter(e=>getComputedStyle(e).display!=='none').map(e=>e.textContent).join('／')]);
const r=await HAJIME();for(let i=0;i<300&&!g.EG.on;i++){g.step(1/60);await nap(20)} let c=0; while(g.EG.on&&c++<4000)await J.step(1); return JSON.stringify([J.t,g.mode,J.L]);
