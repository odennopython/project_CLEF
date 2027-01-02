// 黒い画面の言葉（オーナー、2027-01-02「敵に倒されたら、倒された事が端的にわかるように、ローディングの真っ黒の画面で書いた方がいい。tips や世界観を、生成AIぽくない自然な詩的な口調で」）
//  倒れた時：上に何に倒されたか、下に一言。渡る時・読む時：.9 秒より長く待たせる時だけ、一言。docs/108 §19
//  言葉の決め（オーナー 2027-01-02「Tipsがとても不自然な日本語で生成aiの匂いがすごい」で書き直し。docs/108 §19）：
//   TIPS は手引きの文。何をすると、どうなるか。画の中で使う言葉（スタミナ・防御・ジャストガード・滑空）だけで書き、誰かの語り口にしない
//   世界の言葉は、品の銘と同じ、乾いた伝聞。見た者の感想・呼びかけ・謎かけを書かない
const $ = id => document.getElementById(id), KEY = 'choso.yami';
/** 戦いの手引き */ const TE = ['攻撃を受ける直前に防御すると、ジャストガードになる。スタミナを失わず、敵の体勢を崩せる。', '掴み攻撃は防御できない。回避が有効。', '防御中にスタミナが尽きると、体勢を崩される。', '攻撃を重ねると、敵の体勢が崩れる。崩れた敵には大きなダメージを与えられる。', '気づかれていない敵を背後から攻撃すると、威力が大きく上がる。', 'スタミナは、攻撃や回避を控えている間に回復する。', '攻撃を最大まで溜めると、武器ごとの技が出る。', '両手持ちは攻撃の威力が上がる。ただし、盾は使えない。', '空中で攻撃すると、落下攻撃になる。', '倒れると、持っていた貝をその場に落とす。取り戻す前に再び倒れると、失われる。'];
/** 道の手引き */ const MI = ['坂を登る水は、葬られていない者の居場所へ流れている。', '空へ昇る雨の下には、その土地の主がいる。', '鐘で休むと、体力と回復薬が戻る。同時に、倒した敵も復活する。', '葬った相手は、鐘で休んでも復活しない。', '潮の高さを変える鐘がある。潮が引くと、通れる道が現れる。', '滑空中に翼を畳むと、落下する代わりにスタミナが回復する。', '滑空中にスタミナが尽きると、急速に落下する。', '制圧した砦では、狼煙を上げられる。煙のそばでは回復薬が補充される。', '泳いでいる間は、スタミナを消費し続ける。'];
/** この世界の事 */ const YO = ['死者の手に貝を握らせるのは、海辺の古い弔いである。', '王は六度泣いたという。巨像もまた、六体ある。', '塩に漬けられた死者は、百年を経ても朽ちない。', '灰の浜に、白い布を干す者はいない。', '雪の山の民は、空を綱で引き寄せようとした。', '空の都へ昇った者は多い。戻った者の話は残っていない。', '墓を掘る者が絶え、浜は死者で埋まった。', '戸を三度叩き、返事を待ち続ける者がいる。'];
const TO = { ochi: ['空中でジャンプすると、滑空できる。', '滑空中に翼を畳むと、落下する代わりにスタミナが回復する。'], obore: ['泳いでいる間は、スタミナを消費し続ける。', '潮の高さを変える鐘がある。潮が引くと、通れる道が現れる。'] };
/** その主に倒された時だけ。名の一部 → 手引き */ const NU = [['オルセイン', '聴罪の母オルセインは目が見えず、音で居場所を探る。動きを止めると、見失う。']];
let tm = 0, t0 = 0, on = 0, oto = null;
/** まだ見せていない物から一つ。全部見せたら初めから */
function erabu(L) { let mi = []; try { mi = JSON.parse(localStorage.getItem(KEY) ?? '[]'); } catch { } let N = L.filter(s => !mi.includes(s)); if (!N.length) { mi = mi.filter(s => !L.includes(s)); N = L; } const s = N[Math.random() * N.length | 0]; try { localStorage.setItem(KEY, JSON.stringify([...mi, s].slice(-60))); } catch { } return s; }
/** 何に倒されたか。by：敵（name が在れば名のある者）・'ochi'・'obore'・無し */
export const nani = by => by === 'ochi' ? '落ちて死んだ' : by === 'obore' ? '溺れて死んだ' : by ? (typeof by.name === 'string' && by.name ? by.name : '敵') + 'に倒された' : '力尽きた';
/** 遊び方（TE・MI・TO）は、右下の TIPS の札へ。世界の事（YO）だけを、真ん中に札なしで置く（オーナー 2027-01-02「tips は tips と分かるように、右下などに適切なデザインで」） */
const asobi = s => !YO.includes(s), fuda = (e, s) => { if (!e) return; if (s) e.lastChild.textContent = s.replace(/。(?=.)/g, '。\n'); /* 文の切れ目で行を替える */ e.classList.toggle('on', !!s); };
function dasu(h, s) { const e = $('yami'); if (!e) return; clearTimeout(tm); const a = asobi(s); e.children[0].textContent = h; e.children[1].textContent = a ? '' : s; fuda(e.children[2], a ? s : ''); e.className = 'on'; on = 1; t0 = performance.now(); }
export const taoreta = by => { const n = NU.find(([k]) => typeof by?.name === 'string' && by.name.includes(k)); dasu(nani(by), n ? n[1] : TO[by] ? erabu(TO[by]) : erabu(Math.random() < .7 ? TE : YO)); };
/** 黒を掛けた時。すぐ開くなら、何も出さない */
export const machi = () => { if (on) return; clearTimeout(tm); tm = setTimeout(() => dasu('', erabu([...MI, ...YO])), 900); };
export const kesu = () => { clearTimeout(tm); on = 0; const e = $('yami'); if (e) e.className = ''; };
/** 倒れた時の字を読む間。2.4 秒か、.7 秒を過ぎて触れたら先へ */
export const yomu = () => !on || !$('yami')?.children[0].textContent ? Promise.resolve() : new Promise(r => { const k = Math.max(0, 2400 - (performance.now() - t0)), f = () => { removeEventListener('pointerdown', g); clearTimeout(a); r(); }, g = () => { if (performance.now() - t0 > 700) f(); }, a = setTimeout(f, k); addEventListener('pointerdown', g); });
export const hitokoto = () => erabu([...MI, ...YO]);
/** 初めの読み込みの画にも一言（題の画の下） */
setTimeout(() => { const e = $('hito'); if (e && !$('load')?.classList.contains('off')) { const s = hitokoto(); if (asobi(s)) fuda($('htip'), s); else { e.textContent = s; e.className = 'on'; } } }, 600);
