// 門の幅の内側と外側 1.5m に、立てる床が門の足もと ±0.6m で在るか
import { boot } from './honpen_sekai.mjs';console.error=console.warn=()=>{};const g=await boot(),{W,P}=g,I=g.idx;let ng=0;
for(const G of I.gates){W.fit(G.x,G.z);const s=Math.sin(G.a),c=Math.cos(G.a),w=G.w??3,R={};for(const [n,d] of [['外',1.5],['内',-1.5]]){R[n]=[-.3,0,.3].map(k=>{const x=G.x+s*d+c*k*w,z=G.z+c*d-s*k*w;return[+(W.raw(x,z)-G.y).toFixed(1),+(W.ground(x,z,G.y+.6)-G.y).toFixed(1)]});}
 const ok=n=>R[n].some(([r,f])=>Math.abs(f)<=.6&&r<=.6);const o=ok('外'),i=ok('内');if(!o||!i){ng++;console.log(G.id,G.open,G.leaf?'一枚戸':'','外',o?'○':'× '+R['外'].map(q=>q.join('/')).join(' '),'内',i?'○':'× '+R['内'].map(q=>q.join('/')).join(' '));}}
console.log('門',I.gates.length,'だめ',ng);process.exit(0)
