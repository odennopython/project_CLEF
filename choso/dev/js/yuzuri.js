// 釦が景色に譲る決まり（docs/95 §10）
//  薄れ：初めの一時間は薄れない。その後も .8 まで。代わりに少し縮む（薄くすると「今は押せない」と読まれた）
//  目当ての柱：青い柱が釦の後ろに来たら、その釦だけ透ける。戦いの間は透けない
export const HAJIME = 3600;
export const CSS = '.calm .k{opacity:.94}.idlehud .k{opacity:.94}.nareta.calm .k{opacity:.88}.nareta.idlehud .k{opacity:.80;scale:calc(var(--k)*.90)}.k{transition:opacity .5s,scale .5s}.k.yuzuru:not(.dn){opacity:.34!important}';
let t = 0, K = null;
/** L：立っている柱（meate.js の L）を集めた物。cam：写す目 */
export function yuzuri(dt, S, cam, L, W, fight) {
  S.asob = (S.asob ?? 0) + dt; if ((t -= dt) > 0) return; t = .2; const b = document.body; b.classList.toggle('nareta', S.asob > HAJIME); K ??= [...document.querySelectorAll('.k')]; const rot = innerHeight > innerWidth, w = rot ? innerHeight : innerWidth, h = rot ? innerWidth : innerHeight, X = []; /* 立てて持つと頁ごと90度回っている */
  if (!fight) { const v = cam.position.clone(); for (const q of L) { if (!(q.k > .5)) continue; const d = Math.hypot(q.x - v.x, q.z - v.z); if (d < 60) continue; const P = y => v.clone().set(q.x, y, q.z).project(cam), a = P(q.y), c = P(q.y + 330); if (a.z > 1 || c.z > 1) continue; const x = (a.x + 1) / 2 * w; if (x < 0 || x > w) continue; let y0 = (1 - a.y) / 2 * h; const y1 = (1 - c.y) / 2 * h; /* 山に隠れた根もとは数えない */ if (v.z > -2590) { let top = q.y; for (let i = 1; i <= 12; i++) { const u = (i / 13) ** 1.5, r = W.raw(v.x + (q.x - v.x) * u, v.z + (q.z - v.z) * u); top = Math.max(top, v.y + (r - v.y) / u); } if (top > q.y + 330) continue; y0 = (1 - P(top).y) / 2 * h; } X.push([x, y1, y0]); } }
  for (const e of K) { let on = 0; if (X.length) { let r = e.getBoundingClientRect(); if (rot) r = { width: r.height, left: r.top, right: r.bottom, top: innerWidth - r.right, bottom: innerWidth - r.left }; if (r.width) for (const [x, y1, y0] of X) if (x > r.left - 8 && x < r.right + 8 && y1 < r.bottom && y0 > r.top) on = 1; } e.classList.toggle('yuzuru', !!on); }
}
