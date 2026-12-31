// ポーズの画面（docs/68）：左に行き先、右にいまの装備。戦いの最中でも、ここから武器と防具を替えられる
import { YURAI } from './yurai.js'; export { YURAI };
const $ = i => document.getElementById(i), el = (t, c, p, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined && s !== null) e.textContent = s; p?.append(e); return e; };
let made = 0; function style() { if (made) return; made = 1; el('style', '', document.head).textContent = `
#yasu{position:fixed;inset:0;z-index:4;opacity:0;pointer-events:none;transition:opacity .16s;display:flex;align-items:stretch;background:linear-gradient(90deg,#080b0df5,#080b0de6 46%,#080b0d99 76%,#080b0d66);letter-spacing:.1em;color:var(--shio);zoom:var(--tz);padding:calc(18px + var(--st)/var(--tz)) calc((26px + var(--sr))/var(--tz)) calc(14px + var(--sb)/var(--tz)) calc((34px + var(--sl))/var(--tz))}
#yasu .hl{display:flex;flex-direction:column;flex:0 0 212px;justify-content:center}#yasu .hl button{position:relative;min-height:50px;min-width:0;padding:0 0 0 4px;margin:0;font:inherit;font-size:20px;letter-spacing:.16em;color:var(--shio);background:none;border:0;text-align:left;text-shadow:var(--kage);touch-action:manipulation}#yasu .hl button small{font-size:14px;letter-spacing:.04em;color:var(--usushio);margin-left:12px}#yasu .hl button.usu{font-size:16px;color:var(--usushio);min-height:44px;margin-top:4px}#yasu .hl button:before{content:"";position:absolute;left:-15px;top:50%;width:7px;height:7px;margin-top:-4px;background:var(--akari);transform:rotate(45deg) scale(0);transition:transform .16s}#yasu .hl button:active:before,#yasu .hl button.ichi:before,#yasu .hl button.new:before{transform:rotate(45deg)}
#yasu .hr{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;padding-left:30px;gap:4px}#yasu .hr .ima{display:grid;grid-template-columns:104px minmax(0,1fr);align-items:center;gap:0 18px;min-height:clamp(52px,16vh,70px);background:none;border:0;padding:0;margin:0;color:inherit;font:inherit;text-align:left;position:relative;width:100%;touch-action:manipulation}#yasu .hr .ima img{width:104px;height:clamp(48px,15vh,62px);object-fit:contain}#yasu .hr .ima svg{width:44px;height:44px;margin:0 auto;fill:var(--shio)}#yasu .hr .ima small{display:block;font-size:14px;letter-spacing:.08em;color:var(--usushio)}#yasu .hr .ima b{display:block;font-weight:400;font-size:19px;letter-spacing:.08em;line-height:1.45;text-shadow:var(--kage)}#yasu .hr .ima u{text-decoration:none;font-size:15px;color:var(--usushio);letter-spacing:.03em}
#yasu .hs{display:flex;flex-wrap:wrap;gap:0 26px;font-size:16px;letter-spacing:.04em;color:var(--shio);margin:0 0 8px;font-variant-numeric:tabular-nums}#yasu .hs i{font-style:normal;color:var(--usushio);margin-right:.5em}
#bGe{display:none!important}#bPa.new i.n9{position:absolute;right:3px;top:3px;width:9px;height:9px;border-radius:50%;background:#e0bd76;box-shadow:0 0 8px #e0bd76}
#yasu.on{opacity:1;pointer-events:auto}body:has(#menu.on) #yasu,body:has(#map.on) #yasu,body:has(#gear.on) #yasu{opacity:0;pointer-events:none;visibility:hidden}#menu .rs:has(.vs){flex-wrap:nowrap}#menu .rs:has(.vs)>b{flex-shrink:0}`; }
/** o：{ hp, st, at, echo, flask, w:{name,img,sub}, y:{name,img,sub}, c:[名], new, tuzuke, gear(tab), chizu, set, title } */
export function yasumi(o) {
  style(); const H = $('yasu') ?? el('div', '', document.body); H.id = 'yasu'; H.innerHTML = ''; const L = el('div', 'hl', H), D = el('div', 'hr', H), b = (t, f, c, s) => { const e = el('button', c, L, t); if (s) el('small', '', e, s); e.onclick = q => { q.stopPropagation(); f(); }; e.addEventListener('pointerdown', q => q.stopPropagation()); return e; };
  b('再開', o.tuzuke, 'ichi'); b('装備', () => o.gear('w'), o.new ? 'new' : ''); b('持ち物', () => o.gear('m')); b('地図', o.chizu); b('設定', o.set); b('タイトルへ戻る', o.title, 'usu');
  const s = el('div', 'hs', D); for (const [n, v] of [['体力', o.hp], ['スタミナ', o.st], ['回復薬', o.flask], ['名残', o.echo.toLocaleString()]]) { const q = el('span', '', s); el('i', '', q, n); q.append(String(v)); }
  const ima = (k, g, t) => { const e = el('button', 'ima', D); if (g.img) { const m = el('img', '', e); m.src = g.img; } else e.insertAdjacentHTML('beforeend', g.svg); const x = el('div', '', e); el('small', '', x, k); el('b', '', x, g.name); if (g.sub) el('u', '', x, g.sub); e.onclick = q => { q.stopPropagation(); o.gear(t); }; e.addEventListener('pointerdown', q => q.stopPropagation()); };
  ima('武器', o.w, 'w'); if (o.t) ima('盾', o.t, 't'); ima('防具', o.y, 'y'); ima('お守り', o.c, 'c'); H.className = 'on';
}
/** 持ち物の一覧。返すのは { g:組, t:名, n:数, ic, img, kou:[効果の行], tuka:使い方, doko:手に入る所, yu:由来 } の並び */
export function mochimono(q) {
  const { S, n, max, STONE, FUKURO, DANTO, DANNA, mei, KETU, kiroku, kagi } = q, L = [];
  L.push({ g: '道具', t: '回復薬', n: `${n}／${max.b}`, ic: 'cup', kou: [`体力回復|最大値の${Math.round(max.kuchi * 100)}%`], tuka: '盃のボタンで飲む。鐘で休むと全て戻る。', doko: max.ato ? `各地の回復薬の瓶。あと${max.ato}つで${max.michi ? '回復量が上がる' : '1本増える'}` : '最大まで集めた' });
  L.push({ g: '道具', t: '名残', n: S.echo.toLocaleString(), ic: 'zan', kou: ['鐘でのレベルアップに使う'], tuka: '倒れるとその場に落とす。拾う前にもう一度倒れると失う。', doko: '敵を倒す。光る品を拾う。' });
  DANNA.forEach((d, i) => { if (STONE[i] > 0) L.push({ g: '道具', t: d, n: `${STONE[i]}／${FUKURO[i]}`, ic: 'stone', kou: [['武器を +1〜+3 に強化', '武器を +4〜+6 に強化', '武器を +7〜+10 に強化'][i], ...(i ? ['下の石が足りない時、代わりに使える'] : [])], tuka: '「武器」の画面で「強化」を選ぶ。', doko: DANTO[i] }); });
  for (const m of mei) L.push({ g: '銘', t: m.n, n: m.on ? '使用中' : '', ic: 'eye', kou: [m.t], tuka: '「武器」の画面で選ぶ。どの武器にも付く。', doko: m.d });
  for (const k of kagi) L.push({ g: '鍵', t: k, n: '', ic: 'key', kou: ['閉じた扉を一つ開ける'], tuka: '合う扉の前で「開ける」。' });
  for (const [t, a, b] of kiroku) L.push({ g: '記録', t, n: b ? `${a}／${b}` : String(a), ic: null, kou: [], kiroku: 1 });
  return L;
}
export const shimau = () => { const H = $('yasu'); if (H) H.className = ''; };
