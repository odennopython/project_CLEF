window.NAKA=r=>innerHeight>innerWidth?{x:r.top,y:innerWidth-r.right,w:r.height,h:r.width}:{x:r.left,y:r.top,w:r.width,h:r.height};
window.VWH=()=>innerHeight>innerWidth?[innerHeight,innerWidth]:[innerWidth,innerHeight];
// 根の中の文字ごとに：画の外・隠れる親の外・省略
window.MIRU9=(root,o={})=>{const [W,H]=VWH(),ng=[],w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const s=n.textContent.trim();if(!s)continue;const p=n.parentElement;if(getComputedStyle(p).visibility==='hidden'||p.closest('style'))continue;const g=document.createRange();g.selectNodeContents(n);const L=[...g.getClientRects()].map(NAKA).filter(r=>r.w>0&&r.h>0);if(!L.length)continue;const x0=Math.min(...L.map(r=>r.x)),x1=Math.max(...L.map(r=>r.x+r.w)),y0=Math.min(...L.map(r=>r.y)),y1=Math.max(...L.map(r=>r.y+r.h));let sc=0;
for(let e=p;e&&e!==document.body;e=e.parentElement){const c=getComputedStyle(e),q=NAKA(e.getBoundingClientRect());if(/auto|scroll/.test(c.overflowY)||/auto|scroll/.test(c.overflowX)){sc=1;if(x1>q.x+q.w+1.5||x0<q.x-1.5)ng.push(['横にはみ出し',s,Math.round(Math.max(x1-q.x-q.w,q.x-x0))]);break}if(c.overflowX==='hidden'&&(x1>q.x+q.w+1||x0<q.x-1)){ng.push([c.textOverflow==='ellipsis'?'省略':'切れ',s,Math.round(x1-q.x-q.w)]);break}}
if(x0<4||x1>W-4)ng.push(['画の外(横)',s,Math.round(x0),Math.round(x1)]);if(!sc&&(y0<2||y1>H-2))ng.push(['画の外(縦)',s,Math.round(y0),Math.round(y1)]);
if(o.gyou){const Y=[...new Set(L.map(r=>Math.round(r.y)))].length;if(Y>o.gyou)ng.push([Y+'行',s])}
/* 一字だけの行 */const T=[];for(let i=0;i<n.length;i++){g.setStart(n,i);g.setEnd(n,i+1);const r=g.getClientRects()[0];if(r){const q=NAKA(r),y=Math.round(q.y);(T.at(-1)?.[0]!==undefined&&Math.abs(T.at(-1)[0]-y)<4)?T.at(-1)[1]+=n.data[i]:T.push([y,n.data[i]])}}if(T.length>1){const e=T.at(-1)[1].trim();if(e.length<=1)ng.push(['一字の行',s,e])}
}return ng};
window.KASA=(a,b)=>{const p=NAKA(a.getBoundingClientRect()),q=NAKA(b.getBoundingClientRect());return p.w&&q.w&&p.x<q.x+q.w-1&&q.x<p.x+p.w-1&&p.y<q.y+q.h-1&&q.y<p.y+p.h-1};
window.nap??=ms=>new Promise(o=>setTimeout(o,ms));
window.MO=(a,b)=>{if(!b)return false;const g=document.createRange(),w=document.createTreeWalker(a,4);let n,z=[];while(n=w.nextNode()){g.selectNodeContents(n);z.push(...[...g.getClientRects()].map(NAKA))}const p=NAKA(b.getBoundingClientRect());return p.w>0&&z.some(q=>q.w&&q.x<p.x+p.w&&p.x<q.x+q.w&&q.y<p.y+p.h&&p.y<q.y+q.h)};
