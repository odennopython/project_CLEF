// 先に作った物（load_pack.sh）が、いまの元のファイルから作られたかを見分ける札：assets/load.ver
//   node tools/load_fuda.mjs <game> --kaku   札を書く（load_pack.sh の最後）　　node tools/load_fuda.mjs <game>   確かめる。合わなければ終了コード1（release.sh が公開を止める）
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import zlib from 'node:zlib';
const G=path.resolve(process.argv[2]),A=G+'/assets/',sha=b=>crypto.createHash('sha1').update(b).digest('hex').slice(0,16),rd=f=>fs.readFileSync(f),V=A+'load.ver',bad=[];
const js=f=>rd(G+'/js/'+f).toString(),cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw Error('式の場所が分からない：'+a);return s.slice(i,j);};
// 体の絵（三枚組）と敵の持ち物。half_chars.py と同じ選び方
const BODY=[...fs.readdirSync(A+'chars').filter(f=>f.endsWith('_color.webp')).map(f=>'chars/'+f),'foeprops_color.webp'].sort().flatMap(f=>['color','orm','normal'].map(k=>f.replace('color.webp',k+'.webp')));
// 元：世界・段と溝の式・粗い段の式と、部品の分け方・体の絵・基本部品（後ろに足した粗い段は除く）
const now=()=>{const o={};for(const n of['height','ground','shade','eco','inst','fine','index'])o['world/'+n]=sha(rd(A+'world/'+n+(n==='index'?'.json':'.bin')));o['js/dan']=sha(js('dan.js'));const g=js('geo-worker.js'),e=js('engine.js');o['粗い段の式']=sha(cut(g,'const WIDE','// 粗い段を覚えて')+['THIN','ROCK','SHELL'].map(n=>new RegExp(`const ${n} = /.+?/;`).exec(e)?.[0]).join());for(const f of BODY)o[f]=sha(rd(A+f));const E=JSON.parse(rd(A+'env.json'));let end=0;for(const q of Object.values(E))end=Math.max(end,q.o+q.v*(q.uv?20:16)+q.i*2);o.env=sha(rd(A+'env.bin').subarray(0,end));return o;};
// 作った物：在るか、中身が変わっていないか
const made=()=>{const L=['env2.bin','world/lo.bin','world/dan.bin','world/inst2.bin',...[0,1,2,3,4,5,6,7].flatMap(j=>[0,1,2,3,4,5,6,7].map(i=>`world/q/${j}_${i}.bin`)),...BODY.map(f=>'chars/h/'+path.basename(f))];return sha(L.map(f=>fs.existsSync(A+f)?sha(rd(A+f)):(bad.push('無い '+f),'')).join());};
const k=JSON.parse(rd(A+'world/k.json')),no=Object.keys(k).filter(n=>fs.existsSync(`${A}world/k/${n}.bin`)&&!k[n].l);if(no.length)bad.push(`粗い段の無い部品 ${no.length}個（${no.slice(0,4).join('・')}…）`);
for(const n of Object.keys(k)){const m=k[n],f=`${A}world/k/${n}.bin`;if(!m.l||!fs.existsSync(f))continue;const want=m.v*(10+(m.uv?4:0))+m.i*2+[...m.l,m.r??0].reduce((a,b)=>a+b,0)*2;if(zlib.inflateRawSync(rd(f)).length!==want)bad.push('部品の長さが k.json と違う '+n);}
const o=now(),mk=made();if(process.argv.includes('--kaku')){if(bad.length){console.error('札を書けない：',bad.slice(0,8).join(' ／ '));process.exit(1);}fs.rmSync(V,{force:true});fs.writeFileSync(V,JSON.stringify({moto:o,made:mk},null,1));console.log('札を書いた',V);process.exit(0);}
if(!fs.existsSync(V))bad.push('札（assets/load.ver）が無い');else{const v=JSON.parse(rd(V));for(const n in o)if(v.moto[n]!==o[n])bad.push('元が変わった '+n);if(v.made!==mk)bad.push('作った物が、札を書いた時と違う');}
if(bad.length){console.error('★先に作った物が古い。tools/load_pack.sh <game> を回してから公開する\n  '+bad.slice(0,12).join('\n  '));process.exit(1);}console.log('先に作った物の札：合っている');
