const sv = (d, c = '') => `<svg viewBox="0 0 48 48"><path fill-rule="evenodd" d="${d}"/>${c}</svg>`;
/** 品の印の差し替え（gear.js の glyph が先に尋ねる）。無ければ '' */
export const kaiE = n => n === 'hp' ? sv(E.hp) : n === 'cup' ? sv(E.bin) : '';
/** 右上と鐘の板の貝、回復の釦。釦の場所・大きさ・濃さ・数の字は変えない */
export function kaiOku() {
  const u = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='3 7 42 34'><path fill='#efe8d8' fill-rule='evenodd' d='${E.kai}'/></svg>`)}")`; document.documentElement.style.setProperty('--kai', u);
  const b = document.getElementById('bFl')?.querySelector('svg'); if (b) b.innerHTML = `<clipPath id="hai"><path d="${E.naka}"/></clipPath><g clip-path="url(#hai)"><path class="mz" d="M8 21C13 19.6 17 22.4 24 21 31 19.6 35 22.4 40 21V44H8Z"/></g><path fill-rule="evenodd" d="${E.bin}"/>`;
  const s = document.createElement('style'); s.textContent = '#bFl .mz{transform:translateY(calc((1 - var(--f,1))*20px))}'; document.head.append(s);
}
