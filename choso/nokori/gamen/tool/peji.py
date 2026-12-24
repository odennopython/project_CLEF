# 部品だけの頁を作る：新しい index.html の CSS と骨を、画の写しの上に置く。前の物も同じ場面で作れる（mae）
import re,sys
def page(src,out,base,old):
    s=open(src,encoding='utf-8').read(); css=s[s.index('<style>'):s.index('</style>')].replace('assets/ui/',base+'assets/ui/'); body=s[s.index('<body>')+6:s.index('<script>try{')]; body=re.sub(r'<canvas id="c"></canvas>','<img id="c">',body)
    g=open(src.replace('index.html','js/gear.js'),encoding='utf-8').read(); gc=g[g.index("textContent = `")+15:g.index("`; }",g.index("textContent = `"))].replace('assets/ui/',base+'assets/ui/')
    ic=lambda i:re.search(r"button\('"+i+r"', '[^']*', '([^']*)'",g).group(1)
    vb='0 0 24 24' if old else '0 0 48 48'
    F=''.join(f'@font-face{{font-family:"Hiragino Mincho ProN";font-weight:{w};src:url(/font_dl/noto/files/noto-serif-jp-{k}-{w}-normal.woff2){u}}}' for w,k,u in [(400,'japanese',';unicode-range:U+A0-FFFF'),(600,'japanese',';unicode-range:U+A0-FFFF'),(400,'latin',';unicode-range:U+20-7E')])
    js='''
const $=i=>document.getElementById(i),B=document.body,OLD=%s;const mk=(id,p,x)=>{const b=document.createElement('button');b.className='k';b.id=id;b.innerHTML=(x||'')+'<svg viewBox="%s"><path d="'+p+'"/></svg>';$('bMap').before(b)};mk('bSk','%s',OLD?'':'<i class="m"><i></i></i>');mk('bGe','%s');
if(!OLD)document.querySelectorAll('.k').forEach(b=>b.insertAdjacentHTML('beforeend','<i class="w"></i>'));
const st=document.createElement('style');st.textContent=`*,*:before,*:after{transition-duration:0s!important;transition-delay:0s!important}`;document.head.append(st);$('load').remove();$('fade').remove();
const W=(e,w)=>{if(!e)return;if(OLD)e.style.width=w+'%%';else e.style.transform=`translateX(${w-100}%%)`};
const FO=OLD?[$('foe')]:[$('foe'),$('foe').cloneNode(true)];if(FO[1])$('foe').after(FO[1]);
const freeze=()=>document.getAnimations().forEach(a=>{const t=a.effect.getComputedTiming();a.pause();a.currentTime=isFinite(t.endTime)?window.__t??(t.delay+t.activeDuration*.45):t.delay+t.duration*.35});
window.__go=n=>{const[k,bg,nt]=n.split('-');document.getElementById('nt')?.remove();document.documentElement.style.setProperty('--k',/L/.test(nt)?1.4:1);document.documentElement.style.setProperty('--tz',/L/.test(nt)?1.5:1);if(nt=='n'){const e=document.createElement('style');e.id='nt';e.textContent='#echo,#wn span,#use,#use2,#tip,#area,#bname,#got *{color:transparent!important}';document.head.append(e);setTimeout(()=>{const o=[];for(const i of ['echo','wn','use','use2','tip','area','bname','got']){const e=$(i);if(!e||+getComputedStyle(e).opacity<.5&&i!='bname')continue;const t=document.createTreeWalker(e,4);while(t.nextNode()){const g=document.createRange();g.selectNodeContents(t.currentNode);for(const r of g.getClientRects())if(r.width>4&&r.top>=0)o.push([i,...[r.x,r.y,r.width,r.height].map(Math.round)])}}console.log('RECT',n,JSON.stringify(o))},30)}B.className='playing ui';window.__t=undefined;B.classList.toggle('mirror',/m/.test(nt||''));$('c').src=bg=='shiro'?'/ga/bg_shiro.png':'/ga/'+(BG[bg]??BG.d);document.querySelectorAll('.on,.dn,.off,.no,.op,.cue,.wt,.up').forEach(e=>{e.classList.remove('on','dn','off','op','cue','wt','up');if(e.id!='bHo')e.classList.remove('no')});$('bHo').classList.add('no');$('got')?.remove();
 $('hpb').style.width=OLD?'min(46vw,190px)':'min(calc(var(--vw)*46),190px)';W($('hp'),100);W($('hpb').querySelector('u'),100);W($('st'),100);$('echo').textContent='1,240';$('fl').textContent='4';$('bFl').style.setProperty('--f',1);$('bSk').style.setProperty('--m',1);
 const hurt=(a,b,c)=>{W($('hp'),a);W($('hpb').querySelector('u'),b);W($('st'),c)};const at=(e,x,y)=>e.style.transform=`translate(${x}px,${y}px)`;
 const foe=(i,x,y,w,u)=>{const f=FO[i];if(!f)return;at(f,x,y);f.className=OLD?'on':'fo on'+(i?'':' lk');const s=f.firstElementChild;W(s.querySelector('u'),u);W(s.querySelector('div'),w)};
 const lock=(x,y,op)=>{at($('lock'),x,y);$('lock').className=op?'on op':'on';B.classList.add('lk')};
 if(k=='calm'){B.classList.add('calm');}
 if(k=='wait'){}
 if(k=='fight'){hurt(41,58,46);$('fl').textContent='3';$('bFl').style.setProperty('--f',.75);$('bSk').style.setProperty('--m',.45);$('bSk').classList.add('off');foe(0,438,96,45,66);foe(1,560,132,80,80);lock(438,170);at($('wn'),438,96);$('wn').className='on';$('wn').firstChild.textContent='戸を打つもの';at($('stick'),150,270);$('stick').className='on';$('knob').style.transform='translate(20px,-34px)';}
 if(k=='osu'){hurt(41,41,30);foe(0,438,96,20,45);lock(438,170,1);$('bAt').classList.add('dn');$('bRo').classList.add('wt');$('echo').dataset.n='+120';$('echo').classList.add('up');at($('stick'),150,270);$('stick').className='on run';$('knob').style.transform='translate(40px,-80px)';}
 if(k=='boss'){hurt(58,72,60);$('bname').textContent='鐘守のオルドレク';$('boss').className='on';W($('bhp'),62);W($('boss').querySelector('u'),71);lock(406,214,1);window.__t=1e4}
 if(k=='use'){B.classList.add('calm');$('use').textContent='跪く';$('use').className='on';if(!OLD)$('use').style.minWidth='calc(9.9em + 74px)';$('use2').textContent='鐘を打つ　潮満ちる';$('use2').className='on dn'}
 if(k=='item'){B.classList.add('calm');const c=document.createElement('div');c.id='got';c.style.setProperty('--gc','#e0bd76');c.innerHTML='<div class="gi"><img src="/hon/assets/arsenal/i/'+IT+'.webp"></div><div class="gx"><b>潮枯れの鉤槍</b><i>槍　'+'よろけた相手へ、深く刺さる</i>'+(OLD?'<span>浜の者が、流れ着いた物を引き寄せるのに使った。先は人の手の形に似ている。</span>':'')+'</div>';B.append(c);c.className='on';$('use').textContent='持つ';$('use').className='on'}
 if(k=='area'){B.classList.add('calm');$('area').textContent='白塩の辺';$('area').className='on';window.__t=2600}
 if(k=='tip'){B.classList.add('calm');$('tip').textContent='六つの地に、葬られぬ主がいる\\n鐘を渡り、六人を葬れ';$('tip').className='on'}
 for(const e of [$('st'),$('hp')])e.getAnimations().forEach(a=>a.finish());freeze();return $('c').decode().catch(()=>{})};window.__steps=(new URLSearchParams(location.search).get('s')||STEPS).split(',');
'''%('true' if old else 'false',vb,ic('bSk'),ic('bGe'))
    open(out,'w',encoding='utf-8').write('<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8">'+css+gc+F+':root{--sl:59px!important;--sr:59px!important;--sb:21px!important;--st:0px!important}</style></head><body>'+body+'<script>const BG='+BGS+',STEPS="'+STEPS+'",IT="'+IT+'";'+js+'</script></body></html>')
import os,json
BGS=json.dumps({'d':'bg_d.jpg','teki':'bg_teki.jpg','nushi':'bg_nushi.jpg','hama':'bg_hama.jpg','kane':'bg_kane.jpg','fune':'bg_fune.jpg','hiru':'bg_hiru.jpg'}); STEPS=sys.argv[1]; IT=sorted(f for f in os.listdir('/home/user/project_CLEF/choso/game/assets/arsenal/i') if f.endswith('.webp'))[int(sys.argv[2]) if len(sys.argv)>2 else 5][:-5]
page('moto14/index.html','p_mae.html','/hon/',True); page('game/index.html','p_ato.html','/game/',False)
