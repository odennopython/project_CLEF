# r42l：効果の見せ方、技のゲージ、最大溜めの効果を技でも出す、貫く槍。 python3 ateru20.py <js>（kotoba.py の後）
import sys
d=sys.argv[1]
def r(fn,L):
    p=d+'/'+fn; s=open(p,encoding='utf8').read()
    for a,b in L:
        if s.count(a)!=1: print('×',fn,s.count(a),a[:110]); continue
        s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
r('arms.js',[
 ("export const wazaOK = ","""// 最大まで溜めて技が出た時も、「最大まで長押しで効く」武器とお守りを効かせる（技に置き換わって、出なくなっていた）
export const tameta = () => { base = W1.w.dmg * (C.dmgK?.() ?? 1); ev('charge'); if (tr('fieldc')) after(.35, () => { base = W1.w.dmg * (C.dmgK?.() ?? 1); OPS.field({ r: 2.6, dur: 4, tick: .5, d: .2, pull: 1.6, at: 'self' }, {}); }); if (tr('sunshot')) { const p = P(), t = aim(40), q = (t ? t.pos : p.pos.clone().add(fwd(p.face, 12))).clone(); after(1.1, () => { base = W1.w.dmg * (C.dmgK?.() ?? 1); OPS.bolt({ n: 9, from: 'sky', sc: 4, at: 'aim', gap: .05, v: 26, d: .5, ex: 1, look: 'gold' }, { p: q }); }); } };
export const gauge = () => { const s = DATA.skill?.[P().skillOf]; return { m: st.mana / MANA(), n: s ? s.cost * (1 + stat('manacost')) / MANA() : 1 }; }; // 技のゲージ：いまの量と、技に要る量
export const wazaOK = """),
 ("case 'break': q *= 1 + x; break;","case 'break': q *= 1 + x; break; case 'pierce': if (st.contact > 1) m *= 1 + .3 * x; break;"),
])
r('game.js',[("if (EXT.arms.skill()) { S.osh","if (EXT.arms.skill()) { EXT.arms.tameta?.(); S.osh")])
r('gear.js',[
 (" row(Y, '特徴', trait(w)); row(Y, '技', `${s.name}　${s.answer}`); row(Y, '種類', c.rule);"," row(X, '通常攻撃', c.rule); row(X, '溜め攻撃（長押し）', c.tame); row(Y, '武器の効果', trait(w)); row(Y, '技（最大まで長押し）', `【${s.name}】${s.answer}`); el('p', 'q', Y, `技は、青いゲージを${s.cost}使う（最大100）。%は攻撃力に対するダメージ`);"),
 ("el('i', '', q, '得意な相手'); q.append(K.ATE[w.kiku]);","el('i', '', q, '有利な敵'); q.append(`${K.ATE[w.kiku]}（威力 +35%）`);"),
 ("const row = (R, a, b) => { const p = el('p', 'n', R); el('b', '', p, a); p.append(b); };","const suji = (p, t) => { for (const q of String(t).split(/([+\\-]?\\d[\\d.〜]*(?:%|m|秒|本|回|倍)?)/)) if (/\\d/.test(q)) el('em', q[0] === '-' ? 'he' : '', p, q); else p.append(q); }; // 数だけ色を付ける\nconst row = (R, a, b) => { const p = el('p', 'n', R); el('b', '', p, a); suji(p, b); return p; };"),
 ("el('p', '', X, eff(c)); ","for (const t of eff(c).split('\\n')) t[0] === '！' ? row(Y, 'デメリット', t.slice(1)).classList.add('dm') : row(Y, '効果', t); "),
 ("line: x ? (t === 'c' ? eff(x) : '') :","line: x ? '効果：' + (t === 'c' ? eff(x).replace('\\n！', '　デメリット：').replace('\\n', '　') : trait(x)) :"),
 ("t === 'w' ? D.class[x.class].name + '　' + trait(x) :","t === 'w' ? D.class[x.class].name :"),
 (".gd p.n{padding-left:50px;position:relative;margin-bottom:3px}",".gd p.n{position:relative;margin:7px 0 0;line-height:1.5}"),
 (".gd p.n b{position:absolute;left:0;font-weight:400;font-size:15px;color:var(--usushio);line-height:1.7;letter-spacing:.1em}",".gd p.n b{display:inline-block;font-weight:400;font-size:13px;color:#10161a;background:#a9b4b1;padding:0 7px;margin-right:9px;line-height:20px;letter-spacing:.02em}.gd p.n.dm b{background:#c98a72}.gd p.n em{font-style:normal;color:var(--akari)}.gd p.n em.he{color:#d9a48c}"),
 ("bars();","bars(); gauge8();") if False else ("/** 棒の長さを、伸びた分だけ伸ばす */","""// 技のゲージ：スタミナの下の青い棒。技に足りている間は明るい
function gauge8() { let e = $('wzb'); if (!e) { const b = $('stb'); if (!b?.parentNode?.append) return; e = el('div', 'b'); e.id = 'wzb'; const s = el('s', '', e); el('div', '', s).id = 'wz'; b.after?.(e); el('style', '', document.head).textContent = '#wzb{width:min(calc(var(--vw)*30),120px);height:4px;margin-top:5px;opacity:.55;transition:opacity .3s}#wzb.ok{opacity:1}#wz{height:100%;width:100%;background:#6fb3cf;transform-origin:0 50%}#wzb:after{display:none}'; } const q = A.gauge?.(); if (!q) return; $('wz').style.transform = `scaleX(${Math.max(0, Math.min(1, q.m)).toFixed(3)})`; e.classList.toggle('ok', q.m >= q.n); }
/** 棒の長さを、伸びた分だけ伸ばす */"""),
 ("g.classList.toggle('no', S.own.length + S.charmOwn.length < 2); bars();","g.classList.toggle('no', S.own.length + S.charmOwn.length < 2); bars(); try { gauge8(); } catch { }"),
 ("'斬るを長押し　武器の技\\n敵を斬ると、技のゲージがたまる'","'斬るを最大まで長押しして離す　技\\n青いゲージを使う。敵を斬るとたまる'"),
])
