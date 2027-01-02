// 鎮め：専用の体を持たない、名のある人（拠点の foes に who を書いた resident）も、「もの → だれか → 葬られた」を通れるようにする（docs/27-core.md）
//  骨は父・井戸の母・三人（people.js）と同じ：斬ると半分までで止まり、人が出る（f.bare、名が変わる）→ その人だけの瞬間（f.hush）に止めを刺すと葬られる。外して倒せば、休むと起き上がる
//  その人だけの瞬間＝戦いの最中に、手が仕事の続きをしてしまう間。いつ手が仕事へ戻るか（when）は、一人ずつ違う。人が出る前にも同じ癖が出るので、見ていれば分かる
//  新しい人を足す：下の表に一行。動きは仕事の動き（moves_life.js）から切り出す。表に無い who は、仕事の種類（job.k）で KATA から選ぶ
import { THREE } from './engine.js';
import { MF } from './moves_foes.js';
import { keep } from './mure.js';
import { stagger } from './kara.js';
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), FALL = 11, IKI = 9; let ima = null, iki = -99;
// 動き：[元の動き, 隙の始まり, 終わり, 長さ]。隙の間は、体が仕事のために止まっている
const CUT = { loom: ['jl_weave', .30, 2.20, 2.7], ticket: ['jt_offer', .85, 3.55, 4.4], fish: ['jf_flip', .35, 1.95, 2.2], kimono: ['jo_hang', .85, 3.55, 4.4], lots: ['jc_lot', 2.05, 4.25, 5.5], caulk: ['ja_feel', .45, 2.35, 3.0], bellows: ['jk_look', .55, 2.75, 3.6], net: ['jm_tie', .55, 2.95, 3.8], haul: ['jh_down', .75, 2.85, 3.9], owan: ['jf_give', 1.50, 4.30, 5.6], stone: ['jp_stack', .4, 1.9, 2.6], dig: ['jg_dig', .30, 2.30, 2.9], saw: ['jb_saw', .70, 2.90, 3.8], hiku: ['jb_hiku', .30, 2.95, 3.5], hori: ['jg_dig', .25, 2.90, 3.1] };
for (const [k, [n, a, b, len]] of Object.entries(CUT)) if (MF[n]) MF['sz_' + k] = { ...MF[n], open: [a, b], look: [a, b], len: Math.min(len, MF[n].len ?? len), hold: 0 };
/** 手が仕事へ戻る時。どれも、その人が何を待っているかから決める（docs/regions/mura.md §4・§4-2） */
const soba = (f, P) => Math.cos(Math.atan2(P.pos.x - f.pos.x, P.pos.z - f.pos.z) - f.face); // 1＝正面、0＝真横、-1＝背
const WHEN = {
  three: { hit(z) { z.n++; }, ok: z => z.n >= 3 },                                                            // 拍子を三つ聞くと、機へ手が戻る（刃が三度当たる）
  empty: { swing(z, hit) { z.n = hit ? 0 : z.n + 1; }, ok: z => z.n >= 2 },                                     // 二度続けて空を打つと、継ぎ目を指で確かめる
  away: { ok: (z, f, x) => x.d > 2.7 && x.d < 12, hold: .35 },                                                 // 背を向けて離れる者へ、札を差し出す
  still: { ok: (z, f, x) => !x.swing && x.d < 7, hold: 2.4 },                                                   // 誰も打って来ない間があると、小さな服の丈を測る
  fifth: { swing(z) { z.n++; }, ok: z => z.n >= 5 },                                                            // 五度に一度、籤を引く
  ura: { swing(z, hit, f, P) { z.n = !hit && soba(f, P) < .5 ? 1 : 0; }, ok: (z, f, x) => x.d < 5 && (z.n || soba(f, x.P) < -.1), hold: .05 }, /* 打つ手を横へ避けられた時も、そこで気になる（立ち直ると正面に向き直るので、打ち終わりで見る） */           // 脇や背へ回られると、背後の棺の継ぎ目が気になって、手がそこへ戻る
  home: { ok: (z, f) => f.J?.home && Math.hypot(f.J.home[0] - f.pos.x, f.J.home[1] - f.pos.z) < 2.6, hold: .3 }, // 自分の仕事場のそばへ引き寄せられると、手が動く
  blow: { ok: (z, f, x) => x.P.c?.hit && x.d < 6, hold: .05, gap: 7 } };                                        // 刃の音がすると、継いだ鐘を体で隠す
export const HITO = {
  mura_hata: ['loom', 'three'], mura_azukari: ['ticket', 'away'], mura_hosu: ['fish', 'home'], mura_nuu: ['kimono', 'still'], mura_osa: ['lots', 'fifth'], mura_funadaiku: ['caulk', 'empty'],
  mura_kaji: ['bellows', 'blow'], mura_tsuna: ['net', 'still'], mura_yado: ['haul', 'home'], mura_gonin: ['owan', 'still'] };
// 浜の五人：同じ仕事の人が、同じ癖・同じ瞬間にならないように、待つ物を一人ずつ変える（仕事中の音 uta.js も同じ癖）
//  子の父＝詰めている小舟のそば（舟を離れない） ／ 蓋の人夫＝背へ回ると、継ぎ目を撫でに戻る（前は五つ打つごと。何をしても15〜18秒で、見つける手がかりが無かった） ／ 水夫＝叩いて、静かになると返りを聞く（墓掘りで覚えた「手を止める」が、二人目でも効く） ／ 網の手＝こちらが離れると手が戻る ／ 板の人夫＝空を二度
const HAMA = { hama_chichi: ['caulk', 'home'], hama_futa: ['caulk', 'ura'], hama_suifu: ['hiku', 'still'], hama_ami: ['net', 'away'], hama_ita: ['hiku', 'empty'], /* 本土の、二十二人に数えない四人（who.kazu0。docs/120-tana §16） */ na_suzunari: ['owan', 'still'] /* 灯を、そっと地へ置く手 */, na_tomozuna: ['haul', 'still'], na_okuribe: ['haul', 'empty'] };
const KATA = { loom: ['loom', 'three'], ticket: ['ticket', 'away'], dryfish: ['fish', 'home'], clothes: ['kimono', 'still'], lots: ['lots', 'fifth'], caulk: ['caulk', 'empty'], bellows: ['bellows', 'blow'], net: ['net', 'still'], haul: ['haul', 'home'], cairn: ['stone', 'still'], dig: ['dig', 'still'], saw: ['saw', 'empty'] };
// 歩き出して最初に出会う一人。三太刀で倒せるまま（体力118、途中で止まらない）。ただし、手が仕事へ戻る所を必ず一度見せる：気づいて最初の手の前か、最初に斬られた時、斬られてもまだ仕事の手を動かす（浜のほかの五人も、短い戦いなので同じ）
export const HAJIME = 'hama_hori';
// 仕事の手が、主人公の側から背中だけにならないように、仕事の向きから主人公の側へ体を開く（ラジアンの上限）。籤は手の中の物なので、どちらへも向ける。機は織機が動かないので開かない
//  板の人夫は、右手の脇の台へ向く（仕事の向きのままだと、台に背を向けて空を切る）
const MUKAU = { hama_ita: -1.9 }, HINERI = { sz_saw: 1, sz_hiku: 1, sz_lots: 3.2 }, yoko = (h, p, k) => { const d = Math.atan2(Math.sin(p - h), Math.cos(p - h)), m = Math.max(0, Math.abs(d) - .9); /* 0.9（横顔）までは開かない */ return h + Math.sign(d) * Math.min(k, m); }, muku = (f, h, p, c) => { const m = MUKAU[f.who?.id]; return m === undefined ? yoko(h, p, HINERI[c] ?? 0) : Math.cos(p - h - m) > -.3 ? h + m : h; }; /* 台の側から見て背中になる時は、仕事の向きのまま */
// 最初の一人は、言葉なしで「手を止めて見れば、葬れる」を教える人。人が出たら、襲うより先に、まず二すくい掘る（顔が出た後に襲われると「止めると危ない」と学んでしまう）。
//  掘る向きは崖の正面でなく、脇の棺：背を向けて立つ姿でなく、横顔と手元が見える。棺の手前の端の、すぐ脇を掘る：仕事場の右手 .75m・前 .1m（棺は右手 .7〜2.3m・前 .3〜1.4m に横たわる。画の角から測った）
const hitsugi = (f, H) => { const s = Math.sin(H[2]), c = Math.cos(H[2]); return Math.atan2(H[0] - c * .75 + s * .1 - f.pos.x, H[1] + s * .75 + c * .1 - f.pos.z); };
export const kataOf = d => HITO[d.who?.id] ?? HAMA[d.who?.id] ?? KATA[d.job?.k] ?? ['owan', 'still'];
/** 葬れる who か（検査 tools/check_laid.mjs が使う）。体のある者と、resident で who を持つ者 */
export const canLay = d => !!d.who?.id && (/^mura_(chichi|haha|ami|kan|kagi)$/.test(d.k) || d.k === 'resident');

export function install(E) {
  const { FOES, finish, FACE } = E, R = FOES.resident, mk = R.make, ai0 = R.ai, snd = (ctx, n, p, o) => ctx.A.play?.(n, { p, ...o });
  R.make = (ctx, d) => {
    if (!d.who?.id || d.mesh) return mk(ctx, d); const f = mk(ctx, { wake: 5, ...d }); /* 一人ずつ向き合えるよう、仲間は 5m の内だけ起こす */ const [clip, when] = d.who.id === HAJIME ? ['hori', 'still'] : kataOf(d), lv = f.max / 72; f.who = d.who;
    f.sz = { clip: 'sz_' + clip, w: WHEN[when], when, n: 0, hold: 0, last: 0, wait: 0, first: d.who.id === HAJIME, small: !HITO[d.who.id], shown: 0 }; const big = HITO[d.who.id], one = f.sz.first; f.hp = f.max = Math.round((big ? 520 : one ? 118 : 110) * lv); f.pz = f.poise = big ? 40 : one ? f.pz : 30; f.echo = Math.round(f.echo * (big ? 3.4 : one ? 1 : 1.6)); /* 始まりの浜の人は軽く */ f.ph2 = 0;
    const h0 = f.onHit; f.onHit = h => { const r = h0 ? h0(h) : h; f.sz.w.hit?.(f.sz); if (f.bare && f.sz.when === 'three' && !f.hush && f.sz.n <= 3 && r && f.hp - r.dm < 1) return { ...r, dm: Math.max(0, f.hp - 1) }; /* 三度斬られて手が機へ戻る人は、三度目までは倒れない。鍛えた武器だと三度目が止めになり、葬れなかった（docs/117 T-33） */ return f.sz.first ? r : keep(f, r); }; // 人が出るまでは、半分から先へ減らない。だれか分からないまま終わらない
    const p0 = f.play; f.play = (c, b) => { if (c === f.clips.die || c === 's_die' || c === 'b_die') { p0(c, b); if (f.laid) return p0('pp_lay', b); return; } const z = f.sz; if (z.small && !z.shown && (c === 's_hurt' || c === f.clips.hurt)) { z.shown = 1; z.face = f.J?.home?.[2] ?? f.face; return p0(z.clip, .16); } if (c === z.clip) z.shown = 1; return p0(c, b); };
    stagger(f, ctx); return f;
  };
  R.ai = (f, dt, ctx) => {
    // 名のある人は、一人ずつ。隣で誰かが戦っていても、自分の仕事だけを続け、隣を見ない（docs/regions/mura.md §4-3）。斬られれば向かって来る
    //  決まりは「隣の二人の間」でなく「戦っている人（あなたの 16m 以内）が一人でも居るか」で見る。戦いながら動くと、離れていた人の前へ出てしまうため。気づきかけて顔を上げた者も、仕事へ戻す
    //  一人が終わった後も IKI 秒は、触れるほど寄らない限り気づかない（次へ行くか、引くかを、自分で選べる間）
    if (f.who && !f.aggro) { const o = ctx.foes.find(o => o !== f && o.who && o.aggro && !o.dead && ctx.near(o, ctx.P) < 16); if (o) ima = o; else if (ima) { if (ima.dead) iki = ctx.T; ima = null; }
      if (o || ctx.T - iki < (f.def?.iki ?? IKI) && ctx.T >= iki && ctx.near(f, ctx.P) > (f.def?.iki ? 1.1 : 2.2)) { f.sus = 0; f.ear = 0; if (/^lf_(see|up)_/.test(f.cn ?? '')) { f.c = null; f.cn = ''; f.gaze = null; f.st = f.J?.stand ?? f.J?.K?.stand ?? f.st; f.home_ = 1; f.bl = .3; } } }
    const z = f.sz; if (!z) return ai0(f, dt, ctx); f.hush = 0; if (!f.dead && (f.cn === 'pp_crack' || !f.bare && f.hp < f.max * .55 && ctx.T - (f.utT ?? -99) < 2)) f.aggro = 1; /* 割れ始めたら、顔が出るまで続ける。途中で見失うと、割れたのに誰だか分からないままになった */ if (!f.aggro) { z.n = z.hold = 0; if (!f.bare) z.last = ctx.T; return ai0(f, dt, ctx); }
    const { P, T, near, inW } = ctx; let c = f.c;
    // 人が出る：塩が割れて落ち、息をつく
    z.kz = !f.bare && f.hp < f.max * .55 && /_stag$/.test(f.cn ?? '') ? (z.kz ?? 0) + dt : z.kz ?? 0; /* 斬り続けられて崩れてばかりの人も、崩れている間が合わせて .4 秒になれば割れる */ if (!f.bare && f.cn !== 'pp_crack' && (!c?.open || z.kz > .4) && f.hp < f.max * .55 && !(c?.hit && f.t < c.hit[1])) { f.ph2 = 1; f.comb = []; f.play('pp_crack'); c = f.c; }
    if (f.cn === 'pp_crack' && f.t > c.crack && !f.fl.k) { f.fl.k = 1; f.bare = 1; if (z.first) z.modoru = 2; ctx.WHO?.know(f.who.id); const p = f.body.wp('head', v()); snd(ctx, 'world/salt_spike', p, { dB: -4, r: 1.05 }); snd(ctx, 'breath/gasp', p, { dB: 0, r: f.vo }); for (let i = 0; i < 30; i++) ctx.FX.add(f.body.wp(i % 3 ? 'head' : 'chest', v()), { x: rnd(-1.3, 1.3), y: rnd(-.2, 2), z: rnd(-1.3, 1.3) }, [.64, .62, .57, .8], rnd(.008, .026), rnd(.5, 1.1), -6); z.last = T; z.n = 0; }
    // 一振りごとの数え
    if (c?.hit && f.t > c.hit[1] && !f.fl.sz) { f.fl.sz = 1; z.w.swing?.(z, f.hitSet?.has(P), f, P); }
    // その人だけの瞬間
    const on = f.cn === z.clip, strike = P.crit === f && P.cn === 'crit';
    if (on) {
      const [a, b] = c.look; if (strike && f.t > b - .1) f.t = b - .1; if (f.bare && (strike || inW(f.t, c.look))) f.hush = 1;
      if (z.face !== undefined) f.turn(z.face, 5, dt); (c.at ?? []).forEach((t, i) => { if (f.t >= t && t < c.len && !f.fl['s' + i]) { f.fl['s' + i] = 1; if (f.J && z.clip !== 'sz_fish') f.J.K.hit?.(f, f.J, ctx, i); else snd(ctx, 'foley/cloth', f.body.wp('handR', v()), { dB: -8 }); } }); if (c.toss && f.t > c.toss && !f.fl.to) { f.fl.to = 1; const p = f.body.tip.clone(), F = FACE(f); for (let n = 0; n < 16; n++) ctx.FX.add(p, { x: F.z * rnd(1.2, 2.4) + rnd(-.4, .4), y: rnd(.6, 1.6), z: -F.x * rnd(1.2, 2.4) + rnd(-.4, .4) }, [.11, .085, .055, .9], rnd(.02, .055), .8, -8); } /* 掬った土を放る。戦いの中では飛ばず、掘っているのか構え直しているのか分からなかった */ z.last = T; finish(f, dt, ctx, 0, 0); return;
    }
    if (!c && !P.dead && f.poise > 0 && (T > z.wait || z.modoru > 0)) {
      const x = { d: near(f, P), P, swing: !!P.c?.hit }, w = z.w, ok = w.ok(z, f, x); z.hold = ok ? z.hold + dt : 0;
      if (z.modoru > 0 || z.small && !z.shown && x.d < 9 || ok && z.hold >= (w.hold ?? 0) || f.bare && T - z.last > FALL) { z.n = z.hold = 0; z.wait = T + (w.gap ?? 5) * (f.bare ? .7 : 1); if (z.modoru > 0) z.modoru--; const H = f.J?.home; z.face = H && !z.first && Math.hypot(H[0] - f.pos.x, H[1] - f.pos.z) > 1.1 ? yoko(H[2], Math.atan2(P.pos.x - f.pos.x, P.pos.z - f.pos.z), 3.2) /* 仕事場を離れて手が戻った時は、物に触れていない。手元が見えるまで、体を主人公の側へ開く */ : z.first && H && Math.hypot(H[0] - f.pos.x, H[1] - f.pos.z) < 4 ? hitsugi(f, H) : H && Math.hypot(H[0] - f.pos.x, H[1] - f.pos.z) < 4 ? muku(f, H[2], Math.atan2(P.pos.x - f.pos.x, P.pos.z - f.pos.z), z.clip) : z.when === 'away' ? Math.atan2(P.pos.x - f.pos.x, P.pos.z - f.pos.z) : f.face; f.comb = []; f.play(z.clip, .22); finish(f, dt, ctx, 0, 0); return; }
    }
    return ai0(f, dt, ctx);
  };
  return { update() { }, clear() { } };
}
