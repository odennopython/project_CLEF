// 目覚めの最初の8コマで、頭が寝た高さ（0.35m 以下）に在るか。前は 1.5m の立ち姿から0.25秒かけて寝ていた（始めの一瞬は遊び手が必ず見る）
process.env.HONMONO='1';process.env.HONPEN ??= new URL('../game', import.meta.url).pathname;console.error=console.warn=()=>{};
const {boot}=await import('./honpen_sekai.mjs');const g=await boot({}),{P,W}=g;const M=P.c;

for(let i=0;i<30;i++)g.step(1/60);const h=()=>{P.body.root?.updateMatrixWorld?.(true);const b=P.body.b,n=b.head?'head':b.neck?'neck':b.chest?'chest':Object.keys(b)[0];const v=P.body.wp(n,new g.THREE.Vector3());return n+(v.y-P.pos.y).toFixed(2)};console.log('立ち',h());
const T=process.argv[2]!=='mae';P.play('wake');P.st&&0;if(T)P.kiri=1;const o=[];for(let i=0;i<8;i++){g.step(1/60);o.push(h())}console.log(P.cn,o.join(' '));const NG = o.filter(s => +s.replace(/[^0-9.]/g, '') > .35).length; console.log(NG ? `違反 ${NG} 件：目覚めに立ち姿が見える` : '合格'); process.exit(NG ? 1 : 0);
