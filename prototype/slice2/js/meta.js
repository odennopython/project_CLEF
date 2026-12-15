// meta.js（docs/110 §4・§7）：成長と通貨。Lv・経験値・玉鋼と、その保存・結果の画面・ホームと遊びの画面の状態表示・「玉鋼を買う」画面・開発者モードの欄。
//   口（他の担当が使う。名前と意味は §7 で固定＝変えない）：
//     R.meta.lv()・xp()（今の Lv の中の経験値）・tama()・add(kind, n, why)（kind＝'xp'|'tama'）・spend(n, why)→bool・stats()→{life, guard}・purchase(packId)→Promise<{ok, reason}>
//     出来事（R.bus）：'meta:lv' { lv, from, reward }・'meta:tama' { tama, d, why }
//   保存：localStorage 'kazekiri.meta.v1'（進行 'kazekiri.progress.v1' は stages.js のまま触らない）。壊れた保存・古い版・手で書き換えた保存は、型を確かめて作り直す。
//   経験値の入り方：相手を倒す（combat.js の 'finish' を R.bus の 'k' から拾う）。雑魚＜番＜ボス、ステージが奥ほど多い。決めの格（冴え＝無傷・凪＝一拍で崩した）で上乗せ。
//   曲線は tools/meta_curve.js で bot の撃破の数を測って決めた（表は docs/117-growth.md）。
//   クラシックのスクリプト：core.js・stages.js・home.js の後に読む（combat.js・dev.js・main.js より前でも後でもよい：口は呼ばれた時に読む）。描画なしの模擬（tools/meta_curve.js）からも require する。
(() => {
  'use strict';
  const R = window.RIDE = window.RIDE || {}, Q = R.query = R.query || new URLSearchParams(location.search);
  const KEY = 'kazekiri.meta.v1', MAX = 60;
  const UI3 = Q.get('ui3') !== '0';   // P3（docs/129）：言葉を絞った形。?ui3=0 で前
  const UI4 = Q.get('ui4') !== '0';   // docs/131：初めて読む人の目での直し。?ui4=0 で前
  const LB = (k, txt) => (R.icons && R.icons.on ? R.icons.tag(k) : txt);   // 概念の印（js/icons.js）。?ui4=0 で前の字
  const LVMAX = UI4 ? 'Lv 最大' : 'Lv は最大です', FORGE = UI4 ? '鍛冶場' : '鍛冶場で打つ', HOMEL = UI4 ? 'ホーム' : 'ホームへ', NEXTL = UI4 ? '次のステージ' : '次のステージへ', RINGL = UI4 ? '飆' : '飆へ';   /* 文言（docs/141 D-3）：具体的な場所は「に」 */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const emit = (e, d) => { if (R.bus && R.bus.emit) R.bus.emit(e, d); };

  // ───────────────────────── 表（docs/117 に同じ表と根拠） ─────────────────────────
  // 経験値：撃破 1 の基本（雑魚・番・ボス）× ステージの倍（奥ほど多い）× 決めの格（普通・冴え＝無傷・凪＝一拍で崩した）
  const XP = { zako: 8, ban: 20, boss: 150 }, XPST = { 0: 1, 1: 1, 2: 1.6, 3: 2.4, 4: 3.4, 5: 4.6 }, GRADE = [1, 1.3, 1.6];
  const ringK = (layer) => 3 + 0.35 * layer;   // エンドレス：層が深いほど（ステージ 3〜5 並みから始まる）
  // 次の Lv までに要る経験値（Lv L → L+1）。序盤は 1 戦（約 1 ステージの 1/15）で 1 Lv、中盤はステージ 1 本で 2〜3 Lv、終盤は数十戦で 1 Lv
  const EARLY = [0, 20, 24, 28, 34, 42, 54, 72, 100, 150, 210, 280, 360, 440];   // Lv 1〜13：序盤（ステージ 1 の番 1 人＝約 25）から、ステージ 2〜3 の伸びへつなぐ
  //   Lv 14 からは docs/120 §0.3 の式（前の式に、Lv 13 から 8 Lv かけて 0.8√(L/13) 倍へ寄せる係数を掛ける。Lv 60 まで計 216,984）
  const needOf = (L) => { if (L < EARLY.length) return EARLY[L];
    const b = 40 * L + (L > 19 ? 3.5 * (L - 19) * (L - 19) : 0);
    return Math.round(b * (1 + (0.8 * Math.sqrt(L / 13) - 1) * Math.min(1, (L - 12) / 8)) / 10) * 10; };
  const NEED = [0]; for (let L = 1; L < MAX; L++) NEED[L] = needOf(L);
  // 命・構えの倍（Lv 1→60 で 1.0→1.6）。前寄せの折れ線：Lv 1〜10 は 1 Lv で約 +3.3%、10〜30 は +1%、30〜60 は +0.33%（最初は上がりやすく、だんだん上がりにくく。docs/117 §4）
  const STAT = [[1, 1], [10, 1.3], [30, 1.5], [60, 1.6]];
  // 高難易度（docs/161 §15、統括の決め 2026-12-14 (b)）：守りの伸びを縮める（Lv 60 で 1.6 → 1.2。折れ線の形はそのまま、伸びを 1/3 に）。威力の伸び（刀）は残す。?hard=0（?moves=0）で前、試し ?hk_lv=上限
  const HLV = Q.get('hard') === '0' || Q.get('moves') === '0' || Q.get('hardlv') === '0' ? 0 : +(Q.get('hk_lv') || 1.2);   /* ?hardlv=0 でこれだけ外す（成長の手応えに触れるので、オーナーの返事待ち。統括 2026-12-14） */
  const statOf = (lv) => { const k = statOf0(lv); return HLV ? 1 + (k - 1) * (HLV - 1) / (STAT[STAT.length - 1][1] - 1) : k; };
  const statOf0 = (lv) => { lv = clamp(lv, 1, MAX); for (let i = 1; i < STAT.length; i++) { const [a, va] = STAT[i - 1], [b, vb] = STAT[i]; if (lv <= b) return va + (vb - va) * (lv - a) / (b - a); } return STAT[STAT.length - 1][1]; };
  // 玉鋼（鍛冶：一振り・十振りの値段は R.forge.RULE から読む。今は 100・800。docs/117 §3）。撃破・再クリア・層の量は docs/120 §0.1 の最終値（前の半分）
  const TAMA = {
    kill: { zako: 1, ban: 2, boss: 12 },                        // 撃破ごと（少し）
    first: { 1: 220, 2: 300, 3: 360, 4: 420, 5: 500 },          // 初回クリア（大）
    again: { 1: 45, 2: 55, 3: 65, 4: 75, 5: 85 },           // 2 回目以降のクリア（小）
    mile: { 5: 100, 10: 200, 20: 300, 30: 400, 40: 500, 50: 700, 60: 1500 },   // 節目の Lv
    layer: (L) => 10 + 3 * L, layerBest: 30, ringAll: 1500,
    tsuji: (k) => 30 + 10 * k, tsujiBest: 60,   // 飆（end.js、docs/150 §18.13）：辻を越える（毎回）、最深の辻を越えた時の上乗せ。1 辻＝5 組（約 15 戦）なので、環の 1 層（5 戦）の約 3 倍     // エンドレス：層を越える（毎回）、自己最高の層を越えた時の上乗せ、30 層を通した
  };
  // 「玉鋼を買う」の包み（値段は仮。iOS アプリでは App Store の値段を iap.js から読む。Web では purchase() は開発者モードでだけ成功）
  //   量と値段の案は docs/114 §3（app/iap.config.json）に揃える。アプリでは量を R.iap.packs から読む（付与する量と画面の量を一つの表に）。画面では鍛冶の回数に直して見せる
  const PACKS = [
    { id: 'tama_s', tama: 120, bonus: 0, yen: 160 },
    { id: 'tama_m', tama: 650, bonus: 0, yen: 800 },
    { id: 'tama_l', tama: 1400, bonus: 0, yen: 1600 },
    { id: 'tama_xl', tama: 4200, bonus: 0, yen: 4500 },
  ];
  const syncPacks = () => { const ip = R.iap && R.iap.packs; if (!ip || !ip.length) return; for (const pk of PACKS) { const q = ip.find((x) => x && x.packId === pk.id); if (q && q.tama > 0) { pk.tama = q.tama | 0; pk.bonus = 0; } } };

  // ───────────────────────── 保存 ─────────────────────────
  const fresh = () => ({ v: 1, lv: 1, xp: 0, total: 0, tama: 0, paid: 0, first: {}, ms: {}, ringBest: 0, bought: 0, tipStat: 0, spent: { m: '', yen: 0 } });   // spent：今月この端末で使った額（端末の中だけ。送らない。docs/120 §10.3）
  const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  const int = (x, a, b) => (typeof x === 'number' && isFinite(x) ? clamp(Math.floor(x), a, b) : a);
  const fill = (o) => { const r = fresh();   // 型を確かめて作り直す（版 1 の欄だけを読む。知らない欄は捨てる）
    r.lv = int(o.lv, 1, MAX); r.xp = r.lv >= MAX ? 0 : int(o.xp, 0, NEED[r.lv] - 1); r.total = int(o.total, 0, 1e9); r.tama = int(o.tama, 0, 1e8); r.paid = Math.min(r.tama, int(o.paid, 0, 1e8));   /* 有償の玉鋼（docs/171 §1.5）。paid の欄が無い前の保存は、全部を無償とみなす */ r.ringBest = int(o.ringBest, 0, 30); r.bought = int(o.bought, 0, 1e6); r.tipStat = o.tipStat ? 1 : 0;
    r.spent = o.spent && typeof o.spent === 'object' && typeof o.spent.m === 'string' ? { m: o.spent.m.slice(0, 7), yen: int(o.spent.yen, 0, 1e9) } : { m: '', yen: 0 };
    for (const f of ['first', 'ms']) if (isObj(o[f])) for (const k of Object.keys(o[f])) if (/^[0-9]{1,3}$/.test(k) && o[f][k]) r[f][k] = 1;
    return r; };
  const read = () => { if (Q.has('fresh')) return fresh(); if (window.KZKEEP) { const o = window.KZKEEP.read(KEY, isObj); return o ? fill(o) : fresh(); }   // 読めない時は最後に読めた控えから（savekeep.js、docs/155）。古い版も読める欄だけ読む（下と同じ）
    let raw = null; try { raw = localStorage.getItem(KEY); } catch (e) { return fresh(); }
    if (!raw) return fresh(); let o = null; try { o = JSON.parse(raw); } catch (e) { o = null; }
    if (!isObj(o)) { try { localStorage.setItem(KEY + '.bad', String(raw).slice(0, 4000)); } catch (e) { /* 写しを残せなくても読み直す */ } return fresh(); }   // 壊れた保存：写しを残して、最初から
    return fill(o); };   // 古い版（v が無い・違う）も、読める欄だけ読む
  // 有償と無償の玉鋼（docs/171 §1.5、docs/120 §6。資金決済法の前払式支払手段は、有償で買った分の未使用残高で判断する）：
  //   保存は tama（合計。画面は今のままこの 1 つの数）と paid（そのうち有償）の 2 つ。無償＝tama − paid。0 ≤ paid ≤ tama を保つ。
  //   有償に数えるのは、App Store の購入（'iap'）と開発者モードの試しの購入（'buy'）と開発者の口（M.dev.addPaid）だけ。Web の「テスト購入（無料）」は支払いが無いので無償。
  //   使う順：SPEND（'paid'＝有償を先、'free'＝無償を先）。決めは統括（docs/134 の報告の案）。?tamaorder=free|paid で切り替えて試せる
  const PAIDWHY = /^(iap|buy|dev-paid)$/, SPEND = Q.get('tamaorder') === 'free' ? 'free' : 'paid';
  let lastSpend = null;   // 直前の支払いの内訳（鍛冶の打ち損じの戻し 'forge:undo' で、同じ内訳に戻す）
  const P = read(); let saveOk = null;
  const write = () => { try { const js = JSON.stringify(P); if (window.KZKEEP) window.KZKEEP.write(KEY, js); else localStorage.setItem(KEY, js); saveOk = true; } catch (e) { saveOk = false; } return saveOk; };

  // ───────────────────────── 口 ─────────────────────────
  const M = R.meta = {};
  M.MAX = MAX; M.NEED = NEED; M.XP = XP; M.XPST = XPST; M.GRADE = GRADE; M.TAMA = TAMA; M.PACKS = PACKS; M.statOf = statOf; M.save = P; M.saved = () => saveOk;
  M.lv = () => P.lv;
  M.xp = () => P.xp;
  M.need = (lv) => (lv == null ? (P.lv >= MAX ? 0 : NEED[P.lv]) : lv >= MAX ? 0 : NEED[clamp(lv | 0, 1, MAX - 1)]);
  M.total = () => P.total;
  M.tama = () => P.tama;
  M.wallet = () => ({ total: P.tama, paid: P.paid, free: P.tama - P.paid, order: SPEND });   // 有償の残高を読む口（後で出す表示・資金決済法の基準日の残高の目安。端末の中だけ）
  M.stats = () => { const k = statOf(P.lv); return { life: k, guard: k }; };
  // 経験値と玉鋼を足す。kind＝'xp'|'tama'。why は記録と結果の画面の内訳（'kill'・'clear'・'first'・'mile'・'layer'・'buy'・'dev' など）
  M.add = (kind, n, why) => { n = Math.floor(+n || 0); if (n <= 0) return 0; why = why || '';
    if (kind === 'tama') { const t0 = P.tama; P.tama = Math.min(1e8, P.tama + n); const got = P.tama - t0; if (PAIDWHY.test(why || '')) P.paid = Math.min(P.tama, P.paid + got); else if (why === 'forge:undo' && lastSpend && lastSpend.n === n) { P.paid = Math.min(P.tama, P.paid + lastSpend.paid); lastSpend = null; } write(); tally('tama', n, why); emit('meta:tama', { tama: P.tama, d: n, why }); return n; }
    if (kind !== 'xp') return 0;
    P.total = Math.min(1e9, P.total + n); tally('xp', n, why); if (P.lv >= MAX) { write(); return n; }
    let left = n; while (left > 0 && P.lv < MAX) { const need = NEED[P.lv] - P.xp; if (left < need) { P.xp += left; left = 0; break; } left -= need; P.xp = 0; lvUp(P.lv + 1); }
    if (P.lv >= MAX) P.xp = 0; write(); return n; };
  const lvUp = (to) => { const from = P.lv; P.lv = to; let reward = 0; if (TAMA.mile[to] && !P.ms[to]) { P.ms[to] = 1; reward = TAMA.mile[to]; P.tama = Math.min(1e8, P.tama + reward); tally('tama', reward, 'mile'); }
    write(); emit('meta:lv', { lv: to, from, reward }); if (reward) emit('meta:tama', { tama: P.tama, d: reward, why: 'mile' }); };
  // 使う（刀と鍛冶の担当）。足りなければ何もせず false
  M.spend = (n, why) => { n = Math.floor(+n || 0); if (n <= 0 || P.tama < n) return false; const free = P.tama - P.paid, fromPaid = SPEND === 'paid' ? Math.min(P.paid, n) : Math.max(0, n - free); P.paid -= fromPaid; lastSpend = { n, paid: fromPaid }; P.tama -= n; write(); emit('meta:tama', { tama: P.tama, d: -n, why: why || 'spend' }); return true; };
  // 開発者モード：?dev で開いた時か、隅の長押しで操作盤を一度でも開いた後（dev.js の欄が作られた時に立つ）
  M.xpRate = () => (P.lv >= MAX ? 1 : clamp(P.xp / M.need(), 0, 1));   // ホームの経験値の線（0〜1）
  M.devMode = () => Q.has('dev') || !!M._devOn;
  // 購入の口。iOS アプリでは js/iap.js（docs/114 §4）が StoreKit へつなぎ、玉鋼の付与も iap.js が R.meta.add('tama', n, 'iap') で行う（ここでは足さない）。
  //   Web では R.iap.route() が null＝今まで通り：通常は「準備中」、開発者モードでだけ買えた時の流れを試せる
  M.purchase = (packId) => { const viaStore = R.iap && R.iap.route(packId); if (viaStore) return viaStore;
    const pk = PACKS.find((p) => p.id === packId);
    if (!pk) return Promise.resolve({ ok: false, reason: 'unknown_pack' });
    const grant = () => { P.bought++; noteSpend(pk.yen); M.add('tama', pk.tama + pk.bonus, 'buy'); return { ok: true, packId: pk.id, tama: pk.tama + pk.bonus }; };
    // GA（docs/135）：ブラウザ（Web、R.iap.native が false）では、包みを何回でも「テスト購入（無料）」で足せる。支払いは無い＝今月使った額にも数えない。iOS のアプリは上の StoreKit の口（route）で、ここへ来ない（docs/114）
    if (!M.devMode() && !(R.iap && R.iap.native)) return new Promise((res) => setTimeout(() => { M.add('tama', pk.tama + pk.bonus, 'web-test'); res({ ok: true, packId: pk.id, tama: pk.tama + pk.bonus, webTest: true }); }, 250));
    if (!M.devMode()) return Promise.resolve({ ok: false, packId, reason: 'web' });
    return new Promise((res) => setTimeout(() => res(grant()), 450)); };   // 開発者モード：買えた時の流れを試す（0.45 秒の待ち＝本物の確認の代わり）
  // 今月使った額（端末の中だけで数える。外へは送らない。月が変わったら 0 から。docs/120 §10.3）。
  //   アプリ：iap.js の 'iap:granted'（後から届いた購入も含む）で、App Store の値段（無ければ仮の値段）を足す。Web の開発者モードの試しの購入も、流れを見るために数える
  const monthKey = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
  M.spentThisMonth = () => (P.spent && P.spent.m === monthKey() ? P.spent.yen : 0);
  function noteSpend(yen) { yen = Math.max(0, Math.round(+yen || 0)); if (!yen) return; const m = monthKey(); if (!P.spent || P.spent.m !== m) P.spent = { m, yen: 0 }; P.spent.yen += yen; write(); emit('meta:spent', { yen: P.spent.yen, d: yen }); }
  const yenOf = (packId) => { let s = null; try { s = R.iap && R.iap.price ? R.iap.price(packId) : null; } catch (e) { s = null; } const n = s ? +String(s).replace(/[^0-9.]/g, '') : 0; if (n > 0) return n; const pk = PACKS.find((p) => p.id === packId); return pk ? pk.yen : 0; };
  if (R.bus) R.bus.on('iap:granted', (d) => { if (!d || !d.packId) return; syncPacks(); const pk = PACKS.find((p) => p.id === d.packId), q = pk && pk.tama > 0 && d.tama > 0 ? Math.max(1, Math.round(d.tama / (pk.tama + pk.bonus))) : 1; noteSpend(yenOf(d.packId) * q); });
  // 開発者モードの道具
  M.dev = {
    setLv: (lv) => { P.lv = clamp(lv | 0, 1, MAX); P.xp = 0; write(); emit('meta:lv', { lv: P.lv, from: P.lv, reward: 0, dev: true }); },
    addPaid: (n) => M.add('tama', Math.max(0, Math.floor(+n || 0)), 'dev-paid'),   // 「買った」の代わり（StoreKit はまだ繋がない）
    zeroTama: () => { P.tama = 0; P.paid = 0; write(); emit('meta:tama', { tama: 0, d: 0, why: 'dev' }); },
    reset: () => { const f = fresh(); for (const k of Object.keys(P)) delete P[k]; Object.assign(P, f); try { localStorage.removeItem(KEY); } catch (e) { /* */ } emit('meta:lv', { lv: 1, from: 1, reward: 0, dev: true }); emit('meta:tama', { tama: 0, d: 0, why: 'dev' }); },
  };

  // ───────────────────────── 撃破 → 経験値・玉鋼 ─────────────────────────
  // 相手の種類：ボス＝ステージの最後（2 形）、雑魚＝囲み（3 人以上の群れ）の一人、番＝それ以外（一対一・2 人組）
  M.foeKind = (f) => (!f ? 'ban' : f.boss ? 'boss' : f.mob ? 'zako' : 'ban');
  const stageN = () => { const S = R.stages; return S && S.n ? S.n : 1; };
  const ringNow = () => !!(R.stages && R.stages.ring);
  M.xpFor = (f, ev) => { const k = M.foeKind(f), st = ringNow() ? ringK(Math.floor(((f && f.set) || 0) / 5)) : (XPST[stageN()] || 1); return Math.round(XP[k] * st * (GRADE[(ev && ev.grade) | 0] || 1)); };
  // 1 回の挑戦（結果の画面に出す分）：結果を見せたら空にする
  const RUN = M.run = { xp: 0, tama: 0, kills: 0, bonus: 0, by: {}, lv0: P.lv, xp0: P.xp, ms: [], cont: 0 };
  const runReset = () => { RUN.xp = 0; RUN.tama = 0; RUN.kills = 0; RUN.bonus = 0; RUN.by = {}; RUN.lv0 = P.lv; RUN.xp0 = P.xp; RUN.ms = []; RUN.cont = 0; };
  M.runReset = runReset;
  const RUNWHY = /^(kill|first|clear|layer|layerBest|ring|tsuji|mile|sword:)/;   // 結果の「今回の獲得」に数える理由（戦いから来た物だけ。購入・テスト購入・鍛冶の返し・開発者は数えない）
  function tally(kind, n, why) { if (kind === 'xp') RUN.xp += n; else { if (!RUNWHY.test(why || '')) return; RUN.tama += n; const w = /^sword:/.test(why || '') ? 'sword' : why; RUN.by[w] = (RUN.by[w] || 0) + n; } }   // 刀の力（swords.js の 'sword:<id>'）は 1 つにまとめる
  // 復活の札（docs/01 2026-12-11、js/cont.js）：遊びでも手に入る。各ステージの初めてのクリアで 1 枚、エンドレスの自己最高が CONT_RING 層（25 戦）の節目を越えるたびに 1 枚。
  //   結果の画面が、手に入った瞬間を見せる（RUN.cont）。?rl=0（品なし）では足さない
  const CONT_TSUJI = 3;   // 飆：最深の辻が 3 の倍数（3・6・9…）を越えるたびに復活の札を 1 枚（docs/150 §18.13。human の中央値 4 前後＝半分ほどが 1 枚目に届く）
  const CONT_RING = 5, contGet = (why) => { const C = R.cont; if (!C || C.off || !C.add) return; if (C.add(1, why)) RUN.cont = (RUN.cont || 0) + 1; };
  M.CONT_RING = CONT_RING; M.CONT_TSUJI = CONT_TSUJI;
  if (R.bus && R.bus.on) {
    R.bus.on('k', (ev) => { if (!ev || ev.type !== 'finish') return; const C = R.combat, S = C && C.sim && C.sim(), F = C && C.FIGHTS; if (!S || !F) return;
      const f = F[S.ei]; RUN.kills++; if (ev.grade) RUN.bonus++;
      M.add('xp', M.xpFor(f, ev), 'kill'); M.add('tama', TAMA.kill[M.foeKind(f)] || 0, 'kill'); });
    R.bus.on('meta:lv', (d) => { if (d && d.reward) RUN.ms.push(d.lv); });
    // ステージクリア：combat.js は 'stage:clear' を stages.js の noteClear の前に出す＝ここではまだ「クリア済み」になっていない
    R.bus.on('stage:clear', () => { const S = R.stages; if (!S || !S.current) return;
      if (S.ring) { M.add('tama', TAMA.ringAll, 'ring'); return; }
      const n = S.n, first = !S.cleared(n) && !P.first[n]; if (first) { P.first[n] = 1; M.add('tama', TAMA.first[n] || 300, 'first'); contGet('first'); } else M.add('tama', TAMA.again[n] || 90, 'clear'); RUN.first = first; });
    // 飆の辻を越えた（end.js の 'tsuji:pass'）。環の報い（層の玉鋼・自己最高の上乗せ・復活の札）を飆へ移した（統括 2026-12-13）。環の最高層は飆へ移さない（別の遊び）
    R.bus.on('tsuji:pass', (d) => { const k = (d && d.k) | 0; if (k <= 0) return; M.add('tama', TAMA.tsuji(k), 'tsuji'); if (d.best) { M.add('tama', TAMA.tsujiBest, 'tsujiBest'); if (k % CONT_TSUJI === 0) contGet('tsuji'); } });
    // 環の層を越えた（combat.js の 'ring:layer'。環は URL の ?ring でだけ入れる）
    R.bus.on('ring:layer', (d) => { const L = (d && d.layer) | 0; if (L <= 0) return; M.add('tama', TAMA.layer(L), 'layer'); if (L > P.ringBest) { P.ringBest = L; M.add('tama', TAMA.layerBest, 'layerBest'); if (L % CONT_RING === 0) contGet('ring'); } });
  }
  if (typeof document === 'undefined') return;   // 描画なしの模擬（tools/meta_curve.js）はここまで

  // ═════════════════════════ 画面（css/meta.css。色・書体は ui.css のトークン） ═════════════════════════
  const $ = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const fmt = (v) => String(Math.max(0, Math.round(v))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const sfx = (n, o) => { const A = R.audio; if (!A || typeof A.sfx !== 'function') return; try { A.sfx(n, o || {}); } catch (e) { /* 無音でも進む */ } };
  const hap = (k) => { if (R.home && R.home.haptic) R.home.haptic(k); };
  const real = () => (R.time && isFinite(R.time.real) ? R.time.real : performance.now() / 1000);
  const ease = (u) => 1 - Math.pow(1 - clamp(u, 0, 1), 3);
  const reduce = () => !!(R.cfg && R.cfg.motion && R.cfg.motion.reduce);
  const pct = (lv) => Math.round(statOf(lv) * 100);
  const NUMK = ['', '一', '二', '三', '四', '五', '六', '七'];
  const WHY = { first: '初回クリア', clear: 'クリア', kill: '倒した相手から', sword: '刀の力', mile: '節目の Lv', layer: '層を越えた', layerBest: '最高の層', tsuji: '辻を越えた', tsujiBest: '最深の辻', ring: '30 層を通した', buy: '購入', iap: '購入', dev: '開発者モード' };
  // P4（UI の柱 4）：玉鋼の増え方を伸びる線で。物差しは「10 回打つ」の値段（R.forge.RULE.ten）。持っている玉鋼が何回分かを区切りの刻みで見せる。前からあった分は沈んだ金、増えた分が伸びる
  const tamaScale = (v) => { const F = R.forge && R.forge.RULE, ten = (F && F.ten) || 400; return { ten, max: Math.max(1, Math.ceil(Math.max(v, 1) / ten)) * ten }; };
  const HAM = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 2.2h7.2v3.1H1.5z"/><path d="M4.4 5.3h1.6v6H4.4z"/><path d="M8.7 2.9h1.8v1.7H8.7z"/></svg>';   // 槌（刻み＝「10 回打つ」の値段の印）
  const tamaGaugeHtml = (s) => { const { ten, max } = tamaScale(s.tama1), w = (v) => (100 * clamp(v / max, 0, 1)).toFixed(2) + '%', tk = [], t0 = s.tama1 - s.tama;
    for (let v = ten; v <= max; v += ten) tk.push(`<b class="tk${t0 >= v ? ' on' : ''}" data-v="${v}" style="left:${w(v)}">${HAM}</b>`);   // 越えた刻み（打てる 10 回分）は槌が灯る
    return `<div class="mt-tg" aria-hidden="true"><i class="o" style="width:${w(t0)}"></i><i class="a" style="left:${w(t0)};width:0"></i><i class="rest"></i>${tk.join('')}</div>`; };
  const tamaLit = (g, v) => { if (!g) return; const { ten, max } = tamaScale(v), full = Math.floor(v / ten) * ten, r = g.querySelector('.rest');
    g.querySelectorAll('.tk').forEach((b) => b.classList.toggle('on', v >= +b.dataset.v));
    if (r) { r.style.left = (100 * full / max).toFixed(2) + '%'; r.style.width = (100 * Math.max(0, v - full) / max).toFixed(2) + '%'; } };   // 刻みに届かない端の分は沈める（まだ 10 回分にならない）
  const gaugeHtml = () => '<div class="mt-g" aria-hidden="true"><i class="f"></i><i class="h"></i></div>';
  const setGauge = (g, u) => { const f = g.querySelector('.f'), h = g.querySelector('.h'), k = clamp(u, 0, 1); f.style.transform = 'scaleX(' + k.toFixed(4) + ')'; h.style.left = (k * 100).toFixed(2) + '%'; };
  const fracOf = (lv, xp) => (lv >= MAX ? 1 : xp / NEED[lv]);

  // 鍛冶の値段（刀と鍛冶の担当の R.forge があればそれを読む。無い間は docs/110 §3・§8 の値）
  const cost = () => { const F = R.forge || {}, c = F.COST || F.RULE || F.cost || {}; return { one: +c.one || +F.costOne || 100, ten: +c.ten || +F.costTen || 800 }; };   // 無い間の値も docs/120 §0.1 の十振り 800
  const forgeOpen = () => { const S = R.stages; return !!(S && S.cleared && S.cleared(1)) || !!P.first[1]; };
  // 次に欲しい物までの距離（docs/112 §4.1）：玉鋼で何が打てるか
  const tamaNext = (t) => { if (!forgeOpen()) return ''; const c = cost();
    return t < c.one ? `あと ${fmt(c.one - t)} で一振り打てます` : t < c.ten ? `一振り打てます。あと ${fmt(c.ten - t)} で十振り打てます` : '十振り打てます'; };
  const statTxt = (a, b) => (UI3 || pct(a) === pct(b) ? '' : `命と構え ${pct(a)} → ${pct(b)}`);   // 終盤の 1 Lv は 1 に満たない＝変わらない時は出さない

  // ── 状態表示（Lv・経験値のゲージ・玉鋼。玉鋼を押すと「玉鋼を買う」）──
  //   ホームの配置は UI の担当が決める（docs/110 §8）。R.meta.statusEl() を好きな所に置けばよい（自分で書き換わる）。
  //   置き場が無い間は、ホームの層の左上に置く（M.autoHome＝false で止める。ホームの層に [data-meta-slot] があれば、その中へ置く）
  const stEls = new Set();
  const stDraw = (st) => { const lv = P.lv;
    st.querySelector('.lvn').textContent = String(lv);
    st.querySelector('.nx').textContent = lv >= MAX ? LVMAX : '次の Lv まで 経験値 ' + fmt(NEED[lv] - P.xp);
    setGauge(st.querySelector('.mt-g'), fracOf(lv, P.xp));
    st.querySelector('.tm b').textContent = fmt(P.tama); };
  M.statusEl = () => { const st = $('div', 'mt-st', `<div class="lv"><span class="k">Lv</span><span class="lvn"></span></div>${gaugeHtml()}<div class="nx"></div>`);
    const tm = $('button', 'tm', '<span class="k">玉鋼</span><b></b><span class="add" aria-hidden="true"></span>'); tm.type = 'button'; tm.setAttribute('aria-label', UI4 ? '玉鋼の購入' : '玉鋼を買う');
    tm.addEventListener('pointerdown', (e) => { e.stopPropagation(); tm.classList.add('down'); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach((k) => tm.addEventListener(k, () => tm.classList.remove('down')));
    tm.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); sfx('ui_move'); hap(); M.openShop(); });
    st.appendChild(tm); stEls.add(st); stDraw(st); return st; };
  const stAll = () => { for (const st of stEls) { if (!st.isConnected) { stEls.delete(st); continue; } stDraw(st); } };
  if (R.bus) { R.bus.on('meta:lv', stAll); R.bus.on('meta:tama', stAll); }
  M.autoHome = false;   // ホーム（home.js、83d0025）が左上に Lv・経験値の線・玉鋼を自分で出すので、既定では置かない
  M.homeInto = (L) => { if (!L || L.querySelector('.mt-st')) return null; const slot = L.querySelector('[data-meta-slot]'); if (!slot && !M.autoHome) return null;
    const st = M.statusEl(); if (slot) slot.appendChild(st); else { st.classList.add('mt-home', 'rise'); st.style.setProperty('--i', 1); L.appendChild(st); }
    return st; };

  // ── 遊びの画面の HUD（左上に控えめに。Lv と玉鋼。戦いの最中・登場の間だけ。撃破ごとの数字はばらまかない＝結果の画面でまとめて見せる）──
  //   常に出すのは Lv だけ。玉鋼は増えた時に「玉鋼 +25」を 1.5 秒出して消す（続けて増えたら足して出し直す。統括の判定 2 回目）
  let hud = null, hudOn = false, hudLvAt = -9, hudTmAt = -9, hudTmN = 0;
  const hudDraw = () => { if (!hud) return; hud.querySelector('.lvn').textContent = String(P.lv); hud.querySelector('.tmn').textContent = '+' + fmt(hudTmN); };
  const hudEnsure = () => { if (hud) return hud; const host = document.getElementById('ui'); if (!host) return null;
    hud = $('div', 'mt-hud', '<div class="l"><span class="k">Lv</span><b class="lvn"></b></div><div class="t"><span class="k">玉鋼</span><b class="tmn"></b></div>'); hud.setAttribute('aria-hidden', 'true');
    host.appendChild(hud); hudDraw(); return hud; };
  if (R.bus) { R.bus.on('meta:tama', (d) => { if (d && d.d > 0 && d.why !== 'dev' && hudOn) { hudTmN = real() - hudTmAt < 1.5 ? hudTmN + d.d : d.d; hudTmAt = real(); } hudDraw(); });
    R.bus.on('meta:lv', (d) => { hudDraw(); if (d && !d.dev) hudLvAt = real(); }); }
  const teachOn = () => { try { const S = R.combat && R.combat.sim && R.combat.sim(); return !!(S && S.teach); } catch (e) { return false; } };
  const hudTick = () => { const st = R.state || {}, hk = R.home && R.home.kind ? R.home.kind() : '';
    const want = !Q.has('nohud') && (st.phase === 'duel' || st.phase === 'intro') && !st.paused && !hk && !(R.dev && R.dev.open) && !teachOn();   // 教えの台本の 1 戦目は、指の形のほかに何も出さない（docs/125 §15）
    if (want && !hud) hudEnsure(); if (!hud) return;
    if (want !== hudOn) { hudOn = want; hud.classList.toggle('on', want); }
    hud.classList.toggle('up', real() - hudLvAt < 1.6); hud.classList.toggle('tm', real() - hudTmAt < 1.5); };   // Lv が上がった時だけ、数字が西日に光る（状態の変化の知らせ）

  // ── 結果の画面（ステージクリアの後・負けの後）：経験値の線が伸びる → Lv が上がる（命と構え・節目の報酬）→ 玉鋼（前 → 後）→ 次に打てる物 ──
  //   docs/112 §4.1：1 つずつ順に出す。触れたら全部すぐ出す（クリア）。負けは触れればすぐやり直せる（演出は止めない＝柱4）。時計は R.time.real（コマ送りの撮影でも同じに写る）
  let RES = null;
  const snap = () => { const s = { lv0: RUN.lv0, xp0: RUN.xp0, lv1: P.lv, xp1: P.xp, xp: RUN.xp, tama: RUN.tama, tama1: P.tama, by: Object.assign({}, RUN.by), ms: RUN.ms.slice(), kills: RUN.kills, first: !!RUN.first, cont: RUN.cont | 0 }; runReset(); RUN.first = false; return s; };
  function result(kind, host, o) {
    o = o || {}; if (RES && RES.el.parentNode) RES.el.remove();
    const s = snap(), S = R.stages, n = S && S.n, ring = !!(S && S.ring);
    const el = $('div', 'mt-res ' + kind + (o.inline ? ' inline' : '') + (UI4 ? ' u4' : ''));
    let h = '';
    // docs/125 §2：得た物は 2 行だけ（Lv と玉鋼。左に今の値を大きく、右に増えた分を小さく）。同じ事を 2 度言わない（節目の報酬は玉鋼の内訳の中だけ、打てる回数は「鍛冶場で打つ」が出る時は出さない）
    const posN = R.stages && R.stages.pos ? R.stages.pos(n | 0) : n, nxN = R.stages && R.stages.after ? R.stages.after(n | 0) : (n | 0) + 1;   // 遊ぶ順の表（docs/137 §5.0）：画面の番号と次のステージ
    const head = kind === 'clear' ? `<div class="ttl"><span class="vt t">クリア</span><span class="vt w">${ring ? '環' : UI3 ? 'ステージ<span class="tcy">' + posN + '</span>' : '第' + (NUMK[posN] || posN) + 'ステージ'}${s.first && !UI4 ? '<i class="first">初回</i>' : ''}</span></div>` : '';
    h += `<div class="lvrow"><span class="k">Lv</span><span class="lv0">${s.lv0}</span><span class="arw">→</span><span class="lvn">${s.lv0}</span><span class="row xp"><span class="k">経験値</span><b class="v">+0</b></span></div>${gaugeHtml()}<div class="sub"><span class="stat"></span><span class="nx"></span></div>`;
    h += `<div class="row tm"><span class="k">玉鋼</span><b class="v">${fmt(s.tama1 - s.tama)}</b><span class="ft">+${fmt(s.tama)}</span></div><div class="by"></div>`;
    h += '<div class="want"></div>';
    if (UI3) {   // 2 周目（docs/129 §8）：大きく見せる物は 1 つ。クリアは Lv が上がった時だけ Lv、それ以外は手に入れた玉鋼。負けは「何戦目」が主なので、ここは小さい 1 行だけ
      const up = s.lv1 > s.lv0, hero = kind === 'clear', lvc = `<span class="lvc"><span class="k">${LB('grow', 'Lv')}</span><span class="lvn">${s.lv0}</span></span>`;
      const xp = '<span class="row xp"><span class="k">' + LB('grow', '経験値') + '</span><b class="v">+0</b></span>', tm = `<span class="row tm"><span class="k">${LB('tama', '玉鋼')}</span><b class="v">${fmt(s.tama1 - s.tama)}</b>${hero && !up ? '' : `<span class="ft">+${fmt(s.tama)}</span>`}</span>`;
      h = (hero ? `<div class="hero3">${up ? `<span class="k">${LB('grow', 'Lv')}</span><span class="lvn">${s.lv0}</span>` : `<span class="k">${LB('tama', '玉鋼')}</span><b class="gain">+${fmt(s.tama)}</b>`}</div>` : '')
        + (UI4 ? `<div class="g4"><div class="g4r">${hero && up ? `<span class="lvc only"><span class="k">${R.icons.tag('grow', '経験値')}</span></span>` : lvc.replace(LB('grow', 'Lv'), R.icons.tag('grow', '経験値'))}${gaugeHtml()}</div><div class="g4r">${tm.replace(LB('tama', '玉鋼'), R.icons.tag('tama', '玉鋼'))}${tamaGaugeHtml(s)}</div><span class="hid">${xp}<span class="nx"></span></span></div>`   // ui4：名と数の右に、その線（経験値・玉鋼）。小さい「＋N」は出さない
          : `<div class="line3">${hero && up ? '' : lvc}${xp}<span class="nx"></span>${tm}</div>${gaugeHtml()}`) + `<div class="sub"><span class="stat"></span></div><div class="by"></div><div class="want"></div>`; }
    if (!UI3 && !P.tipStat && s.lv1 > s.lv0 && !o.unlock) { h += '<div class="tip">命（体力）と構え（崩されにくさ）は、Lv が上がるたびに少しずつ強くなります。</div>'; P.tipStat = 1; write(); }   // 初めて Lv が上がった時に 1 回だけ（出した時点で済みにする。負けはすぐやり直すので、終わりまで待たない）
    el.innerHTML = head + '<div class="box">' + h + '</div>'; host.appendChild(el);
    if (s.cont > 0 && R.cont) { const cc = $('div', 'mt-cont', `<span class="cr" aria-hidden="true"></span><span class="ci">${R.cont.icon}</span><span class="cl">${R.cont.NAME || '続き'}</span><b class="num">＋${s.cont}</b>`);   // 復活の札を手に入れた：玉鋼の後に、札が上から降りて灯る（resTick の終わり）
      cc.setAttribute('role', 'img'); cc.setAttribute('aria-label', `${R.cont.NAME || '続き'}を ${s.cont} 枚入手しました`); el.querySelector('.box').appendChild(cc); } if (UI4) tamaLit(el.querySelector('.mt-tg'), s.tama1 - s.tama);
    // 一か所の驚き（docs/125 §14）：五つの景は一日の時刻の順（昼→西日→宵→雨の夜→夜明け前）。クリアすると、次の景の空が画の上から差してくる＝日が進む。字は足さない。最後の景（終幕がある）とエンドレスには出さない
    if (kind === 'clear' && !ring && S && S.defs && nxN && S.defs[nxN] && R.home && R.home.sky && R.home.sky[nxN]) { const c = R.home.sky[nxN], sk = $('div', 'nx-sky');
      sk.style.background = `linear-gradient(180deg,${c[0]} 0%,${c[1]}e6 17%,${c[2]}80 27%,${c[2]}00 36%)`; el.insertBefore(sk, el.firstChild); }
    if (kind === 'clear') acts(el, s, n, ring);
    const q = (c) => el.querySelector(c);
    const by = Object.keys(s.by).filter((k) => s.by[k] > 0).sort((a, b) => s.by[b] - s.by[a]).map((k) => (WHY[k] || k) + ' +' + fmt(s.by[k]));   // 内訳は玉鋼の量（数えた人数ではない）。出どころが 1 つだけなら出さない
    q('.by').textContent = ''; void by;   // 内訳は出さない（統括の判定 2026-12-09：増えた分は右の数で足りる。docs/125 §13）
    if (!s.tama) q('.row.tm').classList.add('zero'); if (!s.xp) q('.row.xp').classList.add('zero');
    const u0 = s.lv0 + fracOf(s.lv0, s.xp0), u1 = s.lv1 + fracOf(s.lv1, s.xp1), nUp = s.lv1 - s.lv0;
    const dur = s.xp <= 0 ? 0.3 : Math.min(2.6, 0.9 + 0.45 * nUp);
    RES = { el, s, kind, t0: real() + (kind === 'clear' ? 1.4 : 0.2), dur, u0, u1, lvShown: s.lv0, tickAt: 0, done: false, q, tmShown: false, acts: el.querySelector('.acts') };
    setGauge(q('.mt-g'), fracOf(s.lv0, s.xp0)); q('.nx').textContent = s.lv0 >= MAX || UI4 ? '' : '次の Lv まで ' + fmt(NEED[s.lv0] - s.xp0);   // ui4：残りはゲージが見せる
    if (reduce()) RES.t0 = real();
    return RES;
  }
  const lvUpShow = (X, lv) => { const mile = TAMA.mile[lv] && X.s.ms.includes(lv);
    X.el.classList.add('leveled'); X.q('.lvn').textContent = String(lv); X.q('.stat').textContent = statTxt(X.s.lv0, lv);
    const n = X.q('.lvn'); n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop');
    sfx('tier_up', { gain: 1.3 }); if (mile) setTimeout(() => sfx('glint', { gain: 1.4 }), 260); hap('heavy'); };
  const resTick = () => { const X = RES; if (!X || X.done) return; if (!X.el.isConnected) { RES = null; return; }
    const t = real() - X.t0; if (t < 0) return;
    if (!X.el.classList.contains('in')) X.el.classList.add('in');
    const k = X.dur > 0 ? ease(t / X.dur) : 1, u = X.u0 + (X.u1 - X.u0) * k, lv = Math.min(MAX, Math.floor(u + 1e-6));
    while (X.lvShown < lv) { X.lvShown++; lvUpShow(X, X.lvShown); }
    setGauge(X.q('.mt-g'), X.lvShown >= MAX ? 1 : u - X.lvShown);
    X.q('.xp .v').textContent = '+' + fmt(X.s.xp * k);
    X.q('.nx').textContent = X.lvShown >= MAX ? LVMAX : UI4 ? '' : '次の Lv まで ' + fmt(Math.max(0, NEED[X.lvShown] * (1 - (u - X.lvShown))));
    if (k < 1 && X.s.xp > 0 && real() - X.tickAt > 0.075) { X.tickAt = real(); sfx('tap', { gain: 0.8, rate: 1 + 0.5 * k }); }
    // 玉鋼：経験値の線が伸び切ってから、前 → 後を 0.5 秒で（増えた分だけ）
    const tt = clamp((t - X.dur - 0.15) / 0.5, 0, 1), t0 = X.s.tama1 - X.s.tama;
    if (tt > 0) { X.q('.row.tm').classList.add('on'); X.q('.tm .v').textContent = fmt(t0 + X.s.tama * ease(tt)); const ga = X.q('.mt-tg .a'); if (ga) ga.style.width = (100 * clamp(X.s.tama * ease(tt) / tamaScale(X.s.tama1).max, 0, 1)).toFixed(2) + '%'; tamaLit(X.q('.mt-tg'), t0 + X.s.tama * ease(tt)); if (!X.tmShown && X.s.tama > 0) { X.tmShown = true; sfx('glint', { gain: 1.1 }); } }
    if (k >= 1 && tt >= 1) { X.done = true; X.el.classList.add('done'); { const cc = X.q('.mt-cont'); if (cc) { cc.classList.add('on'); sfx('glint', { gain: 1.4 }); setTimeout(() => sfx('tier_up', { gain: 0.9 }), 180); hap('heavy'); } } if (X.acts) { X.acts.classList.add('on'); X.actsAt = real(); } X.q('.nx').textContent = P.lv >= MAX ? LVMAX : UI4 ? '' : '次の Lv まで ' + fmt(NEED[P.lv] - P.xp); X.q('.want').textContent = '';   // 打てる回数は出さない（docs/125 §13）
    } };
  // クリアの次の一手（統括の判定 2 回目）：負けの「もう一度」と同じ型（大きい明朝の動詞と風の線）。
  //   ステージ 1 の初回＝鍛冶場が開く時は「鍛冶場で打つ」が主、「次のステージへ」が次。それ以外は「次のステージへ」（最後のステージはエンドレス、まだ開いていなければホーム）
  const AFTER = 'kazekiri.meta.after';
  function acts(el, s, n, ring) {
    const H = R.home, K = H && H.kit, S = R.stages, last = !ring && !!S && (S.last ? (n | 0) === S.last() : !(S.defs && S.defs[(n | 0) + 1]));   /* 最後＝遊ぶ順の表の最後のステージだけ（作りかけを ?stage でクリアしても最後にしない。docs/143 §2） */
    const goNext = () => { const st = document.querySelector('#ui .stclear'); const tryGo = (i) => { if (st && st._go && st._go()) return; if (i < 40) setTimeout(() => tryGo(i + 1), 100); }; tryGo(0); };
    const goHome = (then) => { try { if (then) sessionStorage.setItem(AFTER, then); } catch (e) { /* 鍛冶場は自分で開く */ } if (H && H.goHome) H.goHome(); else if (H && H.leaveTo) H.leaveTo(H.homeUrl()); else location.replace(location.pathname); };   /* 読み直さずにホームへ（docs/156 §3） */
    const goRing = () => { const u = H && H.urlFor ? H.urlFor('ring') : location.pathname + '?stage=1&tsuji=1&tworld=1';   // 前の環の行き先は飆（統括 2026-12-13）
      if (H && H.leaveTo) H.leaveTo(u); else location.replace(u); };
    // 最後のステージの初回クリア：行き先の列を出さない。触れると終幕へ（main.js の .stclear の輪 → stages.advance → stage5.js の終幕 → ホーム）。左下の「ホームへ」も隠す（docs/125 §14 案 A）
    if (last && !ring && s.first) { el.classList.add('finale'); return null; }
    const L = [];
    const forge = s.first && n === 1 && !ring;
    if (forge) L.push([FORGE, '', () => goHome('forge')]);   // 右の「玉鋼 493」は上の大きい数と同じ事（docs/125 §13）
    if (ring) L.push([HOMEL, '', () => goHome()]);
    else if (!last) L.push([NEXTL, '', goNext]);
    else if (S && S.ringOpen && S.ringOpen()) L.push([RINGL, '', goRing]);
    else L.push([HOMEL, '', () => goHome()]);
    if (L[L.length - 1][0] !== HOMEL) L.push([HOMEL, '', () => goHome()]);   // home.js の左下の「ホームへ」は、この列がある間は css で隠し、ここの最後に同じ物を置く（重ならないように）
    const box = $('div', 'acts');
    L.forEach(([label, sub, fn], i) => { const html = `<span>${label}</span>${i === 0 ? '<i class="wind" aria-hidden="true"></i>' : ''}${sub ? `<small>${sub}</small>` : ''}`;
      const cls = (i === 0 ? 'go main' : label === HOMEL ? 'go home' : 'go sub') + (label === FORGE ? ' forge' : '');
      const b = K && K.btn ? K.btn(cls, html, () => fn(), { h: i === 0 ? 'heavy' : undefined, snd: label === HOMEL ? 'ui_back' : undefined }) : $('button', cls, html);
      if (!(K && K.btn)) b.addEventListener('click', (e) => { e.stopPropagation(); sfx('ui_ok'); fn(); });
      b.addEventListener('pointerdown', (e) => e.stopPropagation()); box.appendChild(b); });
    el.appendChild(box); el.classList.add('has-acts'); return box; }
  const resSkip = () => { const X = RES; if (!X || X.done) return false; X.t0 = real() - 99; resTick(); return true; };
  M.result = result; M.resultSkip = resSkip; M.resState = () => (RES ? { kind: RES.kind, done: RES.done, s: RES.s } : null);
  // クリア：combat.js の 'stage:clear' の後に main.js が #ui に .stclear を作る。ここではその上に結果を重ねる（遊びの画面の HUD は消える）
  if (R.bus) R.bus.on('stage:clear', (d) => { setTimeout(() => { const host = document.getElementById('ui'); if (host) result('clear', host, { unlock: !!(d && d.unlock) }); }, 0); });   // d.unlock は出来事の後に combat.js が書き足す＝次の番で読む   // 技の解放がある時は、命と構えの説明を次へ回す（印と重なる）
  // 演出の途中の触れ（クリアだけ）：最後の形へ飛ばし、次へは進めない（もう一度の触れで main.js の _go）
  window.addEventListener('pointerdown', (e) => { if (!RES || RES.kind !== 'clear' || !RES.el.isConnected) return;
    if (!RES.done && real() >= RES.t0) { e.stopPropagation(); e.preventDefault(); resSkip(); return; }
    if (RES.done && RES.acts && e.target && e.target.closest && e.target.closest('.stclear')) { e.stopPropagation(); e.preventDefault(); } }, true);   // ボタンが出た後は、背景の触れで次へ進めない（主のボタンが鍛冶場の時に食い違う）
  if (R.bus) { R.bus.on('duel:start', () => { if (RES && RES.el.isConnected) { RES.el.classList.add('out'); const el = RES.el; setTimeout(() => el.remove(), 400); } RES = null; });
    R.bus.on('title', () => { if (RES) RES.el.remove(); RES = null; }); }
  // 負け：home.js の負けの層に重ねる。層に [data-meta-slot] があればその中へ（UI の担当の作り直しに合わせる。docs/110 §8）、無ければ下寄せで重ねる。
  //   得た物が無い時（最初の相手で負けた）は出さない。記録の一枚が出る時に始める
  const hookHome = () => { const H = R.home; if (!H || H._metaHooked) return; H._metaHooked = true;
    const lose0 = H.lose; if (typeof lose0 === 'function') H.lose = (cb) => { const L = lose0(cb); try { if (RUN.xp > 0 || RUN.tama > 0) { const slot = L && L.querySelector('[data-meta-slot]'); const X = result('lose', slot || L, { inline: !!slot }); X.t0 = 1e9; X.loseWait = true; } } catch (e) { console.error('[meta] 負けの結果', e); } return L; };
    const title0 = H.title; if (typeof title0 === 'function') H.title = (cb) => { const L = title0(cb); try { if (L && L.dataset && L.dataset.kind === 'home') { M.homeInto(L); afterHome(); } } catch (e) { console.error('[meta] ホームの状態表示', e); } return L; };
    const frame0 = H.frame; H.frame = () => { if (frame0) frame0(); try { metaFrame(); } catch (e) { console.error('[meta] 毎コマ', e); } }; };
  // クリアの「鍛冶場で打つ」：ホームへ読み直した後に鍛冶場を開く（R.forge.openForge。無ければホームの入口「鍛冶場」を押す）
  const afterHome = () => { let a = null; try { a = sessionStorage.getItem(AFTER); sessionStorage.removeItem(AFTER); } catch (e) { a = null; } if (a !== 'forge') return;
    setTimeout(() => { const F = R.forge; if (F && typeof F.openForge === 'function' && F.openForge()) return;
      const b = [...document.querySelectorAll('.kz-home button')].find((x) => x.textContent.trim().startsWith('鍛冶場')); if (b) b.click(); }, 500); };
  const metaFrame = () => { hudTick();
    if (RES && RES.loseWait) { const ls = R.home && R.home.loseState ? R.home.loseState() : null; if (!ls || ls.t >= 3.1 || (ls.skip >= 0 && ls.t >= ls.skip)) { RES.loseWait = false; RES.t0 = real() + 0.3; } }
    resTick(); };
  hookHome(); if (!R.home || !R.home.frame) document.addEventListener('DOMContentLoaded', hookHome);

  // ── 「玉鋼を買う」：包み 4 つ（値段は仮）。入口はホームの玉鋼と、玉鋼が足りない所（R.meta.openShop()）だけ（docs/110 §8）。戻ると来た画面へ（home.js の一枚の型）。
  //   本物の支払いはまだ無い＝通常は「準備中」、開発者モードでは買えた時の流れを試せる。急かす物（期限・残り時間・限定）は置かない
  const packsOf = (n) => { const c = cost(), tens = Math.floor(n / c.ten), ones = Math.floor((n - tens * c.ten) / c.one);   // 鍛冶の回数に直す（1 行。行の幅いっぱいに置く）
    if (UI4) return `${fmt(Math.floor(n / c.one))} 回打てる`;
    if (UI3) return `一振り ${fmt(Math.floor(n / c.one))} 回分`;   // 一つの単位で（docs/129）
    return tens ? `十振り ${tens} 回${ones ? `と一振り ${ones} 回` : ''}ぶん` : `一振り ${ones} 回ぶん`; };
  const priceOf = (pk) => { let p = null; try { p = R.iap && R.iap.price(pk.id); } catch (e) { p = null; } return p ? String(p) : null; };   // 値段は App Store の物（iap.js）だけ。読めていない間は出さない（仮の値段を本物の様に見せない）
  // docs/125 §14：Web は買えないので、買う列を出さない（押すと「準備中」になるボタンを 4 つ並べない）。「準備中」は 1 行だけ。アプリは StoreKit の値段。開発者モードは仮の値段で試せる
  M.openShop = (from) => { const H = R.home; if (!H || !H.sheet) return false;
    const { L: SL, body } = H.sheet('shop', 'mt-shop', UI4 ? '玉鋼の購入' : '玉鋼を買う', from, { back: '戻る' });
    body.addEventListener('scroll', () => { SL.classList.toggle('scrolled', body.scrollTop > 8); }, { passive: true });   // 送った時は右の縦の見出しを薄く（包みのボタンの上に重なるため）   // 見出しは名詞（docs/141 D-2）
    const store = !!(R.iap && R.iap.native); syncPacks();
    const dev = M.devMode(), webT = !store && !dev, sell = store || dev || webT;   // webT：ブラウザの試し（無料）
    const have = $('div', 'have' + (UI3 ? ' u3' : ''), `<span class="k">${UI3 && R.home && R.home.icon && R.home.icon.tama ? `<span class="ic">${R.home.icon.tama}</span>` : '持っている玉鋼'}</span><b class="v">${fmt(P.tama)}</b>`); body.appendChild(have);
    // 区分表示（統括の決め 2026-12-14、docs/171 §7.1・docs/120 §13）：玉鋼の数のすぐ下に、有償と無償の内訳を小さく。ホームの数は 1 つのまま
    const wal = $('p', 'wal', ''); const walDraw = () => { const w = M.wallet(); wal.textContent = `有償 ${fmt(w.paid)}・無償 ${fmt(w.free)}`; }; walDraw(); have.appendChild(wal);
    if (R.bus) { const f = () => { if (wal.isConnected) walDraw(); else R.bus.off('meta:tama', f); }; R.bus.on('meta:tama', f); }
    const spent = $('p', 'spent', ''); const spentDraw = () => { spent.textContent = UI3 ? `今月使った額　¥${fmt(M.spentThisMonth())}` : `今月この端末で使った額　¥${fmt(M.spentThisMonth())}`; }; spentDraw();   // 小さく、煽らない字で。数えるのは端末の中だけ
    const msg = $('p', 'msg' + (dev && !store ? ' dev' : '') + (webT && UI4 ? ' top' : ''), store ? '' : dev ? '開発者モード：購入を試せます。支払いは発生しません。' : UI4 ? 'ブラウザ版はテスト購入（無料）です。支払いは発生しません。' : 'ブラウザ版はテスト購入（無料）です。何回でも購入できます。支払いは発生しません。');
    const list = $('div', 'packs' + (sell ? '' : ' nobuy')); const btns = [];
    for (const pk of PACKS) {
      const tot = pk.tama + pk.bonus, r = $('div', 'pk');   // 「いちばんお得」などの印は付けない（大きい包みへ押さない。docs/120 は割引を最大 8% に抑えている）
      if (R.forge && R.forge.tamaCv) { try { r.appendChild(R.forge.tamaCv(tot, 92, 68, 6)); } catch (e) { /* 絵が無くても買える */ } }   // 量を、玉鋼の塊の数で見せる（docs/123 §9。塊の大きさは包みで変えない＝大きい包みを飾らない）
      r.appendChild($('div', 'lb', `<span class="n">玉鋼 <b>${fmt(tot)}</b></span>`));
      r.appendChild($('small', 'cnv', packsOf(tot) + (pk.bonus ? (UI4 ? `　うちおまけ ${fmt(pk.bonus)}` : `（おまけ +${fmt(pk.bonus)} を含む）`) : '')));
      list.appendChild(r);
      if (!sell) continue;
      const b = $('button', 'buy', ''); b.type = 'button'; btns.push([b, pk]); r.appendChild(b);
      b.addEventListener('pointerdown', (e) => { e.stopPropagation(); b.classList.add('down'); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach((k) => b.addEventListener(k, () => b.classList.remove('down')));
      b.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); if (b.disabled) return; sfx('ui_ok'); hap();
        b.disabled = true; const h0 = b.innerHTML; b.innerHTML = UI4 ? '<span>処理中</span>' : '<span>確かめています</span>';
        M.purchase(pk.id).then((res) => {
          if (res && res.ok) { spentDraw(); b.innerHTML = '<span>受け取りました</span>'; b.classList.add('ok');
            if (webT && UI4) { let g = have.querySelector('.gain'); if (!g) { g = $('span', 'gain', ''); have.appendChild(g); } g.textContent = `+${fmt(res.tama)}`; g.classList.remove('on'); void g.offsetWidth; g.classList.add('on'); }   // Web：テスト購入の注記は消さず、増えた数は残高の横に（統括、docs/135 §13）
            else { msg.className = 'msg got'; msg.textContent = UI4 ? `玉鋼 +${fmt(res.tama)}` : `玉鋼 ${fmt(P.tama - res.tama)} → ${fmt(P.tama)}（+${fmt(res.tama)}）`; }
            const v = have.querySelector('.v'), from = P.tama - res.tama, a0 = performance.now(); v.classList.remove('pop'); void v.offsetWidth; v.classList.add('pop'); const step = () => { const k = ease((performance.now() - a0) / 550); v.textContent = fmt(from + res.tama * k); if (k < 1) requestAnimationFrame(step); }; step(); }
          else { msg.className = 'msg warn' + (webT && UI4 ? ' top' : ''); msg.textContent = R.iap && R.iap.message ? R.iap.message(res && res.reason) : '購入できませんでした。'; if (res && res.reason !== 'cancelled') sfx('ui_back'); }
          setTimeout(() => { b.disabled = false; b.innerHTML = h0; b.classList.remove('ok'); }, 2200); }); }); }
    // 値段：アプリは App Store から読めた物。読めるまでは押せない（iap:ready で書き直す）。開発者モードの Web は仮の値段
    const priceDraw = () => { for (const [b, pk] of btns) { if (b.classList.contains('ok')) continue; const pr = webT ? '無料' : priceOf(pk) || (store ? null : '¥' + fmt(pk.yen)); b.disabled = !pr; b.innerHTML = pr ? `<span>${webT ? (UI4 ? 'テスト購入する' : 'テスト購入') : UI4 ? '購入する' : '買う'}</span><b>${pr}</b>` : UI4 ? '<span>読み込み中</span>' : '<span>値段を確かめています</span>'; } };
    priceDraw(); if (store && R.bus) { const f = () => { if (body.isConnected) priceDraw(); else R.bus.off('iap:ready', f); }; R.bus.on('iap:ready', f); }
    if (R.cont && R.cont.shopRow) { try { R.cont.shopRow(list); } catch (e) { console.error('[cont] shopRow', e); } }   // 続きの品（js/cont.js、docs/134）：同じ列の最後に 1 行
    if (webT && UI4) { const c = list.querySelector('.pk.cont'); if (c && !c.querySelector('.buy')) c.appendChild($('span', 'na', 'アプリ版のみ')); }   // 続きの品は Web では売らない（cont.js）。押せない事を値段の欄で言う（docs/136 の 5）
    if (webT && UI4) { body.appendChild(msg); body.appendChild(list); } else { body.appendChild(list); body.appendChild(msg); }   // Web：テスト購入の断りと結果は、玉鋼の数のすぐ下（数が増えるのと同じ所で読める）
    if (store) { body.appendChild(spent); if (!UI3) body.appendChild($('p', 'note', '買った玉鋼に期限はありません。')); }
    else if (dev) body.appendChild($('p', 'note', '値段は仮です。'));
    if (R.home && R.home.legalA && R.home.LEGAL) { const lg = $('div', 'legal'); for (const [k, lab] of R.home.LEGAL) lg.appendChild(R.home.legalA(k, lab, 'lk')); body.appendChild(lg); }   // 表示の頁（docs/171 §7）：購入の画面の最後に小さく
    return true; };

  // ── 開発者モードの欄（dev.js が操作盤を作る時に R.devExt を順に呼ぶ）──
  (R.devExt = R.devExt || []).push(({ sec, line, el, root }) => {
    M._devOn = true;
    sec('成長と通貨（meta.js）');
    const info = el('pre'); root.appendChild(info);
    const show = () => { info.textContent = `Lv ${P.lv}／${MAX}　経験値 ${fmt(P.xp)}／${P.lv >= MAX ? '-' : fmt(NEED[P.lv])}（累計 ${fmt(P.total)}）　玉鋼 ${fmt(P.tama)}（有償 ${fmt(P.paid)}・無償 ${fmt(P.tama - P.paid)}、使う順 ${SPEND === 'paid' ? '有償から' : '無償から'}）\n命・構え ×${statOf(P.lv).toFixed(3)}　初回クリア ${Object.keys(P.first).join(',') || 'なし'}　節目 ${Object.keys(P.ms).join(',') || 'なし'}　環の最高 ${P.ringBest} 層　保存 ${saveOk === false ? '書けない' : saveOk ? 'あり' : '未'}`; };
    if (R.bus) { R.bus.on('meta:lv', show); R.bus.on('meta:tama', show); } show();
    const r1 = line(); r1.appendChild(el('span', 'lb', 'Lv'));
    for (const v of [1, 5, 10, 20, 30, 45, 60]) r1.appendChild(el('button', 'b', String(v), () => { M.dev.setLv(v); show(); }));
    const r2 = line(); r2.appendChild(el('span', 'lb', '経験値'));
    for (const v of [50, 500, 5000]) r2.appendChild(el('button', 'b', '+' + v, () => { M.add('xp', v, 'dev'); show(); }));
    r2.appendChild(el('button', 'b', '次の Lv', () => { if (P.lv < MAX) M.add('xp', NEED[P.lv] - P.xp, 'dev'); show(); }));
    const r3 = line(); r3.appendChild(el('span', 'lb', '玉鋼'));
    for (const v of [100, 1000, 10000]) r3.appendChild(el('button', 'b', '+' + fmt(v), () => { M.add('tama', v, 'dev'); show(); }));
    { const r3b = line(); r3b.appendChild(el('span', 'lb', '有償')); for (const v of [120, 650]) r3b.appendChild(el('button', 'b', '+' + fmt(v), () => { M.dev.addPaid(v); show(); })); }   // 有償の玉鋼（買った分の代わり）
    r3.appendChild(el('button', 'b warn', '0 にする', () => { M.dev.zeroTama(); show(); }));
    const r4 = line(); r4.appendChild(el('span', 'lb', '購入'));
    for (const pk of PACKS) r4.appendChild(el('button', 'b', pk.yen + '円', () => { M.purchase(pk.id).then((r) => { info.textContent += '\n購入 ' + pk.id + ' → ' + JSON.stringify(r); show(); }); }));
    const r5 = line(); r5.appendChild(el('button', 'b', '結果の画面を試す', () => { if (R.dev && R.dev.closePanel) R.dev.closePanel(); const host = document.getElementById('ui'); RUN.lv0 = P.lv; RUN.xp0 = P.xp; M.add('xp', Math.max(60, NEED[Math.min(P.lv, MAX - 1)] * 1.6 | 0), 'kill'); M.add('tama', 120, 'kill'); if (host) result('clear', host); }));
    const rs = el('button', 'b warn', '成長の保存を消す', () => { if (!rs._arm) { rs._arm = setTimeout(() => { rs._arm = 0; rs.textContent = '成長の保存を消す'; }, 4000); rs.textContent = 'もう一度押すと消えます'; return; } clearTimeout(rs._arm); rs._arm = 0; rs.textContent = '成長の保存を消す'; M.dev.reset(); show(); });
    r5.appendChild(rs);
    root.appendChild(el('div', 'info', '購入は開発者モードでだけ成功します（通常は「準備中」）。Lv を設定すると、その Lv の経験値は 0 から。節目の報酬は、経験値で Lv が上がった時だけ。'));
  });
})();
