// sk_flow.js（docs/121 の C：体験としての質感）：一回の通しの起伏を、R.bus の出来事でつなぐ。combat.js の規則・時計には触らない。
//   層（どれも切り替え付き。URL の ?sk= に名前を並べると切る。?sk=flow でここの層を全部切る。開発者モードにも欄がある）：
//     bossin     ボスの入り：最後の組を倒した谷で曲が遠のく → ボスが現れた所で曲が止まり、遠い鐘 → ボスが構えたコマでボスの曲が頭から入り、街の流れと色が一拍だけ沈む
//     afterglow  勝った後の静けさ：ボスのとどめで曲が抜けたまま戻らない（風と街の音だけ）→ クリアの光と結果が出る所で勝ちの曲
//     valley     谷（組の前の長い滑走）：曲が遠のき、次の相手が構えた所で戻る
//     flowcut    次のステージへ：暗転と「使わない相手の用意」を挟まず、次のステージの空の色へ溶かして読み直す
//     tempo      組の途中のとどめと、息をつく所でない組の終わり（C-3）：落車の画を 0.3 秒で切る（present.js が quickKill を聞く）。囲みの 2 人目からの構えの間は 0.6 倍（combat.js の SKT）。長い落車の画と見晴らす画は組の終わりだけに残す（docs/121 C-2）
//     siegepace  守りの区間（型 siege）を、受けるたびに詰める・回数 5 回まで（combat.js の SKS。docs/121 C-4・C-5。質感 B の層 siege＝見た目、とは別）
//     joustwhiff 擦れ違い（型 joust）：突進を避けて空を切らせた時の崩しを大きく（combat.js の SKJ・MOD.joustWhiff。C-6）
//     ring       エンドレス（環）にも tempo と valley を掛ける：層の中の 4 戦は落車の画を短く・見晴らす画なし、層の終わり（5 戦ごと）は長い画のまま＋曲が引く（C-8）
//     bossphase  ボスの形態の切り替わり：第一形を斬ると曲が引いて鐘、第二形が立ったコマで曲が戻る（C-8）
//     katateach  S2 の 4 組目の最初の「技で崩す」相手で、回り斬りの教えの止めをもう一度（combat.js の SKK。C-8）
//     bossmix    ボスの第二形で、そのステージで覚えた型 2 つを句で交互に出す（combat.js の SKM・MIX。C-10）
//   曲の音量の倍は audio.js の A.flow(v, tc)（musicGain に掛かる 1 つの倍）。曲の切り替えを待たせる口は R.skFlow.holdBoss・holdWin（audio.js が聞く）。
//   時計は R.time.real（ui.js の毎コマの更新に乗る。setTimeout を使わない＝コマ送りの撮影でも同じに進む）。
(() => {
  const R = window.RIDE; if (!R || !R.bus) return;
  const Q = R.query, B = R.bus, LKEY = 'kazekiri.sk.flow';
  const NAMES = { bossin: 'ボスの入り', afterglow: '勝った後の静けさ', valley: '谷で曲が遠のく', flowcut: '次のステージへ溶かす', tempo: '組の途中の切れ目を詰める（構えの間は読み直しで効く）', ring: 'エンドレスにも切れ目の詰めと曲の引きを掛ける', bossphase: 'ボスの形態の切り替わりの一拍', bossmix: 'ボスの第二形で型 2 つを交互に（読み直しで効く）', katateach: 'S2 の 4 組目で回り斬りの教えをもう一度（読み直しで効く）', siegepace: '守りの区間を受けるたびに詰める（読み直しで効く）', joustwhiff: '擦れ違い：避けると相手の構えが崩れる（読み直しで効く）' };
  const urlOff = new Set(String((Q && Q.get('sk')) || '').split(/[,\s]+/).filter(Boolean));
  let saved = {}; try { const o = JSON.parse(localStorage.getItem(LKEY) || 'null'); if (o && typeof o === 'object') saved = o; } catch (e) { /* 読めなくても既定で動く */ }
  const on = (n) => !(urlOff.has(n) || urlOff.has('flow') || saved[n] === 0);
  const now = () => (R.time ? R.time.real : 0);
  const F = { st: '', t: 0, k: 1, win: -1, noVista: -1, qk: -1, n: { bossin: 0, afterglow: 0, valley: 0, flowcut: 0, tempo: 0, bossphase: 0 } };
  const flow = (v, tc) => { F.k = v; const a = R.audio; if (a && typeof a.flow === 'function') try { a.flow(v, tc); } catch (e) { /* 無音でも遊べる */ } };
  const mood = (m) => { const a = R.audio; if (a && typeof a.setMood === 'function') try { a.setMood(m); } catch (e) { /* */ } };
  const fights = () => (R.combat && R.combat.FIGHTS) || [], sim = () => (R.combat && R.combat.sim ? R.combat.sim() : null);
  const plain = () => { const S = R.stages; return !!(S && S.current && !S.ring && !S.dojo); };   // ふつうのステージだけ（環・修練は対象外）
  //   エンドレス（環。C-8）：tempo と「層の終わりで曲が引く」だけ掛ける。相手 1 人が 1 組なので、層（5 戦）の終わりだけを息をつく所にする
  const ringOn = () => { const S = R.stages; return !!(S && S.current && S.ring) && on('ring'); }, RPER = () => (R.stages && R.stages.RING && R.stages.RING.per) || 5, layerEnd = (set) => (set + 1) % RPER() === 0;
  const reset = (tc) => { F.st = ''; F.win = -1; if (F.k !== 1) flow(1, tc == null ? 0.2 : tc); };
  // 一拍の沈み（街の流れと色）。main.js の FE（window.__slice.FE）の値を書くだけ＝描く物は増えない
  const dip = () => { const L = window.__slice, FE = L && L.FE; if (!FE) return; FE.flowK = Math.min(0.4, FE.flow); FE.flowT = 0; FE.flowH = 0.35; FE.flowB = 0.9; FE.satK = 0.3; FE.satT = 0; FE.satD = 0.6; FE.satR = 0.5; };
  const bossHit = () => { F.st = ''; F.n.bossin++; flow(1, 0.02); mood('boss'); dip(); B.emit('sk:beat', { kind: 'bossin' }); };

  B.on('set:clear', (d) => { if (!d || d.boss || !plain()) return; const nx = fights().find((f) => f.set === d.set + 1); if (!nx) return;
    if (nx.boss) { if (on('bossin')) { F.st = 'bossWait'; F.t = now(); flow(0.22, 0.45); } }
    else if (nx.rest > 0 && on('valley')) { F.st = 'valley'; F.t = now(); F.n.valley++; flow(0.42, 0.5); } });
  B.on('duel:start', (d) => { if (!d) return;
    if (d.restart || d.retry || (!plain() && !ringOn())) { reset(); return; }
    if (d.kind === 'boss' && F.st === 'bossWait') { F.st = 'bossIn'; F.t = now(); flow(0, 0.06); B.emit('juice', { kind: 'bossentry' }); } });   // audio.js の bossEntry：曲と風が止まり、遠い鐘（前からある音。出す所が無かった）
  B.on('k', (ev) => { if (!ev) return; const t = ev.type;
    if (t === 'arrived') { if (F.st === 'bossIn') bossHit(); else if (F.st === 'valley') { F.st = ''; flow(1, 0.3); } return; }
    if (t === 'defeat') { reset(0.05); return; }
    // bossphase（C-8）：ボスの形態の切り替わりに一拍。第一形を斬ったコマで曲が引き、鐘（audio.js の bossEntry）と質感 B の「ボスの登場」の沈み（juice の bossentry を拾う）→ 第二形が立ったコマ（k の phase）で曲が戻り、流れと色の一拍・B の拍（sk:beat）。
    //   今ある物を呼ぶだけ（新しいカメラ・音は作らない）。S5 は stage5.js が同じ瞬間に自分の演出（眼に入る・風が止む）を持つので掛けない
    if (t === 'issen' && !ev.final && plain() && on('bossphase') && R.stages.n !== 5) { const S = sim(), fs = fights(); if (S && S.ei === fs.length - 1 && fs[S.ei] && fs[S.ei].boss && F.st === '') { F.st = 'phase'; F.t = now(); F.n.bossphase++; flow(0.15, 0.2); B.emit('juice', { kind: 'bossentry' }); } return; }
    if (t === 'phase') { if (F.st === 'phase') { F.st = ''; flow(1, 0.02); dip(); B.emit('sk:beat', { kind: 'bossin', phase: 2 }); } return; }
    if (t === 'issen' && ev.final && plain() && on('afterglow')) { const S = sim(), fs = fights(); if (S && S.ei === fs.length - 1 && fs[S.ei] && fs[S.ei].boss) { F.st = 'after'; F.t = now(); F.n.afterglow++; flow(0, 0.12); } } });
  B.on('stage:clear', () => { if (F.st === 'after') F.win = now() + 1.25; });   // 結果（meta.js）は 1.4 秒後から出る。勝ちの曲はその直前に入れる
  B.on('title', () => reset(0));
  const tick = () => { const t = now();
    // 落車の画を短く切った後：倒れた体を軽い代役（chars.js の stand。4 回の描画）へ替える。長い画の間は次の相手が代役だった（present.js）が、画が明けると両方が本体になり、描く回数が 145 を越える（qa_stage S4 で 147〜148）
    if (F.qk > 0) { const L = window.__slice, c = L && L.corpse, cam = L && L.cam; if (t > F.qk) F.qk = -1; else if (c && cam && !cam.cine && !c.disposed && c !== R.enemy && c.stand && !c.standOn && c.root && c.root.visible) { c.stand(true); F.qk = -1; } }
    if (F.noVista > 0) { const L = window.__slice, cam = L && L.cam; if (cam && cam.vistaQ) cam.vistaQ = null; if (t > F.noVista) F.noVista = -1; }
    if (F.win > 0 && t >= F.win) { F.win = -1; F.st = ''; flow(1, 0.01); mood('win'); B.emit('sk:beat', { kind: 'win' }); }
    if (F.st === 'bossIn' && t - F.t > 4) bossHit();                       // 安全：構えの出来事が来なかった
    if ((F.st === 'bossWait' || F.st === 'valley') && t - F.t > 14) reset();   // 安全：谷が明けなかった
    if (F.st === 'phase' && t - F.t > 6) reset();                              // 安全：第二形の出来事が来なかった
    if (F.st === 'after' && F.win < 0 && t - F.t > 9) { F.st = ''; flow(1, 0.3); mood('win'); } };
  if (R.ui && typeof R.ui.update === 'function') { const u0 = R.ui.update; R.ui.update = (rdt) => { u0(rdt); try { tick(); } catch (e) { console.error('[sk_flow]', e); } }; }

  // 見晴らす画（cam.js が set:clear で予約する）を出さない組の終わり：cam.js より先に出来事を受けるので、次のコマから 1.5 秒のあいだ予約を消す
  //   C-3：組の終わりの切れ目も詰める。長い落車の画と見晴らす画を残すのは「息をつく所」だけ＝次の組の前に谷がある・次がやり直しの区切り・次がボス。他の組の終わりは短く
  const longEnd = (set) => { const fs = fights(), i = fs.findIndex((f) => f.set === set + 1); if (i < 0) return true; const nx = fs[i]; return !!nx.boss || nx.rest > 0 || (fs.checkpoints || []).includes(i); };
  B.on('set:clear', (d) => { if (d && !d.boss && plain() && on('tempo') && !longEnd(d.set)) F.noVista = now() + 1.5; });
  B.on('set:clear', (d) => { if (!d || d.boss || !ringOn()) return; if (!layerEnd(d.set)) { if (on('tempo')) F.noVista = now() + 1.5; } else if (on('valley')) { F.st = 'valley'; F.t = now(); F.n.valley++; flow(0.42, 0.5); } });
  const K = R.skFlow = { on, names: NAMES, state: () => ({ st: F.st, k: F.k, n: Object.assign({}, F.n) }) };
  // audio.js が聞く口：ボスの曲・勝ちの曲への切り替えを、ここが入れるまで待たせる
  K.holdBoss = (d) => !!d && d.kind === 'boss' && !d.retry && !d.restart && (F.st === 'bossWait' || F.st === 'bossIn');
  K.holdWin = () => F.st === 'after';
  // present.js のとどめの画が聞く口：このとどめは落車の画を短く切るか。組の途中（次の相手が同じ組）と、最後の組へ入る切れ目
  K.quickKill = (S) => { if (S && ringOn() && on('tempo')) { const rr = fights()[S.ei], qr = !!rr && !rr.boss && !layerEnd(rr.set); if (qr) { F.n.tempo++; F.qk = now() + 4; } return qr; } if (!S || !plain() || !on('tempo')) return false; const rd = fights()[S.ei]; if (!rd || rd.boss) return false; const q = !rd.lastOfSet || !longEnd(rd.set); if (q) { F.n.tempo++; F.qk = now() + 4; } return q; };
  // main.js のクリアの幕が聞く口：読み直す先がある時は、暗転と用意を挟まずに次の空の色へ（home.js の leaveTo＝ホームへ戻る時と同じ溶かし方）。受けたら true
  K.next = (d) => { const S = R.stages, H = R.home; if (!on('flowcut') || !plain() || !H || typeof H.leaveTo !== 'function') return false;
    let n = S.after ? (S.after((d && d.stage) || S.n) || S.max + 1) : ((d && d.stage) || S.n) + 1; while (n <= S.max && !S.defs[n]) n++;   // 次＝遊ぶ順の表（docs/137 §5.0）
    const has = !!S.defs[n]; if (!has) return false;   // 最後のステージの後は溶かさない：stages.advance（stage5.js の終幕）へ任せる（docs/125 §14）
    F.n.flowcut++; H.leaveTo(location.pathname + (has ? '?stage=' + n : ''), has ? n : (S.next ? S.next() : 1)); return true; };
  // 開発者モードの欄（dev.js が操作盤を作る時に R.devExt を順に呼ぶ）
  (R.devExt = R.devExt || []).push(({ sec, line, el, root }) => { sec('体験の質感（sk_flow.js）');
    const info = el('pre'); const show = () => { info.textContent = `状態 ${F.st || '-'}　曲の倍 ${F.k}　出た回数 ${Object.keys(F.n).map((k) => k + ' ' + F.n[k]).join('・')}${urlOff.size ? '\nURL で切っている：' + [...urlOff].join(',') : ''}`; };
    const r = line(); for (const n of Object.keys(NAMES)) { const b = el('button', 'b' + (on(n) ? ' on' : ''), NAMES[n], () => { saved[n] = on(n) ? 0 : 1; if (saved[n]) { urlOff.delete(n); urlOff.delete('flow'); } try { localStorage.setItem(LKEY, JSON.stringify(saved)); } catch (e) { /* 覚えられなくても今は効く */ } b.classList.toggle('on', on(n)); if (!on(n)) reset(); show(); }); r.appendChild(b); }
    root.appendChild(info); show(); });
})();
