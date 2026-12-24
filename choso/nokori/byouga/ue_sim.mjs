// adapt を取り出して、作り物の端末で回す。描く時間 = 固定 + 画素あたり×大きさ²
import fs from 'fs';const s=fs.readFileSync(process.argv[2],'utf8'),i=s.indexOf('  adapt(ms) {'),e=s.indexOf('\n  }\n',i),src=s.slice(i,e+4);
const mk=new Function('LITE','performance',`return class { ${src} }`)(false,{now:()=>0});
const run=(名,fix,k,heat)=>{const R=new mk();Object.assign(R,{scale:1,half:0,tier:2,w:852,dpr:2,oW:2556,pref:0});let ch=0,log=[];R.setScale=v=>{if(Math.abs(v-R.scale)>.001)ch++;R.scale=v};let t=0,slow=0,n=0,last='';while(t<30*60e3){const h=heat?heat(t/60e3):1,g=(fix+k*R.scale**2)*h*(.93+.14*Math.random()),v=R.half?33.33:16.67,ms=Math.max(v,Math.ceil(g/16.67)*16.67);if(ms>v+1)slow++;n++;t+=ms;R.adapt(ms);const q=`${(R.scale*2).toFixed(2)}倍/${R.half?30:60}`;if(q!==last){log.push((t/60e3).toFixed(1)+'分 '+q);last=q}}console.log(名,'｜替わり',log.length-1,'回｜遅れたコマ',(100*slow/n).toFixed(2)+'%｜',log.slice(0,14).join(' → '),log.length>14?'…':'')};
run('余裕たっぷり（2倍で6ms）',2,4);run('少し余裕（2倍で10ms）',3,7);run('ちょうど（2倍で14ms）',4,10);run('30枚の端末（2倍で20ms）',5,15);run('重い（2倍で30ms）',6,24);
run('余裕あり→5分から熱で1.6倍→15分で戻る',2,4,m=>m<5?1:m<15?1.6:1);run('余裕あり→5分から熱で3倍のまま',2,4,m=>m<5?1:3);
