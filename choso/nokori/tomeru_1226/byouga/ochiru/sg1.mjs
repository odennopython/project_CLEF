process.env.HONPEN='/tmp/claude-0/s/678062605581/scratchpad/omoi/hm';
const { THREE, F, MF, ctx, P, W, R, clock, hook, near, angTo } = await import('/home/user/project_CLEF/choso/tools/foe_rig.mjs');
const cl={}, hurt={}; let H=0,O=0; const dt=1/60; ctx.startFight=f=>{f.sleep=0}; ctx.after??=(t,f)=>f(); 
hook.hurt=(dm,ps)=>{ if(dm){H+=dm; hurt[f.cn]=(hurt[f.cn]??0)+1; hits.push([f.cn,Math.round(dm)]);} return 1; }; const hits=[];
const f=F.FOES.boss_saigo.make(ctx,{k:'boss_saigo',x:0,z:0,a:0}); f.arena={x:0,z:0,w:12.6,l:33,y:0,pool:1}; ctx.foes.push(f); P.pos.set(0,0,8);
let last='',bad=0; for(let t=0;t<240;t+=dt){ clock.T+=dt; if(t>90&&f.phase===1) f.hp=f.max*.5; const a=t*.35; if(t%12<6) P.pos.set(Math.sin(a)*3,0,Math.cos(a)*3); else P.pos.set(Math.sin(a)*9,0,Math.cos(a)*16);
 F.FOES.boss_saigo.ai(f,dt,ctx); F.update?.(dt,ctx); if(f.cn!==last){ last=f.cn; cl[last]=(cl[last]??0)+1; } if(f.open)O+=dt; if(![f.pos.x,f.pos.y,f.pos.z,f.face].every(isFinite)||Math.abs(f.pos.x)>13||Math.abs(f.pos.z)>33.5)bad++; }
console.log(JSON.stringify(cl),'\n被弾',JSON.stringify(hurt),'総',H|0,'隙秒',O.toFixed(1),'壊れ',bad); console.log(hits.slice(0,12).join(' ')); process.exit(0);
