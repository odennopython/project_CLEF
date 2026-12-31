// 端末への保存（docs/111）：満杯で書けない時は、控え（.b）と壊れた写し（.bad）を空けて書き直す。それでも書けなければ印を立て、本体が一度だけ知らせる
export const KN = { ng: 0 };
export function kaku(k, j) {
  for (const x of [null, k + '.b', k + '.bad', 'choso.v2.b', 'choso.arms.v1.b']) try { if (x) localStorage.removeItem(x); localStorage.setItem(k, j); KN.ng = 0; return true; } catch { }
  KN.ng = 1; return false;
}
const mono = v => !!v && typeof v === 'object' && !Array.isArray(v), kazu = v => typeof v === 'number' && Number.isFinite(v);
/** 崩れた欄だけを捨てる。base：初めの形（数・字・並びは、初めと違う型なら初めへ戻す）。MONO：物でなければならない欄 */
export function kuzure(S, base, MONO) {
  for (const k in base) { const b = base[k], v = S[k]; if (b === null) continue; if (Array.isArray(b) ? !Array.isArray(v) : typeof b === 'number' ? !kazu(v) : typeof b === 'string' ? typeof v !== 'string' : !mono(v)) S[k] = structuredClone(b); }
  for (const k of MONO) if (k in S && !mono(S[k])) delete S[k];
}

/** 武具の保存（choso.arms.v1）：読んだ直後に、全部の欄を型と範囲で見て、崩れた欄だけを初めへ戻す。品の名が表に在るかは、表が届いてから arms.js・gear.js が見る */
const seisu = (v, a, b) => kazu(v) ? Math.min(b, Math.max(a, Math.floor(v))) : a, jiL = v => [...new Set(v.filter(i => typeof i === 'string' && i))];
export function bugu(S) {
  kuzure(S, { hand: 'hyouchaku', own: ['hyouchaku'], spells: [], spellOwn: [], charms: [], charmOwn: [], spirit: 'tomo', spiritOwn: ['tomo'], si: 0, skill: {}, forge: {}, stone: 0, sh: { st: 0, hp: 0 }, yOwn: ['hyouchaku_g'], yo: 'hyouchaku_g', tate: '' }, ['mei']);
  for (const k of ['own', 'spells', 'spellOwn', 'charms', 'charmOwn', 'spiritOwn', 'yOwn']) S[k] = jiL(S[k]); for (const [k, v] of [['own', 'hyouchaku'], ['yOwn', 'hyouchaku_g'], ['spiritOwn', 'tomo']]) if (!S[k].includes(v)) S[k].unshift(v);
  S.si = seisu(S.si, 0, 9); S.stone = seisu(S.stone, 0, 9999); S.sh = { st: seisu(S.sh.st, 0, 40), hp: seisu(S.sh.hp, 0, 40) }; if (Array.isArray(S.ishi)) S.ishi = [0, 1, 2].map(i => seisu(S.ishi[i], 0, 9999)); else delete S.ishi; /* 無ければ、古い stone を kitae.js の ishi() が移す */ for (const k in S.forge) if (!(S.forge[k] = seisu(S.forge[k], 0, 10))) delete S.forge[k]; for (const k in S.skill) if (typeof S.skill[k] !== 'string') delete S.skill[k];
  if (!S.yOwn.includes(S.yo)) S.yo = S.yOwn[0]; if (S.last !== undefined && typeof S.last !== 'string') delete S.last; if (S.wear !== null && typeof S.wear !== 'string') S.wear = null; if ('moved' in S && S.moved !== 1) delete S.moved; if (S.mei) { const own = Array.isArray(S.mei.own) ? jiL(S.mei.own) : []; S.mei = { ...S.mei, own, on: own.includes(S.mei.on) ? S.mei.on : '' }; } return S;
}

/** 続きの覚え：落ちても失わないための小さな一枚（場所・命・瓶・名残・鐘で休むまでに倒した敵）。1.2 秒ごとに、変わっていれば書く。品や鐘が増えた分もここへ載せるので、大きな本体（遊び尽くして 64KB）を書くのは 10 秒ごとと、節目だけ */
const TK = 'choso.tsugi'; let tk0 = '', tn = -1, tj = '[]', taoL = [];
const taoJ = D => { if (D.size !== tn) { tn = D.size; tj = JSON.stringify([...D].filter(k => !k.startsWith('sora9_')).slice(-1500)); } return tj; };
const NA = ['got', 'slain', 'open', 'keys', 'bells'], n0 = {};
/** 本体を書いた：ここから後に増えた分だけを、覚えに載せる */
export const kaita = n => Object.assign(n0, n), nagasa = S => Object.fromEntries(NA.map(k => [k, S[k].length]));
const mashi = S => { let o = ''; for (const k of NA) if (S[k].length > (n0[k] ?? 1e9)) o += `${o && ','}"${k}":${JSON.stringify(S[k].slice(n0[k]))}`; return o; };
export function tsugi(S, D) { const j = `{"id":${JSON.stringify(S.id9)},"m":{${mashi(S)}},"e":${+S.echo || 0},"at":${JSON.stringify(S.at ?? null)},"tao":${taoJ(D)}`; if (j === tk0) return; tk0 = j; kaku(TK, `${j},"t":${Date.now()}}`); }
/** 開いた時：本体より新しい覚えが同じ旅の物なら、場所・命・瓶・名残をそちらから取る */
export function tsugiYomu(S) { let q = null; try { q = JSON.parse(localStorage.getItem(TK)); } catch { } if (mono(q) && S.id9 && q.id === S.id9) { if (Array.isArray(q.tao)) taoL = q.tao.filter(k => typeof k === 'string'); if (q.t >= (S.t9 ?? 0)) { if (kazu(q.e)) S.echo = q.e; S.at = q.at; if (mono(q.m)) for (const k of NA) if (Array.isArray(q.m[k]) && Array.isArray(S[k])) for (const v of q.m[k]) if (!S[k].includes(v)) S[k].push(v); } } S.id9 ??= Math.random().toString(36).slice(2, 9); }
export const taoreta = () => taoL;
