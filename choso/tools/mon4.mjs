// だめな門の、内外 1.5m と足もとの、立てる床を全部並べ、両側が揃う高さを探す
import fs from 'node:fs';import { boot } from './honpen_sekai.mjs';console.error=console.warn=()=>{};const g=await boot(),{W,P}=g,I=g.idx;const L=fs.readFileSync(new URL('../../saikai/mon3.txt',import.meta.url),'utf8').split('\n').filter(l=>/×/.test(l)).map(l=>l.split(' ')[0]);
for(const id of L){const G=I.gates.find(q=>q.id===id);W.fit(G.x,G.z);const s=Math.sin(G.a),c=Math.cos(G.a),fl=d=>{const S=new Set();for(let y=7;y>=-7;y-=.4){const h=W.ground(G.x+s*d,G.z+c*d,G.y+y)-G.y;if(Math.abs(h)<=14)S.add(+h.toFixed(1));}return[...S].sort((a,b)=>b-a);};const o=fl(1.5),m=fl(0),n=fl(-1.5);let b=null;for(const p of o)for(const q of n){const d=Math.abs(p-q),y=Math.max(p,q);const v=d+Math.abs(y)*.1;if(!b||v<b[0])b=[v,p,q];}
 const T=I.sites.find(t=>t.id===G.site);console.log(id,'外',o.join(','),'｜真下',m.join(','),'｜内',n.join(','),'｜揃う 外',b[1],'内',b[2],'　3m先 外',fl(3)[0],'内',fl(-3)[0],'5m先 外',fl(5)[0],'内',fl(-5)[0]);}
process.exit(0)
