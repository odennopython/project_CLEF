import sys, shutil
B=sys.argv[1]+'/'
exec(open('/tmp/claude-0/s/678062605581/scratchpad/omoi/ateru52.py',encoding='utf8').read().split('# ---- 描く細かさ')[0].split("B=sys.argv[1]+'/'")[1])
N='/tmp/claude-0/s/678062605581/scratchpad/omoi/nana/'
# ---- 血の跡
shutil.copy(N+'teoi.js',B+'teoi.js')
R('kyouteki.js',[("import { Obiki } from './obiki.js';","import { Obiki } from './obiki.js'; import { Teoi, Tori } from './teoi.js';"),("this.ob = new Obiki(c);","this.ob = new Obiki(c); this.te = new Teoi(c); this.to = new Tori(c);"),("this.ob.tick(dt, T);","this.ob.tick(dt, T); this.te.tick(dt, T); this.to.tick(dt);")])
R('game.js',[("import { narabe4 } from './obiki.js';","import { narabe4 } from './obiki.js'; import { narabe6 } from './teoi.js';"),("narabe5(W); }","narabe5(W); narabe6(W); }"),("KT = new Kyouteki({","KT = new Kyouteki({ live,")])
# ---- 盾か跳ぶを一度押すと、指の記録が毎コマ例外を出し、コマの後半（敵と品の出現・武器の効果・音）が全部飛んでいた
R('yubi.js',[("const osu = k => { if (D.off ||","const osu = k => { if (!OSU[k] || D.off ||")])
# 一つの部品の誤りが、ほかを巻き込まないように囲う。誤りは設定の画面で読める
R('game.js',[("const held9 = () => !!globalThis.__held9?.();","const held9 = () => !!globalThis.__held9?.(); const AYA = new Map(); function mamo(n, f, a, b) { try { return f(a, b); } catch (e) { const k = n + '：' + (e?.message ?? e); if (!AYA.has(k)) { AYA.set(k, 1); console.error('続ける', n, e); try { localStorage.setItem('choso.aya', [...AYA.keys()].slice(-4).join('　')); } catch { } } } }"),
("if (mode === 'play') YB?.step(rd);","if (mode === 'play' && YB) mamo('指', YB.step, rd);"),
("KT?.tick(dt, T); if (EXT.arms)","if (KT) mamo('強敵', () => KT.tick(dt, T)); if (EXT.arms)"),
("ushio(dt); YM?.tick(dt); makeOne(); WS?.tick(dt); AT?.tick(dt); OW?.tick(dt);","mamo('潮', ushio, dt); mamo('寄り道', () => YM?.tick(dt)); mamo('敵を置く', makeOne); mamo('渡し', () => WS?.tick(dt)); mamo('跡', () => AT?.tick(dt)); mamo('終わり', () => OW?.tick(dt));"),
("EXT.update?.(dt, ctx); EXT.arms?.update(dt); EXT.gear?.update(dt); }","mamo('飛び道具', () => EXT.update?.(dt, ctx)); mamo('武器', () => EXT.arms?.update(dt)); mamo('装備', () => EXT.gear?.update(dt)); }"),
("{ sitesTick(); itemsTick();","{ mamo('拠点', sitesTick); mamo('品', itemsTick);"),
("AR?.teki(f) ? kawari(f, d8) : f.ext ? f.ext.ai(f, d8, ctx) : f.boss ? bossAI(f, d8) : soldier(f, d8);","mamo('敵 ' + (f.kind ?? f.bid ?? ''), () => AR?.teki(f) ? kawari(f, d8) : f.ext ? f.ext.ai(f, d8, ctx) : f.boss ? bossAI(f, d8) : soldier(f, d8));"),
("...($('lt') ? [{ t: '読み込み',","...(ls0('choso.aya') ? [{ t: '不具合の記録', text: ls0('choso.aya') }] : []), ...($('lt') ? [{ t: '読み込み',")])
# 新しい品の印を、ポーズの釦へ
R('gear.js',[("  C = ctx; style(); button('bSk'","  C = ctx; style(); el('i', 'n9', $('bPa')); button('bSk'"),("const g = $('bGe'); g.classList.toggle('no',","const g = $('bGe'); $('bPa')?.classList.toggle('new', g.classList.contains('new')); g.classList.toggle('no',")])
