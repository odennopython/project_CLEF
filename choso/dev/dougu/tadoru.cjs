// 記憶の写し（tsukamu.cjs が書く heap.json）から、体の形を掴んでいる道を数える
const fs=require('fs'),J=JSON.parse(fs.readFileSync('/home/user/w/heap.json','utf8')),m=J.snapshot.meta,NF=m.node_fields.length,EF=m.edge_fields.length,N=J.nodes,E=J.edges,S=J.strings,nt=m.node_types[0],et=m.edge_types[0],iN=m.node_fields.indexOf('name'),iT=m.node_fields.indexOf('type'),iE=m.node_fields.indexOf('edge_count'),iS=m.node_fields.indexOf('self_size'),n=N.length/NF;
// 根から幅優先で親を決める（弱い参照は通らない）
const st=new Uint32Array(n+1);for(let i=0,e=0;i<n;i++){st[i]=e;e+=N[i*NF+iE];st[i+1]=e}
const par=new Int32Array(n).fill(-1),pe=new Int32Array(n);let q=[0];par[0]=0;while(q.length){const r=[];for(const i of q)for(let e=st[i];e<st[i+1];e++){const t=et[E[e*EF]];if(t==='weak')continue;const nm=E[e*EF+1];if(t==='internal'&&/WeakMap|weak/i.test(S[nm]??''))continue;const j=E[e*EF+2]/NF;if(par[j]<0){par[j]=i;pe[j]=e;r.push(j)}}q=r}
const name=i=>S[N[i*NF+iN]].slice(0,40),en=e=>{const t=et[E[e*EF]],v=E[e*EF+1];return t==='element'||t==='hidden'?'['+v+']':S[v].slice(0,30)};
// BufferGeometry のうち、attributes に skinIndex を持つ物
const M=new Map();let c=0;for(let i=0;i<n;i++){if(name(i)!=='BufferGeometry'||nt[N[i*NF+iT]]!=='object')continue;let a=-1;for(let e=st[i];e<st[i+1];e++)if(en(e)==='attributes')a=E[e*EF+2]/NF;if(a<0)continue;let sk=0;for(let e=st[a];e<st[a+1];e++)if(en(e)==='skinIndex')sk=1;if(!sk)continue;c++;let p=[],k=i;for(let d=0;d<14&&k;d++){p.push(en(pe[k]).replace(/\d{2,}/,'#')+'<'+name(par[k]));k=par[k]}const s=p.join(' ');const x=M.get(s)??0;M.set(s,x+1)}
console.log(c);for(const [k,v] of [...M].sort((a,b)=>b[1]-a[1]).slice(0,16))console.log(v,k);
