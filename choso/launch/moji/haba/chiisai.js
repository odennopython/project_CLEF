// 小さな面：札・知らせ・主の名・土地の名・字幕・手もとの札
const g=__g,A=g.arms9,D=A.DATA,W=g.W,out=[],R=(k,s,L)=>{for(const e of L)out.push([k,s.slice(0,34),...e].join(' | '))};const q=i=>document.getElementById(i),de=(t,c,p,s)=>{const e=document.createElement(t);if(c)e.className=c;if(s)e.textContent=s;p.append(e);return e};document.body.classList.add('playing');
const S0=document.createElement('style');S0.textContent='.NOW *,.NOW{transition:none!important;animation:none!important}#tip.on,#got.on,#use.on,#big.on,#boss.on,#area.on{opacity:1!important}';document.head.append(S0);document.body.classList.add('NOW');
const TX=window.TX9;
// 札：全部の品
let c=q('got');if(!c){c=de('div','',document.body);c.id='got'}const fu=(n,s,l,img)=>{c.innerHTML='';const p=de('div','gi',c);if(img)de('img','',p).src='data:,';else p.innerHTML='<svg viewBox="0 0 48 48"></svg>';const x=de('div','gx',c);de('b','',x,n);if(s)de('i','',x,s);if(l)de('span','',x,l);c.className='on'};
for(const [i,w] of Object.entries(D.weapon)){fu(w.name,D.class[w.class].name,TX.trait[i]??'',1);R('札',w.name,MIRU9(c));if(['bLo','bPa','bMap','bFl','echo','hpb'].some(b=>MO(c,q(b))))out.push('札と釦 | '+w.name)}
for(const [i,w] of Object.entries(D.charm)){fu(w.name,'お守り',(w.text??'').replace(/\n/g,'　').replace(/[|！]/g,' '));R('札c',w.name,MIRU9(c));if(['bLo','bPa'].some(b=>MO(c,q(b))))out.push('札と釦 | '+w.name)}
for(const s of W.sites)for(const d of s.items??[])if(d.text||d.name){fu(d.name??'名残','',(d.text??'').split('\n')[0]);R('札i',d.name??d.id,MIRU9(c))}c.className='';
// 知らせ
const t=q('tip');for(const s of TX.tip)for(const k of ['on sita','on']){t.className=k;t.textContent=s;R('知'+(k==='on'?'上':'下'),s,MIRU9(t));if(k!=='on')for(const b of ['bAt','bRo','bFl','bLo','bPa','bMap','hpb','stb','echo'])if(MO(t,q(b)))out.push(['知下と釦',s.slice(0,40),b].join(' | '))}t.className='';
q('boss').className='on';for(const s of TX.nushi){q('bname').textContent=s;R('主',s,MIRU9(q('bname'),{gyou:1}));for(const b of ['bRo','bFl'])if(MO(q('bname'),q(b)))out.push('主と釦 | '+s+' | '+b)}q('boss').className='';
q('area').className='on';for(const s of TX.tochi){q('area').textContent=s;R('土地',s,MIRU9(q('area'),{gyou:1}))}q('area').className='';
for(const s of TX.nushi){q('big').innerHTML='<b class="hitoji"></b><i></i>';q('big').lastChild.textContent=s;q('big').className='on';R('大',s,MIRU9(q('big'),{gyou:1}))}q('big').className='';q('big').innerHTML='';
{if(![...document.querySelectorAll('style')].some(s=>/#eiga p/.test(s.textContent)))de('style','',document.head).textContent=TX.eigaCss;const E=g.EG;E._css?.();const e=de('div','',document.body);e.id='eiga';e.style.cssText='position:fixed;inset:0;--f:36px';const st=[...document.querySelectorAll('style')].some(s=>/#eiga p/.test(s.textContent));out.push('字幕の式 '+st);if(!st)de('style','',document.head).textContent=TX.eigaCss;const p=de('p','',e);for(const s of TX.eiga){p.textContent=s;p.style.opacity=1;R('字幕',s,MIRU9(p,{gyou:1}))}e.remove()}
for(const id of ['use','use2'])for(const s of TX.use){const u=q(id);u.className='on';u.textContent=s;R('手札 '+id,s,MIRU9(u,{gyou:1}))}q('use').className=q('use2').className='';
return out.length+'\n'+[...new Set(out)].join('\n');
