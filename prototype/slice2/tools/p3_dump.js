// P3（docs/129）：画面に見えている文字を、置き場（上から順）と一緒に抜き出す。撮る道具（off125_shots・k2_shots・forge123_shots）が TXT=1 の時に呼ぶ。
//   見えている＝幅と高さがあり、visibility・display・opacity（親まで）で消えていない。画面の外（縦にはみ出た分）も、送れば見える物として残す（out: 1）。
//   返す物：[{ t: 文字, y, x, h: 字の大きさ px, cls: 一番近い class の鎖 }]
const fs = require('fs'), path = require('path');
async function dumpText(p) {
  return p.evaluate(() => {
    const out = [], W = innerWidth, H = innerHeight;
    const op = (el) => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= +cs.opacity; } return o; };
    const cls = (el) => { const a = []; for (let e = el; e && e.nodeType === 1 && a.length < 3; e = e.parentElement) if (e.className && typeof e.className === 'string') a.push(e.tagName.toLowerCase() + '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.')); return a.join(' < '); };
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const t = n.textContent.replace(/\s+/g, ' ').trim(); if (!t) continue;
      const el = n.parentElement; if (!el || el.closest('script,style,#stats,#err,.dev-panel,#dev')) continue;
      const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); if (b.width < 1 || b.height < 1) continue;
      if (b.right < 0 || b.left > W) continue;
      const o = op(el); if (o < 0.05) continue;
      out.push({ t, y: Math.round(b.top), x: Math.round(b.left), h: parseFloat(getComputedStyle(el).fontSize), o: +o.toFixed(2), out: b.top > H || b.bottom < 0 ? 1 : 0, cls: cls(el) });
    }
    out.sort((a, b) => a.y - b.y || a.x - b.x); return out;
  });
}
// 押せる物の大きさ（Apple HIG 44×44pt）：見えている button・a・[role=button] の箱
async function dumpBtns(p) {
  return p.evaluate(() => [...document.querySelectorAll('button,a[href],[role=button],summary')].filter((b) => { const r = b.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.bottom < 0 || r.top > innerHeight) return false; for (let e = b; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return false; } return getComputedStyle(b).pointerEvents !== 'none' && !b.disabled && !b.closest('#dev,.dev-panel'); })
    .map((b) => { const r = b.getBoundingClientRect(); return { t: (b.textContent.trim() || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 24), w: Math.round(r.width), h: Math.round(r.height), y: Math.round(r.top) }; }));
}
const save = async (p, file) => { if (!process.env.TXT) return; const j = await dumpText(p); fs.writeFileSync(file.replace(/\.(jpg|png)$/, '.txt.json'), JSON.stringify(j, null, 0).replace(/},{/g, '},\n{'));
  fs.writeFileSync(file.replace(/\.(jpg|png)$/, '.btn.json'), JSON.stringify(await dumpBtns(p))); };
module.exports = { dumpText, dumpBtns, save };
