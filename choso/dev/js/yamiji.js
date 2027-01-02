// 黒い画面の言葉（オーナー、2027-01-02「敵に倒されたら、倒された事が端的にわかるように、ローディングの真っ黒の画面で書いた方がいい。tips や世界観を、生成AIぽくない自然な詩的な口調で」）
//  倒れた時：上に何に倒されたか、下に一言。渡る時・読む時：.9 秒より長く待たせる時だけ、一言。docs/108 §19
//  言葉の決め：見た物・触った物だけを言う。一つの言葉に一つの事。世界を説明しない、たとえない、励まさない。遊び方は、そこに住む人が旅の者へ言う口で
const $ = id => document.getElementById(id), KEY = 'choso.yami';
/** 戦いの心得 */ const TE = ['下がるより、懐へ転がった方が助かる。', 'どんな鎧も、背中は薄い。', '息が上がったら、剣を下ろして少し歩く。', '刃が光った時に盾を出せば、弾ける。', '盾では、掴む手を止められない。', '二人来たら、細い道まで下がる。', '手つきをよく見るといい。漁師は死んでも網を打つ。', '落とした貝は、倒れた場所に残っている。次に倒れるまでは。'];
/** 道の心得 */ const MI = ['水が坂を登っていたら、その先に葬られていない人がいる。', '雨が空へ帰っていく所がある。行くなら、瓶を満たしてから。', '鐘のそばで休むと、斬った者たちも起きてくる。', '葬った人は、もう起きてこない。', '走れば聞こえる。歩けば聞こえない。', '潮を動かす鐘がある。', '翼を畳んで落ちれば、息は戻る。地面の手前で、また開けばいい。'];
/** この世界の事 */ const YO = ['死ぬ時は、貝をひとつ握っておくといい。海が見つけてくれる。', '戸を三つ打って、返事を待っている人がいる。', '目が覚めるたび、袖が濡れている。', '塩に漬かった人は、百年たっても親の顔をしている。', '灰の浜では、誰も白い布を干さない。', '王は六度泣いた。像も六つある。', '空の都へ上がった人の話は聞く。帰ってきた人の話は聞かない。', '雪の山では、空を綱で引いていた。', '墓を掘る人がいなくなると、浜が人でいっぱいになった。'];
const TO = { ochi: ['この外套は、崖の縁で広げるためにある。', '翼を畳んで落ちれば、息は戻る。地面の手前で、また開けばいい。'], obore: ['泳ぐより、潮が引くのを待つ方が早い。'] };
let tm = 0, t0 = 0, on = 0, oto = null;
/** まだ見せていない物から一つ。全部見せたら初めから */
function erabu(L) { let mi = []; try { mi = JSON.parse(localStorage.getItem(KEY) ?? '[]'); } catch { } let N = L.filter(s => !mi.includes(s)); if (!N.length) { mi = mi.filter(s => !L.includes(s)); N = L; } const s = N[Math.random() * N.length | 0]; try { localStorage.setItem(KEY, JSON.stringify([...mi, s].slice(-60))); } catch { } return s; }
/** 何に倒されたか。by：敵（name が在れば名のある者）・'ochi'・'obore'・無し */
export const nani = by => by === 'ochi' ? '落ちて死んだ' : by === 'obore' ? '溺れて死んだ' : by ? (typeof by.name === 'string' && by.name ? by.name : '敵') + 'に倒された' : '力尽きた';
/** 遊び方（TE・MI・TO）は、右下の TIPS の札へ。世界の事（YO）だけを、真ん中に札なしで置く（オーナー 2027-01-02「tips は tips と分かるように、右下などに適切なデザインで」） */
const asobi = s => !YO.includes(s), fuda = (e, s) => { if (!e) return; if (s) e.lastChild.textContent = s.replace(/。(?=.)/g, '。\n'); /* 文の切れ目で行を替える */ e.classList.toggle('on', !!s); };
function dasu(h, s) { const e = $('yami'); if (!e) return; clearTimeout(tm); const a = asobi(s); e.children[0].textContent = h; e.children[1].textContent = a ? '' : s; fuda(e.children[2], a ? s : ''); e.className = 'on'; on = 1; t0 = performance.now(); }
export const taoreta = by => dasu(nani(by), TO[by] && Math.random() < .5 ? erabu(TO[by]) : erabu(Math.random() < .6 ? TE : [...MI, ...YO]));
/** 黒を掛けた時。すぐ開くなら、何も出さない */
export const machi = () => { if (on) return; clearTimeout(tm); tm = setTimeout(() => dasu('', erabu([...MI, ...YO])), 900); };
export const kesu = () => { clearTimeout(tm); on = 0; const e = $('yami'); if (e) e.className = ''; };
/** 倒れた時の字を読む間。2.4 秒か、.7 秒を過ぎて触れたら先へ */
export const yomu = () => !on || !$('yami')?.children[0].textContent ? Promise.resolve() : new Promise(r => { const k = Math.max(0, 2400 - (performance.now() - t0)), f = () => { removeEventListener('pointerdown', g); clearTimeout(a); r(); }, g = () => { if (performance.now() - t0 > 700) f(); }, a = setTimeout(f, k); addEventListener('pointerdown', g); });
export const hitokoto = () => erabu([...MI, ...YO]);
/** 初めの読み込みの画にも一言（題の画の下） */
setTimeout(() => { const e = $('hito'); if (e && !$('load')?.classList.contains('off')) { const s = hitokoto(); if (asobi(s)) fuda($('htip'), s); else { e.textContent = s; e.className = 'on'; } } }, 600);
