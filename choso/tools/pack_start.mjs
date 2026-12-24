// 始まりに要る物だけの一包みを作る
//   node tools/pack_start.mjs <game> <記録.json>　…… 何を入れるかを決め直す：assets/start.json（一覧。数KB。これだけを記録に残す）を書き、包みも作る
//   node tools/pack_start.mjs <公開の写し>　　　　 …… 一覧どおりに、いまの中身で詰め直す（release.sh が毎回呼ぶ。だから包みの中身は古くならない）
//   記録.json は tools/hakaru.cjs の出力（題名までに頼まれた物の順番）。どの部品が要るかは、本編の決まり（world.js の _stage0）で走らせた結果そのもの。始まりの場所の部品や質感を替えたら記録し直す（忘れても動く。包みに無い物は、一つずつ取り寄せるだけ）
//   assets/start_a.pack … 変わりにくい物（主人公・動き・絵・部品・武具）　start_b.pack … 変わりやすい物（世界の配置と地形）
import fs from 'node:fs';import path from 'node:path';import zlib from 'node:zlib';
const [,,game,rec]=process.argv,LST=path.join(game,'assets/start.json'),A=[],B=[];
if(rec&&!rec.startsWith('--')){const m=JSON.parse(fs.readFileSync(rec)),seen=new Set(),a=[],b=[],NO=/world\/hlod|chars\/(horse|quad|soldier)|\/audio\/|texpack\.wasm|assets\/tex\/(?!h\/)|start[_.]/;   // 題名の後でよい物
for(const q of m.R.sort((x,y)=>x.t0-y.t0)){let k=q.u.replace(/^\//,'');if(k==='assets/env.bin'&&fs.existsSync(path.join(game,'assets/env2.bin')))k='assets/env2.bin';if(!k.startsWith('assets/')||seen.has(k)||NO.test(k)||!fs.existsSync(path.join(game,k)))continue;seen.add(k);(/assets\/(world\/(?!k\/)|world\/k\.json|kit\.json)/.test(k)?b:a).push(k);}
fs.rmSync(LST,{force:true});fs.writeFileSync(LST,JSON.stringify({a,b}));}
const T=JSON.parse(fs.readFileSync(LST));for(const[L,O]of[[T.a,A],[T.b,B]])for(const k of L){const f=path.join(game,k);if(!fs.existsSync(f)){console.warn('一覧に在るが、もう無い（飛ばす）',k);continue;}const b=fs.readFileSync(f);let c=b,z=0;if(!/\.webp$/.test(k)){const d=zlib.deflateRawSync(b,{level:9});if(d.length<b.length*.97){c=d;z=1;}}O.push([k,c,z,b.length]);}
const wr=(n,L)=>{let o=0;const T=JSON.stringify(L.map(([k,c,z])=>{const r=[k,o,c.length,z];o+=c.length;return r;})),t=Buffer.from(T),h=Buffer.alloc(8);h.write('CHP1');h.writeUInt32LE(t.length,4);const b=Buffer.concat([h,t,...L.map(q=>q[1])]),f=path.join(game,'assets',n);fs.rmSync(f,{force:true});fs.writeFileSync(f,b);const S={};for(const[k,c]of L){const d=k.split('/').slice(1,-1).join('/')||'.';(S[d]??=[0,0])[0]++;S[d][1]+=c.length;}console.log(n,L.length+'個',(b.length/1e6).toFixed(2)+'MB',Object.entries(S).sort((a,b)=>b[1][1]-a[1][1]).map(([d,[c,s]])=>`${d} ${c}個 ${(s/1e6).toFixed(2)}`).join('　'));};
wr('start_a.pack',A);wr('start_b.pack',B);
if(process.argv.includes('--naka'))for(const[k,c,z,r]of[...A,...B].sort((a,b)=>b[1].length-a[1].length).slice(0,25))console.log((c.length/1e3|0)+'KB',z?'（元 '+(r/1e3|0)+'KB）':'',k);
