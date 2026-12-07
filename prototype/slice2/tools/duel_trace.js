// 1 戦の出来事の並び（描画なし。docs/92 §9）：node tools/duel_trace.js [stage=1] [戦いの番号 0 始まり=0] [bot=pro] [seed=7]
//   相手の予兆（技・溜め・大技）・自分の弾き／一拍・斬り（崩しの量）・凪・決めを、時刻（実時間 rt）と相手の体幹 B で並べる。問いと起承転結を目で確かめる用
const ST = +(process.argv[2] || 1), EI = +(process.argv[3] || 0), BOT = process.argv[4] || 'pro', SEED = +(process.argv[5] || 7);
global.window = { RIDE: { query: new URLSearchParams('stage=' + ST + '&fresh'), bus: { emit() {}, on() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} }; global.location = { search: '' };
require('../js/stages.js'); require('../js/combat.js');
const C = window.RIDE.combat, F = C.FIGHTS; if (process.env.WDIR !== undefined) F.forEach((f) => { f.windDir = +process.env.WDIR; f.windGust = false; }); const sk = ST >= 3 ? { mawari: true, kazenori: true } : ST === 2 ? { mawari: true } : {};
const S = C.makeSim({ seed: SEED * 1000, fast: true, seamless: true, flow: true, fights: F, start: EI, single: true, restart: false, maxLoss: 0, skills: sk, teach: false }), b = C.makeBot(S, BOT, SEED * 31);
console.log(`ステージ ${ST} 戦い ${EI}（組${F[EI].set + 1}${F[EI].foes > 1 ? '-' + (F[EI].foe + 1) : ''}）${F[EI].id} 問い:${F[EI].q || '-'} 型:${F[EI].mod ? F[EI].mod.type : '-'} 風:${F[EI].windDir}`);
let seen = 0, n = 0; const t0 = S.rt;
const KEEP = new Set(['tell', 'parry', 'perfect', 'block', 'hit', 'cut', 'nagi', 'nagiEnd', 'finish', 'mash', 'deflected', 'eblock', 'mikiri', 'mawari', 'mawariRead', 'ehop', 'windGust', 'windDir', 'break', 'greed', 'kazenori']);
while (!S.done && n++ < 120 * 120) { b(); S.step(); if (S.events.length < seen) seen = Math.max(0, seen - 100);
  while (seen < S.events.length) { const e = S.events[seen++]; if (!KEEP.has(e.type)) continue;
    const x = e.type === 'tell' ? `${e.name}${e.held ? ' 溜め' : ''}${e.big ? ' 大技' : ''} ${e.dur.toFixed(2)}s` : e.type === 'cut' ? `${e.label} +${e.amount.toFixed(0)}${e.nagi ? ' 凪返し' : ''}` : e.type === 'nagi' ? 'depth ' + e.depth : e.type === 'finish' ? 'grade ' + e.grade + ' dur ' + e.dur.toFixed(1) : e.type === 'windDir' ? `dir ${e.dir} along ${e.along.toFixed(2)}` : e.why || e.kind || '';
    console.log(`${(e.rt - t0).toFixed(2).padStart(6)}  B ${S.e.B.toFixed(0).padStart(3)}  ${e.type.padEnd(9)} ${x}`); } }
