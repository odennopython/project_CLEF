// 試作の島の配置を design/regions/shima.json へ書き出す（一度だけ使う変換）
import fs from 'fs'; const G='/home/user/project_CLEF/choso/game/', src=fs.readFileSync(G+'js/world.js','utf8');
const T=fs.readFileSync(G+'assets/terrain.bin'),buf=T.buffer.slice(T.byteOffset,T.byteOffset+T.length),N=513,H0=256; const u=new Uint16Array(buf,0,N*N),h=new Float32Array(N*N);for(let i=0;i<u.length;i++)h[i]=u[i]/65535*48-12; const path=new Uint8Array(buf,N*N*2,N*N);
class V{set(x,y,z){this.x=x;this.y=y;this.z=z;return this}normalize(){const l=Math.hypot(this.x,this.y,this.z);this.x/=l;this.y/=l;this.z/=l;return this}}
const body=src.slice(src.indexOf('  _build() {')+12,src.indexOf('    // 鐘\n')).replace(/this\.hulk = .*?\n/,'\n'); const puts=[];
const w={h,path,col:[],plat:[],raw:null,normal:null,put(n,l,o={}){puts.push([n,l.map(p=>({...p})),o])}};
const cls=src.match(/raw\(x, z\) \{.*?\n/)[0].trim(), nor=src.match(/normal\(x, z, o\) \{.*?\n/)[0].trim();
const mk=new Function('N','H0','THREE','ARENA_Y','w',`Object.assign(w,{${cls},${nor}}); (function(){${body.slice(0,body.lastIndexOf('}')<0?undefined:undefined)}}).call(w)`.replace('(function(){','(function(){'));
mk(N,H0,{Vector3:V},22,w);
console.log(puts.map(p=>p[0]+':'+p[1].length).join(' '));
const O=[-1150,1960],r2=v=>Math.round(v*1000)/1000;
const site=(id,name,kind,x,z,r,o={})=>({id:'shima_'+id,name,kind,x:x+O[0],z:z+O[1],r,level:1,...o,build:[]});
const S={beach:site('beach','漂着の浜','bell',3,205,34,{hook:'最初の一歩から大聖堂が見える',bell:{id:'shima_0',x:.4,z:-1.5,a:-.35,name:'漂着の鐘'}}),
 flat:site('flat','引き潮の干潟','field',4,122,62,{hook:'倒れた船と、泥に立つ柱',tide:{low:'参道が現れる',high:'参道は沈み、船が浮く'}}),
 village:site('village','忘れ村','field',2,28,50,{hook:'屋根の無い家々と、坂の上の城門'}),
 west:site('west','西の崖道','secret',-58,8,46,{hook:'崖の中腹に引っかかった船',tide:{low:'船は泥の上',high:'船が浮き、崖道へ渡れる'},mech:[{type:'floatship',m:'hulk',x:2.75,z:24.75,a:.66,s:1.28,w:2.5,l:7.9,base:.55,deck:.22,draft:-.1}]}),
 bluff:site('bluff','鐘楼の台地','field',-6,-46,30,{hook:'崩れた城門と、霧の向こうの身廊'}),
 west_bell:site('west_bell','鐘楼の台地','bell',-26,-52,8,{bell:{id:'shima_1',x:0,z:0,a:.9,name:'西の崖の鐘'}}),
 cathedral:site('cathedral','沈鐘の大聖堂','boss',0,-104,46,{hook:'空に残ったアーチの列',landmark:{h:26,from:900},arena:{x:0,z:0,w:12.6,l:33,y:22,pool:1,fog:{x:0,z:35.2,w:3.4}}})};
const F=[[7,140,'axe'],[-9,118,'axe'],[15,108,'spear'],[-2,78,'axe'],[-20,48,'axe'],[-12,31,'spear'],[3,24,'axe'],[9,9,'axe'],[22,3,'spear'],[12,-14,'axe'],[-3,-36,'spear'],[5,-38,'axe'],[-64,4,'spear'],[-38,-40,'axe'],[14,-52,'elite']];
const pick=(x,z)=>{x+=0;let b='flat',d=1e9;for(const k of ['beach','flat','village','west','bluff','cathedral']){const s=S[k],q=Math.hypot(x+O[0]-s.x,z+O[1]-s.z)/s.r;if(q<d)d=q,b=k;}return b;};
for(const [x,z,k] of F){const s=S[pick(x,z)];(s.foes??=[]).push({k,x:r2(x+O[0]-s.x),z:r2(z+O[1]-s.z)});}
S.cathedral.foes=[...(S.cathedral.foes??[]),{k:'boss_oldrek',x:0,z:-18,a:0}];
const item=(k,it,x,z)=>{const s=S[k];(s.items??=[]).push({...it,x:x+O[0]-s.x,z:z+O[1]-s.z});};
item('cathedral',{id:'tower',kind:'echo',value:350,name:'司祭の指輪',text:'残響 350'},25,-96);item('west',{id:'flask',kind:'flask',name:'潮銀の杯',text:'聖水の数が増えた'},-58,-17);item('flat',{id:'wreck',kind:'echo',value:200,name:'沈み銀',text:'残響 200'},26,139);
const scatter=[];const nat=new Set(['rock1','rock2','rock3','tree','cliff','stack']);
for(const [n,L,o] of puts)for(const p of L){if(o.dyn)continue;const e={m:n};if(nat.has(n)){scatter.push([n,r2(p.x+O[0]),r2(p.z+O[1]),r2(p.a??0),r2(p.s??1),r2(p.sink??0),r2(p.rx??0),r2(p.rz??0),...(p.y!==undefined&&n==='cliff'?[r2(p.y)]:[])]);continue;}
 const s=S[pick(p.x,p.z)];Object.assign(e,{x:r2(p.x+O[0]-s.x),z:r2(p.z+O[1]-s.z)});for(const k of ['a','s','rx','rz'])if(p[k])e[k]=r2(p[k]);if(p.y!==undefined&&p.sink===undefined)e.y=r2(p.y-w.raw(s.x-O[0],s.z-O[1]));else if(p.sink)e.sink=p.sink;s.build.push(e);}
const J=Object.values(S);let t='{\n"id":"shima","name":"漂着の島","thesis":"潮を引かせて道を作り、満たして別の道を作る。最初の一時間で世界の約束を全部見せる島",\n"note":"最初の試作の島。局所座標＋(-1150,1960) が世界座標。地面は build_world.py が terrain.bin から埋め込む",\n"paths":[],\n"sites":[\n'+J.map(s=>{const {build,...a}=s;return JSON.stringify(a).slice(0,-1)+',"build":[\n  '+build.map(b=>JSON.stringify(b)).join(',\n  ')+']}';}).join(',\n')+'],\n"scatter":[\n'+scatter.map(s=>JSON.stringify(s)).join(',\n')+']}\n';
JSON.parse(t);fs.writeFileSync('/home/user/project_CLEF/choso/design/regions/shima.json',t);console.log(J.map(s=>s.id+' b'+s.build.length+' f'+(s.foes?.length??0)).join(' '),'scatter',scatter.length,t.length);
