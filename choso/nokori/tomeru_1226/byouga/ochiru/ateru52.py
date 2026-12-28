import sys
B=sys.argv[1]+'/'
def R(f,L):
    s=open(B+f,encoding='utf8').read()
    for q in L:
        a,b=q[0],q[1]; n=q[2] if len(q)>2 else 1; c=s.count(a)
        if c!=n: print('NG',f,c,a[:90]); sys.exit(1)
        s=s.replace(a,b)
    open(B+f,'w',encoding='utf8').write(s)
def RX(f,a,z,new):  # a から z の手前までを、丸ごと替える
    s=open(B+f,encoding='utf8').read(); i=s.index(a); j=s.index(z,i); open(B+f,'w',encoding='utf8').write(s[:i]+new+s[j:])
# ---- 描く細かさ：実機では画素の 26% しか描いていなかった。始まりを 1.0（端末の縦横 60%）、余裕があれば 1.2（72%）。30枚の端末でも、余りがあれば上げる
RX('engine.js','  adapt(ms) {','  // 目の慣れ：','''  adapt(ms) {
    const a = this.ad ??= { L: [], up: 0, bad: 0, w: 0, tr: 0, hi: 0 }, ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { } return null; }, P = this.pref ?? 0; if (!a.o9) { a.o9 = 1; const v = +(ls('choso.ma') ?? 0) || 0; if (v && !(P > 0)) { this.half = 1; a.tr = Math.min(5, Math.max(3, v - 1)); } }
    if (ms > 250) return; a.L.push(ms); if (a.L.length < 45) return; const m = a.L.sort((x, y) => x - y)[27]; a.L.length = 0;
    const D = [.70, .85, 1, 1.2], i = D.reduce((b, q, j) => Math.abs(q - this.scale) < Math.abs(D[b] - this.scale) ? j : b, 0), top = SAVE ? 1 : 3, go = j => { this.setScale(D[j], true); a.up = a.bad = 0; ls('choso.ks', D[j]); };
    if (P !== a.P) { a.P = P; a.bad = a.up = 0; this.half = P === 1 ? 1 : 0; if (P === 1) go(top); } if (P === 1) return;
    if (m > (this.half ? 36.5 : 19.5)) { a.up = 0; if (++a.bad < 2) return; a.bad = 0; if (a.t9) { a.t9 = 0; a.hi = 1; return go(Math.max(0, i - 1)); } /* 試しに上げて足りなかった：戻して、以後は上げない */
      if (i > 1) return go(i - 1); if (!this.half && P !== 2) { this.half = 1; a.w = 0; a.tr = Math.min(6, Math.max(1, a.tr + 1)); ls('choso.ma', a.tr); return go(SAVE ? 1 : 2); } if (i > 0) return go(0); if (this.tier > 1) this.tier = 1; return; }
    a.bad = 0; if (++a.up < 8) return; a.up = 0; a.t9 = 0; a.w++; if (!this.half && a.w > 8) { a.tr = 0; ls('choso.ma', null); }
    if (i < top && !a.hi && a.w > (this.half ? 2 : 6)) { a.w = 0; go(i + 1); a.t9 = 1; return; } /* 余りがある：一段だけ細かくしてみる */
    if (this.half) { if (a.w > 2 ** a.tr) { a.w = 0; this.half = 0; a.t9 = 0; } return; } if (this.tier < 2 && !a.no) { this.tier = 2; a.no = 1; }
  }
''')
R('engine.js',[("this.scale = MIN ? .70 : .85 /*","this.scale = MIN ? .70 : SAVE ? .85 : (() => { try { const v = +localStorage.getItem('choso.ks'); return v >= .7 && v <= 1.2 ? v : 1; } catch { return 1; } })() /*"),
("const z9 = s * (this.chou ? this.sk ?? .9 : 1),","const z9 = Math.min(s * (this.chou ? this.sk ?? .9 : 1), this.oW / Math.max(1, this.w * this.dpr)),"),
("localStorage.getItem('choso.fell3') ?? 0) + 1","localStorage.getItem('choso.fell5') ?? 0) + 1"),("localStorage.setItem('choso.fell3'","localStorage.setItem('choso.fell5'"),
("+(localStorage.getItem('choso.fell3') ?? 0) || 0, +(","+(localStorage.getItem('choso.fell5') ?? 0) || 0, +("),
# 写し（512²）を 1024² へ引き伸ばしていた（軽い段だけの誤り）
("MIN ? 512 : LITE ? 1024 : 0, o.pri","MIN ? 512 : LITE && !/chars\\/h\\//.test(u) ? 1024 : 0, o.pri"),("MIN ? 512 : LITE ? 1024 : 0, .5).then","MIN ? 512 : LITE && !/chars\\/h\\//.test(e.job.src[0]) ? 1024 : 0, .5).then"),
("MAX: 110e6 }","MAX: 72e6 }")])
R('game.js',[("if (R.pref === 1) { R.half = 1; R.setScale(1); }","if (R.pref === 1) { R.half = 1; R.setScale(SAVE ? .85 : 1.2); }"),("ls('choso.fell3', null)","ls('choso.fell5', null)"),("ls('choso.fell3', DAN","ls('choso.fell5', DAN"),
# 落ちた時に、何が起きていたかが残るように
("`${mode === 'title' ? '題名' : '遊び'} ${Math.round((performance.now() - T0) / 1000)}秒${P?.pos ? `　${P.pos.x | 0},${P.pos.z | 0}` : ''}`","`${mode === 'title' ? '題名' : '遊び'} ${Math.round((performance.now() - T0) / 1000)}秒${P?.pos ? `　${P.pos.x | 0},${P.pos.z | 0}` : ''}　${R.rt?.width}×${R.rt?.height}${R.half ? '/30' : '/60'}　絵${R.r?.info?.memory?.textures ?? 0} 形${R.r?.info?.memory?.geometries ?? 0} 式${R.r?.info?.programs?.length ?? 0}　敵${foes.length}`")])
import shutil
N='/tmp/claude-0/s/678062605581/scratchpad/omoi/nana/'
for f in ('yurai.js','yasumi.js'): shutil.copy(N+f,B+f)
# ---- ポーズ：装備・持ち物・地図をここから（docs/68）
R('game.js',[("import { bin, binFuda, kaeri, YAIBA } from './kitae.js';","import { bin, binFuda, kaeri, YAIBA } from './kitae.js'; import { yasumi, shimau } from './yasumi.js';"),
("$('held').className = 'on'; document.body.classList.add('held'); safeSave(); save(); };","document.body.classList.add('held'); safeSave(); save(); pauseUI(); }; const tuzuke = () => { if (!held) return; held = false; P.safe = 1.5; wakeK = .05; last = performance.now(); shimau(); document.body.classList.remove('held'); A.start(); }, pauseUI = () => yasumi({ hp: `${Math.ceil(P.hp)}／${Math.round(maxHp())}`, st: Math.round(maxSt()), echo: S.echo, flask: `${P.flask}／${flasks()}`, new: $('bGe')?.classList.contains('new'), ...(EXT.gear?.ima() ?? {}), tuzuke, gear: t => { if (!EXT.gear) return; A.start(); EXT.gear.open(() => { if (held) { A.c?.suspend(); pauseUI(); } }, t); }, chizu: () => { if (calmNow() && !P.dead && !P.gl && !P.cl && !P.inAir) { tuzuke(); mapKey(); } else mapOpen(() => pauseUI(), TRIAL, false); }, set: () => settings(() => { $('menu').className = ''; pauseUI(); }), title: () => { safeSave(); save(); leave = 1; location.reload(); } });"),
("$('held').addEventListener('pointerdown', e => { e.preventDefault(); held = false; P.safe = 1.5; wakeK = .05; last = performance.now(); $('held').className = ''; document.body.classList.remove('held'); A.start(); });","")])
R('gear.js',[("export function open(back) {","export function open(back, t0) { if (t0) { tab = t0; sel = null; }"),
("T('c', 'お守り');","T('c', 'お守り'); T('m', '持ち物'); if (tab === 'm') { h.append(el('span')); el('button', 'modoru', h, '戻る').onclick = close; return mono(draw); }"),
("function weapon(R, i, draw) {","/** ポーズの画面へ：いま身に付けている物 */\nexport function ima() { const w = D.weapon[S.hand], y = GAITOU[S.yo], c = S.charms.map(i => D.charm[i]?.name).filter(Boolean), M = S.mei; return { w: { name: w ? w.name + (S.forge[S.hand] ? ` +${S.forge[S.hand]}` : '') : 'なし', img: w ? I + S.hand + '.webp' : null, svg: '', sub: M?.on ? `銘　${MEI[M.on].n}` : '' }, y: { name: y?.name ?? 'なし', img: y?.yo ? `assets/yoroi/i/${y.yo}.webp` : null, svg: glyph('cloth'), sub: (y?.text ?? '').split('\\n')[0].replace('|', ' ') }, c: { name: c.join('・') || 'なし', svg: glyph('knot'), sub: '' } }; }\nfunction weapon(R, i, draw) {"),
("  const M = S.mei; if (M?.own.length) {","  if (YURAI[i]) el('p', 'yu', X, YURAI[i]);\n  const M = S.mei; if (M?.own.length) {"),
("m.src = `assets/yoroi/i/${g.yo}.webp`; } } el('h4', '', Y, '効果');","m.src = `assets/yoroi/i/${g.yo}.webp`; } } if (YURAI[i]) el('p', 'yu', X, YURAI[i]); el('h4', '', Y, '効果');"),
("@media(orientation:portrait){#gear,.gl{touch-action:auto!important}}`","#gear .gd p.yu{margin:10px 0 0;padding-left:12px;border-left:1px solid #a9b4b144;font-size:15px;line-height:1.6;color:var(--usushio);max-width:300px;text-wrap:pretty}#gear .gd .yz{float:left;width:112px!important;height:112px;margin:0 16px 0 0;object-position:50% 50%}#gear .gd .yz+p.yu{margin-top:14px;overflow:hidden}#gear.mono .gm{padding-right:8px}#gear.mono .gm button{display:flex;align-items:baseline;gap:12px}#gear.mono .gm button u{margin-left:auto;text-decoration:none;font-size:15px;color:var(--usushio);font-variant-numeric:tabular-nums}#gear.mono .gd{grid-template:minmax(0,1fr)/minmax(230px,.8fr) minmax(0,1fr)!important;padding-bottom:10px}#gear.mono .gm h4{margin-top:8px}#gear.mono .gm p.n{margin:0;padding:5px 0 5px 18px}#gear .to p.d{font-size:16px;line-height:1.65;padding:3px 0}#gear .to{padding-right:8px}\n@media(orientation:portrait){#gear,.gl{touch-action:auto!important}}`")])
RX('gear.js','let hon = null; function mono(draw) {','// 技のゲージ','''let hon = null; function mono(draw) {
  hon ??= new Map(C.W.sites.flatMap(s => (s.items ?? []).filter(d => d.kind === 'key').map(d => [d.id, d.name]))); const b = K.bin(C.S.flask), M9 = S.mei, L = mochimono({ S: C.S, n: C.P.flask, max: b, STONE: S.ishi, FUKURO: K.FUKURO, DANTO: K.DANTO, DANNA: K.DANNA, kiroku: C.KT?.()?.kiroku() ?? [], kagi: [...new Set(C.S.got.map(i => hon.get(i)).filter(Boolean))], mei: (M9?.own ?? []).map(q => ({ n: MEI[q].n, t: MEI[q].t, on: M9.on === q, d: q === 'yon' ? '四人すべてを討つ' : '' })) });
  const R = el('div', 'gd', ui), M = el('div', 'gm', R), Y = el('div', 'to', R); if (!L.some(x => x.t === sel && !x.kiroku)) sel = L[0].t; let g = ''; for (const x of L) { if (x.g !== g) el('h4', '', M, g = x.g); if (x.kiroku) { const p = el('p', 'n', M); el('span', '', p, x.t); el('em', '', p, x.n); continue; } const q = el('button', x.t === sel ? 'sel' : '', M, x.t); if (x.n) el('u', '', q, x.n); q.onclick = () => { sel = x.t; const y = M.scrollTop; C.A.tone?.(620, 600, .05, .035); draw(); ui.querySelector('.gm').scrollTop = y; }; }
  const x = L.find(x => x.t === sel); el('h3', '', Y, x.t); el('h4', '', Y, '効果'); for (const t of x.kou) row(Y, t); if (x.tuka) { el('h4', '', Y, '使い方'); el('p', 'd', Y, x.tuka); } if (x.doko) { el('h4', '', Y, '手に入る所'); el('p', 'd', Y, x.doko); }
}
''')
s=open(B+'gear.js',encoding='utf8').read(); i=s.index('import '); s=s[:i]+"import { mochimono, YURAI } from './yasumi.js'; "+s[i:]; open(B+'gear.js','w',encoding='utf8').write(s)
R('game.js',[("const ctx = { houbi:","const ctx = { KT: () => KT, houbi:")])
