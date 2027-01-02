// 武器の絵（装備の画面）：dougu/studio_w.js の撮り方を、te の頁の中で使う（katachi/bamen/e.cjs は、開いたままの chromium が要る）。引数 "$(cat dougu/studio_w.js)" 名 → base64 の webp
//  画角を 16 → 11 度に絞って遠くから撮る：小さい武器だと目から 1.6m より近くなり、目の近くの物を透かす式（arms.js の nuki）で消える
async ([src, id]) => { const s = document.createElement('script'); s.textContent = src.replace('fv = 16', 'fv = 11'); document.head.append(s); KARA = 0; for (let i = 0; i < 3; i++) { await studioW([id]); await TE.nap(900); } const o = await studioW([id]); KARA = 1; return 'WEBP ' + o[id]; }
