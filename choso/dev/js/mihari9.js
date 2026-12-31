// 止まりの見張り（docs/94 §31）。画面側の一本の糸が止まると、画面側の時計では気づけない。別の糸（Worker）が毎秒の合図を待ち、5 秒来なければ、最後の合図の中身を端末に書く。
//  戻って来たら何秒だったかを知らせ、戻らないまま頁が消えたら、次に開いた時に読む。通信はしない
const KATA = 'choso-mihari', URA = `let L=0,S='',on=0,ok=0,m0=0,db;const DB=()=>db??=new Promise((y,n)=>{const r=indexedDB.open('${KATA}',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)}),kaku=async v=>{try{const t=(await DB()).transaction('k','readwrite');t.objectStore('k').put(v,'tomari')}catch{}};
onmessage=({data:d})=>{const t=Date.now();if(ok&&d.on){postMessage({byou:Math.round((t-L)/1000),s:S});kaku(null);ok=0}else if(ok){kaku(null);ok=0}L=t;on=d.on;if(d.s)S=d.s};
setInterval(()=>{const t=Date.now(),tonda=t-m0>3000;m0=t;if(tonda){L=t;return}/* 頁ごと眠っていた間は数えない */if(on&&!ok&&t-L>5000){ok=1;kaku({t:L,s:S})}},1000);`;
let w = null, omo = { n: '', ms: 0 };
/** 仕事の長さを覚える（合図から合図の間で、一番長かった物の名） */
export const naga = (n, ms) => { if (ms > omo.ms) omo = { n, ms }; };
/** 始める。ima()：いま何をしているか（短い文）。tomatta(文)：止まりから戻った時 */
export function mihari(ima, tomatta) {
  if (w || !globalThis.Worker || !globalThis.indexedDB) return; try { w = new Worker(URL.createObjectURL(new Blob([URA], { type: 'text/javascript' }))); } catch { return; } w.onerror = () => { w = null; };
  w.onmessage = ({ data: d }) => { const o = omo; omo = { n: '', ms: 0 }; tomatta(`画が${d.byou}秒止まった（${d.s}${o.ms > 1000 ? `　長い仕事 ${o.n} ${(o.ms / 1000).toFixed(1)}秒` : ''}）`); };
  const f = () => { if (!w) return; if (document.hidden) { w.postMessage({ on: 0 }); return; } w.postMessage({ on: 1, s: ima() }); if (omo.ms < 1000) omo = { n: '', ms: 0 }; }; f(); setInterval(f, 1000); document.addEventListener('visibilitychange', f); addEventListener('pagehide', () => w?.postMessage({ on: 0 }));
}
/** 前に開いていた時、止まったまま消えたか。読んだら消す */
export const mae9 = () => new Promise(ok => { try { const r = indexedDB.open(KATA, 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onerror = () => ok(null); r.onsuccess = () => { try { const T = r.result.transaction('k', 'readwrite').objectStore('k'), g = T.get('tomari'); g.onsuccess = () => { ok(g.result ?? null); T.delete('tomari'); }; g.onerror = () => ok(null); } catch { ok(null); } }; } catch { ok(null); } });
