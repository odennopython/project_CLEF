// end.js：高難易度のエンド「辻風（仮）」の縦切り（docs/150 第 3 版 §16）。クラシックのスクリプト。stages.js の次、combat.js の前に読む（R.stages.current を差し替えるため）。
//   入口は開発者モードの時だけ（?dev・開発者モードの「全ステージを開く」・操作盤の「辻風を始める」が付ける sessionStorage kz.end.dev・検査の道具の ?manual）。それ以外では ?tsuji を付けても何もしない。
//   世界は当面、S1 の道を仮の器にする（統括 2026-12-13。辻風の街の部品は AR6 の 0 段の後）。作るのは世界の部品に依らない側：
//     辻（5 戦ごと）・嵐の型（辻ごとに 1 つ足す。深さの帯の山から seed で引く。3 辻ごとに「谷」＝足さない）・授け（3 枚から 1 枚、その回だけ）・刀の合わせ技・記録（最深の辻・出会った型・合わせ技）・
//     負けの画面の上の札（最深まであと何辻、負ける前の 2 秒の巻き戻し）。
//   変えない物：弾きの窓・一拍の窓・予兆の下限・技の入力。命 ＋1 は使わない。復活の札も縦切りでは出さない。音の既定は変えない。新しい画（世界の形）は作らない。
//   型（TYPES）は既にある規則だけ：風の帯（stages の windDir、docs/93 §4.3）・拍（combat の mod beat）・停電（mod dark）・待ち手（組の人数、composeSets の min）。
//   授けの効きは combat.js が R.end.mods() を読む（刀の SWm と同じ口の形）。合わせ技は combat.js が R.end.combo(id) で知らせる。
//   確かめ用：?es=<seed>・?tsujitypes=wind,beat,dark,mob（型の順を決め打ち）・?endb=all（授けを全部持って始める）・?endpick=0|1|2（札を自動で選ぶ）・?endpow=0（刀の威力の頭打ちを外す）・?duel=N（N 戦目から。main.js）
(() => {
  'use strict';
  const R = window.RIDE = window.RIDE || {}, Q = R.query = R.query || new URLSearchParams(location.search), SG = R.stages;
  const DEV = Q.has('dev') || Q.has('manual') || (() => { try { return localStorage.getItem('kazekiri.devall') === '1' || sessionStorage.getItem('kz.end.dev') === '1'; } catch (e) { return false; } })();
  R.end = { on: false, dev: DEV, mods: () => null, combo: () => {} };
  if (!(Q.has('tsuji') || Q.has('end')) || !DEV || !SG || !SG.defs || !SG.defs[1] || SG.n !== 1) return;

  // ───────────────────────── 表 ─────────────────────────
  const BOONS = [
    { id: 'chain', name: '連なり', line: '一拍が続くほど崩しが深い。ふつうの弾きで途切れる' },
    { id: 'kaze', name: '風纏い', line: '速いほど、弾いた後の差が長い。遅いと短い' },
    { id: 'mik', name: '見切り返し', line: '見切った直後の一太刀が、崩し斬りほど深い' },
    { id: 'nidachi', name: '二の太刀', line: '斬りを弾かれても、1 戦に 1 度だけ受け止める' },
    { id: 'tame', name: '居合溜め', line: '居合の構えを 1 秒置くと崩し斬りが深い。居合斬りは使えない' },
    { id: 'kazami', name: '風見', line: '次の辻で足される嵐の型が、先に見える' },
    { id: 'ichi', name: '一太刀', line: '一度斬られたら倒れる。弾きの崩しが 2 倍', vow: true },
    { id: 'mugaeshi', name: '無返し', line: '弾いた後に反撃できない。弾いた後の差が長い', vow: true },
  ];
  const BY = Object.fromEntries(BOONS.map((b) => [b.id, b]));
  // 嵐の型（docs/150 §11.2）：辻で幟の色と鈴の数で告げる。縦切りは帯一の 4 つ（既にある規則だけ）
  const TYPES = {
    wind: { name: '風の帯', flag: '#7fc8ff', bells: 1, band: 1, line: '追い風と向かい風が組ごとに入れ替わる' },
    beat: { name: '拍', flag: '#ffd36a', bells: 2, band: 1, line: '相手が拍子に乗って打つ' },
    dark: { name: '停電', flag: '#5b4a8a', bells: 3, band: 1, line: '構え合いの間、相手が闇に溶ける' },
    mob: { name: '待ち手', flag: '#ff8a70', bells: 4, band: 1, line: '組の相手が 1 人増える' },
  };
  // 合わせ技（docs/150 §15.2 の 1・2・5）：刀のアビリティの種（swords.js の ab）× 授け
  const COMBOS = {
    hakuhyo: { name: '薄氷', ab: 'heal', boon: 'ichi', line: '一拍を 3 回続けると、次の 1 太刀だけ斬られても倒れない' },
    notou: { name: '納刀', ab: 'ctr', boon: 'mugaeshi', line: '差の中の太刀に、反撃の崩しが乗る' },
    oikaze: { name: '追い風', ab: 'win', boon: 'kaze', line: '勢いの段 4 の間、向かい風でも差が縮まない' },
  };
  const PER = 5, TSUJI = 30;   // 1 区切り＝5 戦、縦切りは 30 辻（150 戦）まで（環と同じ長さ）

  // ───────────────────────── 記録（localStorage）と、この回の状態 ─────────────────────────
  const KEY = 'kazekiri.tsuji.v1';
  const rec = (() => { let o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { o = null; } return o && o.v === 1 ? o : { v: 1, best: 0, tries: 0, seen: {}, combos: {} }; })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) { /* 保存できなくても遊べる */ } };
  const run = { seed: (+Q.get('es') >>> 0) || ((Date.now() % 1000000) + 1), boons: [], tsuji: 0, types: [] };
  const BOONS0 = Q.get('endb') === 'all' ? BOONS.map((b) => b.id) : (Q.get('eb') || '').split(',').filter((k) => BY[k]);
  run.boons = BOONS0.slice();
  const has = (id) => run.boons.includes(id);
  const rng = (k) => { let a = (run.seed * 2654435761 + k * 40503) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];

  // ───────────────────────── 嵐の型の引き（1 本道：辻ごとに 1 つ。3 辻ごとに谷） ─────────────────────────
  //   辻 k（1 始まり）で足す型：TYPE_AT[k]（null＝谷）。同じ型も重ねて引ける（重なると強まる：風の帯は全部の組、拍・停電は数が増える、待ち手は 3 人まで）
  const TYPE_AT = (() => { const r = rng(5), forced = (Q.get('tsujitypes') || '').split(',').filter((k) => TYPES[k]), out = [null];
    let fi = 0; for (let k = 1; k <= TSUJI; k++) { if (k % 3 === 0 && !forced.length) { out.push(null); continue; }   // 谷（Tetris Effect の緩急、docs/150 §16）
      out.push(fi < forced.length ? forced[fi++] : pick(r, Object.keys(TYPES).filter((t) => TYPES[t].band <= 1 + Math.floor(k / 5)))); } return out; })();
  const typesUpTo = (k) => TYPE_AT.slice(1, k + 1).filter(Boolean);   // 辻 k を越えた後に乗っている型

  // ───────────────────────── 区切りの組み立て（S1 の表から。世界は S1 のまま） ─────────────────────────
  const src = SG.defs[1], clone = (f) => Object.assign({}, f, { ov: Object.assign({}, f.ov || {}) });
  const POOL = [[1, 2, 3], [3, 7, 8], [4, 6, 8], [2, 7], [9]];   // 区切りの 5 戦の候補（軽い → 重い。5 戦目は右腕）
  const beatOf = (() => { const b = src.boss; return b && b.mod && b.mod.type === 'beat' ? b.mod : null; })();
  function buildDef() {
    const sets = [], q = [], windDir = [];
    for (let k = 0; k < TSUJI; k++) {   // 区切り k（辻 k から辻 k+1 まで。k＝0 は最初の辻の前）
      const r = rng(100 + k), used = [], ty = typesUpTo(k), cnt = (t) => ty.filter((x) => x === t).length;
      POOL.forEach((pool, j) => { const cand = pool.filter((i) => !used.includes(i) && i < src.sets.length), si = cand.length ? pick(r, cand) : pool[0]; used.push(si);
        const boss = j === PER - 1 && k % 5 === 4;   // 5 辻ごとの「関」＝番太（S1 の主）
        const st = boss ? { foes: [clone(src.boss)] } : Object.assign({}, src.sets[si], { foes: src.sets[si].foes.map(clone) });
        if (k === 0 && j === 0) st.foes.length = 1;
        let wd = src.windDir ? src.windDir[si] || 0 : 0;
        if (cnt('wind')) wd = ((j + k) % 2 ? 1 : -1) * Math.min(1, 0.6 + 0.2 * cnt('wind'));   // 風の帯：組ごとに追い風と向かい風
        if (cnt('beat') && beatOf && j > 0 && j <= cnt('beat') * 2) { const f = st.foes[0]; if (f.b === 'teiso' && !f.mod && !boss) f.mod = Object.assign({}, beatOf, { phase: undefined }); }
        if (cnt('dark') && j > 0 && (j % 2 === 1 || cnt('dark') > 1)) { const f = st.foes[0]; if (!f.mod && !boss) f.mod = { type: 'dark', lead: 0.62 }; }
        if (cnt('mob') && !boss) st.min = Math.min(3, 1 + cnt('mob'));
        sets.push(st); q.push(src.q && src.q[si] ? src.q[si].slice() : ['']); windDir.push(wd); });
    }
    const last = sets.pop(); q.pop(); windDir.pop();
    return { n: 1, id: 'tsuji', title: '辻風', tsuji: true, end: true, wind: { start: 0.2, perSet: 0.006, boss: 1 }, windDir: windDir.concat([0]), q: q.concat([['']]), restart: [0], sets, boss: last.foes[0], bossRest: 4 };
  }
  const def = buildDef();
  // composeSets（combat.js）は st.min を読む。待ち手の型の組は 2〜3 人になる（囲みの人数の決まりのまま）

  // ───────────────────────── 授けの効き（combat.js が読む） ─────────────────────────
  const swAb = () => { try { const m = R.swords && R.swords.mods && R.swords.mods(); return m && Q.get('sword') !== 'off' ? m.ab : ''; } catch (e) { return ''; } };
  let MODS = null;
  const remod = () => { const ab = swAb(); MODS = { chain: has('chain'), kaze: has('kaze'), mik: has('mik'), nidachi: has('nidachi'), tame: has('tame'), kazami: has('kazami'), ichi: has('ichi'), mugaeshi: has('mugaeshi'),
    hakuhyo: has('ichi') && ab === 'heal', notou: has('mugaeshi') && ab === 'ctr', oikaze: has('kaze') && ab === 'win',
    powCap: Q.get('endpow') === '0' ? 9 : 1.3 }; };   // 刀の威力は辻風の中では ×1.3 で頭打ち（docs/150 §15）
  remod();

  // ───────────────────────── 行き先 ─────────────────────────
  const urlFor = (o) => { const p = new URLSearchParams(); p.set('stage', String(o.stage)); p.set('end', '1'); p.set('es', String(run.seed)); p.set('el', String(o.leg));
    if (o.boons && o.boons.length) p.set('eb', o.boons.join(',')); if (o.fork != null) p.set('ef', String(o.fork));
    for (const k of ['q', 'dpr', 'stats', 'bot', 'seed', 'endpick', 'endfork', 'endpow', 'edan', 'ends1yoi', 'nosw', 'shell', 'autostart', 'manual']) if (Q.has(k)) p.set(k, Q.get(k) || '1');
    return location.pathname + '?' + p.toString(); };
  const go = (url) => { try { sessionStorage.removeItem('kz.card'); } catch (e) { /* */ } const H = R.home; if (H && H.leaveTo) H.leaveTo(url, null); else location.replace(url); };
  R.end.urlFor = urlFor; R.end.go = go;
  // 負けたら区間 1 から（同じ seed、授けは失う）。区間 1 の負けはその場でやり直す（combat の retry）。区間 2 の負けは区間 1 のページへ
  SG.endRetry = run.leg > 0 ? () => go(urlFor({ stage: 1, leg: 0 })) : null;

  // ───────────────────────── 札の絵（動き）─────────────────────────
  // 1 枚 96×96 の canvas に、授けの動詞を 1.6 秒の繰り返しで描く。色は火花の色の決まり（docs/01）：白＝自分が弾いた、青白＝弾かれた・受けた、黄＝斬れた、珊瑚＝代償
  const COL = { white: '#ffffff', blue: '#9fdcff', gold: '#ffd36a', coral: '#ff8a70', ink: 'rgba(20,24,40,.0)', dim: 'rgba(255,255,255,.28)' };
  const ease = (u) => (u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u));
  function blade(g, x, y, a, len, col, w) { g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = col; g.lineWidth = w || 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(-len / 2, 0); g.lineTo(len / 2, 0); g.stroke(); g.restore(); }
  function spark(g, x, y, r, col, al) { g.save(); g.globalAlpha = al == null ? 1 : al; g.strokeStyle = col; g.lineWidth = 2; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.35, y + Math.sin(a) * r * 0.35); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); } g.restore(); }
  function ring(g, x, y, r, col, al, w) { g.save(); g.globalAlpha = al == null ? 1 : al; g.strokeStyle = col; g.lineWidth = w || 2; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); g.restore(); }
  function arc(g, x, y, r, a0, a1, col, w, al) { g.save(); g.globalAlpha = al == null ? 1 : al; g.strokeStyle = col; g.lineWidth = w || 4; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); g.restore(); }
  function bar(g, x, y, w, h, u, col) { g.fillStyle = COL.dim; g.fillRect(x, y, w, h); g.fillStyle = col; g.fillRect(x, y, w * Math.max(0, Math.min(1, u)), h); }
  function figure(g, x, y, s, col) { g.save(); g.fillStyle = col; g.beginPath(); g.arc(x, y - 22 * s, 6 * s, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(x - 7 * s, y - 14 * s); g.lineTo(x + 7 * s, y - 14 * s); g.lineTo(x + 9 * s, y + 6 * s); g.lineTo(x - 9 * s, y + 6 * s); g.closePath(); g.fill(); g.fillRect(x - 13 * s, y + 8 * s, 26 * s, 3 * s); g.restore(); }   // 板に乗る人の影
  const DRAW = {
    chain(g, t) { const u = t % 1.6; for (let i = 0; i < 3; i++) { const t0 = 0.15 + i * 0.38, k = ease((u - t0) / 0.2), x = 22 + i * 26, r = 9 + i * 4; if (u > t0) { spark(g, x, 48, r * (0.6 + 0.4 * k), COL.white, 1 - 0.3 * ease((u - t0 - 0.3) / 0.6)); ring(g, x, 48, r * 0.6, COL.white, 0.5 * k); } else ring(g, x, 48, 4, COL.dim, 1); } bar(g, 14, 80, 68, 4, ease((u - 0.15) / 1.1), COL.white); },
    kaze(g, t) { const u = t % 1.6, tier = Math.min(4, Math.floor(u / 0.3)); for (let i = 0; i < 5; i++) { g.fillStyle = i <= tier ? COL.white : COL.dim; g.fillRect(14 + i * 9, 60 - i * 7, 6, 8 + i * 7); } spark(g, 70, 34, 10, COL.white, 0.9); bar(g, 14, 80, 68, 4, (tier + 1) / 5, COL.gold); },
    mik(g, t) { const u = t % 1.6, dx = ease((u - 0.1) / 0.35) * 22; figure(g, 30 + dx, 64, 1, 'rgba(255,255,255,.85)'); arc(g, 62, 52, 22, -2.6, -2.6 + 2.4 * ease((u - 0.2) / 0.25), COL.dim, 3); if (u > 0.7) arc(g, 48, 50, 30, -0.6, -0.6 + 2.6 * ease((u - 0.7) / 0.25), COL.gold, 5); if (u > 0.9) spark(g, 70, 40, 14, COL.gold, 1 - ease((u - 1.0) / 0.5)); },
    nidachi(g, t) { const u = t % 1.6; blade(g, 40, 46, -0.7 + 0.4 * ease(u / 0.3), 52, COL.white, 3); blade(g, 58, 46, 0.7, 52, 'rgba(255,255,255,.55)', 3); if (u > 0.3 && u < 0.9) { spark(g, 49, 38, 12, COL.blue, 1 - ease((u - 0.5) / 0.4)); } if (u > 0.9) { ring(g, 49, 38, 10 + 8 * ease((u - 0.9) / 0.4), COL.blue, 1 - ease((u - 1.0) / 0.5), 3); } g.fillStyle = COL.white; g.font = '600 12px sans-serif'; g.fillText(u > 0.9 ? '' : '', 0, 0); },
    tame(g, t) { const u = t % 1.6, k = ease(u / 1.0); arc(g, 48, 50, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k, COL.white, 3); blade(g, 48, 50, 0, 36, 'rgba(255,255,255,.7)', 4); if (u > 1.05) { const d = ease((u - 1.05) / 0.2); blade(g, 48, 50 + 18 * d, Math.PI / 2, 40, COL.gold, 5); spark(g, 48, 74, 14 * d, COL.gold, 1 - ease((u - 1.25) / 0.35)); } },
    kazami(g, t) { const u = t % 1.6; g.strokeStyle = COL.dim; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(48, 84); g.lineTo(48, 58); g.lineTo(24, 22); g.moveTo(48, 58); g.lineTo(72, 22); g.stroke(); const k = ease((u - 0.2) / 0.5); figure(g, 24, 24, 0.6, `rgba(255,255,255,${0.15 + 0.75 * k})`); figure(g, 72, 24, 0.6, `rgba(255,255,255,${0.15 + 0.75 * k})`); ring(g, 48, 58, 6 + 3 * Math.sin(u * 4), COL.white, 0.8); },
    ichi(g, t) { const u = t % 1.6; g.save(); g.fillStyle = COL.coral; g.globalAlpha = 1 - ease((u - 0.6) / 0.3); g.translate(26, 40); g.rotate(Math.PI / 4); g.fillRect(-7, -7, 14, 14); g.restore(); if (u > 0.55) arc(g, 26, 40, 16, -1.2, 0.6, COL.coral, 3, 1 - ease((u - 0.9) / 0.5)); spark(g, 66, 46, 10 + 8 * ease((u - 0.2) / 0.3), COL.white, 1); spark(g, 66, 46, 6 + 14 * ease((u - 0.3) / 0.4), COL.white, 0.6); bar(g, 14, 80, 68, 4, 1, COL.white); g.fillStyle = COL.gold; g.fillRect(14, 80, 68 * 0.5 * ease((u - 0.2) / 0.6), 4); },
    mugaeshi(g, t) { const u = t % 1.6; spark(g, 30, 42, 12, COL.white, 1 - ease((u - 0.4) / 0.6)); g.strokeStyle = COL.coral; g.lineWidth = 3; g.beginPath(); g.moveTo(54, 30); g.lineTo(78, 54); g.moveTo(78, 30); g.lineTo(54, 54); g.stroke(); arc(g, 66, 42, 13, -2.2, 0.2, COL.dim, 3); bar(g, 14, 76, 68, 6, ease(u / 1.4), COL.white); },
  };
  // 世界のギミックの印（分かれ道の道の上に出す）
  const GDRAW = {
    wind(g, t) { for (let i = 0; i < 2; i++) { const x = 18 + i * 32, s = i ? -1 : 1, w = Math.sin(t * 5 + i) * 3; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 50); g.lineTo(x, 14); g.stroke(); g.fillStyle = i ? COL.blue : COL.white; g.beginPath(); g.moveTo(x, 14); g.quadraticCurveTo(x + s * 10, 18 + w, x + s * 20, 16 + w); g.lineTo(x + s * 20, 28 + w); g.quadraticCurveTo(x + s * 10, 30 + w, x, 26); g.fill(); } },
    beat(g, t) { const k = (t * 1.4) % 1; for (let i = 0; i < 4; i++) { g.fillStyle = Math.floor((t * 1.4 * 4) % 4) === i ? COL.white : COL.dim; g.beginPath(); g.arc(14 + i * 14, 40, 5, 0, Math.PI * 2); g.fill(); } ring(g, 14 + Math.floor((t * 5.6) % 4) * 14, 40, 6 + 6 * k, COL.white, 1 - k); },
    dark(g, t) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(4, 8, 56, 48); const f = Math.sin(t * 3) > 0.6; blade(g, 32, 32, -0.6, 30, f ? COL.white : 'rgba(255,255,255,.25)', 2); if (f) spark(g, 42, 24, 8, COL.white, 0.9); },
  };
  const loops = new Set(); let raf = 0;
  const tick = (now) => { raf = 0; const t = now / 1000; for (const L of loops) { if (!L.c.isConnected) { loops.delete(L); continue; } const g = L.g; g.clearRect(0, 0, L.c.width, L.c.height); g.save(); g.scale(L.c.width / L.w, L.c.height / L.w); L.f(g, t + L.ph); g.restore(); } if (loops.size) raf = requestAnimationFrame(tick); };
  const pict = (f, size, w, ph) => { const c = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1); c.width = c.height = Math.round(size * dpr); c.style.width = c.style.height = size + 'px'; const L = { c, g: c.getContext('2d'), f, w: w || 96, ph: ph || 0 }; loops.add(L); if (!raf) raf = requestAnimationFrame(tick); return c; };
  R.end.pict = (id, size) => pict(DRAW[id], size || 96);
  R.end.gpict = (id, size) => pict(GDRAW[id], size || 64, 64);

  // ───────────────────────── 画面の型 ─────────────────────────
  const MIN = "'Shippori Mincho','Hiragino Mincho ProN','Yu Mincho','YuMincho','Noto Serif JP',serif";
  const css = `
  .kz-end{position:fixed;inset:0;z-index:80;display:flex;flex-direction:column;align-items:stretch;justify-content:center;gap:12px;padding:calc(env(safe-area-inset-top) + 56px) 16px calc(env(safe-area-inset-bottom) + 28px);
    background:linear-gradient(180deg,rgba(14,18,34,.0) 0%,rgba(14,18,34,.55) 30%,rgba(14,18,34,.78) 100%);font-family:${MIN};color:#fff;opacity:0;transition:opacity .45s}
  .kz-end.in{opacity:1}
  .kz-end .hd{display:flex;align-items:center;gap:10px;font-size:15px;letter-spacing:.12em;opacity:.9;margin:0 4px 2px}
  .kz-end .hd .dots{display:flex;gap:6px}.kz-end .hd .dots i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.3)}.kz-end .hd .dots i.on{background:#fff}
  .kz-end .card{display:flex;align-items:center;gap:12px;padding:10px 14px 10px 10px;border-radius:14px;background:rgba(250,246,238,.08);border:1px solid rgba(255,255,255,.22);transform:translateY(14px);opacity:0;transition:transform .5s cubic-bezier(.2,.8,.2,1),opacity .5s,background .25s,border-color .25s}
  .kz-end.in .card{transform:none;opacity:1}
  .kz-end .card.vow{border-color:rgba(255,138,112,.7)}
  .kz-end .card:active,.kz-end .card.sel{background:rgba(255,255,255,.2);border-color:#fff}
  .kz-end .card canvas{flex:0 0 auto;border-radius:10px;background:rgba(10,14,28,.55)}
  .kz-end .card h3{font-size:20px;font-weight:600;margin:0;letter-spacing:.06em}.kz-end .card h3 .v{font-size:12px;color:#ffb3a3;margin-right:6px;letter-spacing:.1em}
  .kz-end .card p{font-size:13px;line-height:1.5;margin:3px 0 0;opacity:.86;font-family:'Zen Kaku Gothic New','Hiragino Sans','Yu Gothic',sans-serif}
  .kz-end .skip{align-self:center;margin-top:6px;padding:10px 22px;border-radius:22px;border:1px solid rgba(255,255,255,.35);background:none;color:#fff;font:15px ${MIN};letter-spacing:.1em;opacity:.8}
  .kz-end .roads{display:flex;gap:12px}
  .kz-end .road{flex:1;display:flex;flex-direction:column;align-items:stretch;border-radius:14px;overflow:hidden;border:1px solid rgba(255,255,255,.25);background:rgba(250,246,238,.06);transform:translateY(14px);opacity:0;transition:transform .5s cubic-bezier(.2,.8,.2,1),opacity .5s}
  .kz-end.in .road{transform:none;opacity:1}
  .kz-end .road .sky{height:120px;position:relative}.kz-end .road .sky b{position:absolute;left:10px;bottom:8px;font-size:18px;font-weight:600;text-shadow:0 1px 4px rgba(0,0,0,.5)}
  .kz-end .road .gm{display:flex;gap:6px;padding:8px;justify-content:center}.kz-end .road .gm canvas{border-radius:8px;background:rgba(10,14,28,.55)}
  .kz-end .road .foes{display:flex;gap:4px;justify-content:center;padding:0 8px 10px;min-height:30px}
  .kz-end .road .foes i{display:block;width:18px;height:26px;background:rgba(255,255,255,.85);clip-path:polygon(50% 0,72% 14%,62% 30%,100% 40%,86% 100%,14% 100%,0 40%,38% 30%,28% 14%)}
  .kz-end .road .foes i.n{background:#ffe2a8}.kz-end .road .foes i.o{background:#cfe0ff;transform:scale(1.15)}
  .kz-end .road .foes .q{font-size:22px;opacity:.5}
  .kz-endhud{position:fixed;left:12px;top:calc(env(safe-area-inset-top) + 44px);z-index:30;display:flex;gap:4px;pointer-events:none;opacity:.85}
  .kz-endhud canvas{border-radius:6px;background:rgba(10,14,28,.45)}`;
  const style = () => { if (document.getElementById('kz-end-css')) return; const s = document.createElement('style'); s.id = 'kz-end-css'; s.textContent = css; document.head.appendChild(s); };
  const $ = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const tap = (el, f) => el.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); f(); });
  const sfx = (n) => { try { if (R.audio && R.audio.sfx) R.audio.sfx(n, {}); } catch (e) { /* 無音でも */ } };
  GDRAW.mob = (g, t) => { for (let i = 0; i < 3; i++) { const a = i === 2 ? 0.35 + 0.35 * Math.sin(t * 3) : 0.9; g.fillStyle = `rgba(255,255,255,${a})`; const x = 14 + i * 18; g.beginPath(); g.arc(x, 20, 5, 0, Math.PI * 2); g.fill(); g.fillRect(x - 6, 28, 12, 20); } };

  // 嵐の型の印：幟（色と、型ごとの紋）と鈴の数。辻の札と、遊びの中の左上に出す
  const flagPict = (id, size) => pict((g, t) => { const T = TYPES[id], w = Math.sin(t * 4) * 3; g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(26, 88); g.lineTo(26, 10); g.stroke();
    g.fillStyle = T.flag; g.beginPath(); g.moveTo(26, 12); g.quadraticCurveTo(48, 16 + w, 72, 14 + w); g.lineTo(72, 56 + w); g.quadraticCurveTo(48, 58 + w, 26, 54); g.fill();
    g.save(); g.translate(49, 35 + w * 0.6); g.scale(0.55, 0.55); g.translate(-32, -32); GDRAW[id](g, t); g.restore();
    for (let i = 0; i < T.bells; i++) { const sw = Math.sin(t * 5 + i) * 2; g.fillStyle = '#ffd36a'; g.beginPath(); g.arc(40 + i * 11 + sw, 74, 4, 0, Math.PI * 2); g.fill(); } }, size || 96, 96);

  R.end = Object.assign(R.end, { on: true, dev: DEV, run, rec, BOONS, TYPES, COMBOS, TYPE_AT, def, has, mods: () => MODS, PER });
  // stages.js の口を差し替える（環と同じ考え：世界は ?stage=1 のまま、敵と規則だけを辻風にする。環の記録は触らない）
  SG.current = def; SG.end = true; SG.ring = false;
  SG.skills = () => ({ mawari: true, kazenori: true, kuzushi: true, iaigiri: !has('tame') });   // 辻風は全ステージの後＝技は全部（居合溜めは居合斬りを捨てる）
  SG.toTeach = () => ({}); SG.basicTaught = () => true; SG.taught = () => {};
  SG.noteTry = () => { rec.tries++; save(); }; SG.noteReach = () => {}; SG.noteDeath = () => {}; SG.noteClear = () => null;
  SG.endRetry = null;

  // ───────────────────────── 画面の部品 ─────────────────────────
  const css2 = `
  .kz-end .tj{display:flex;flex-direction:column;align-items:center;gap:6px;margin-bottom:6px}
  .kz-end .tj .no{font-size:15px;letter-spacing:.3em;opacity:.85}.kz-end .tj .no b{font-size:40px;font-weight:600;letter-spacing:.05em;margin:0 6px}
  .kz-end .tj .ty{display:flex;align-items:center;gap:10px}.kz-end .tj .ty .nm{font-size:18px}.kz-end .tj .ty .ln{font-size:12px;opacity:.8;font-family:'Zen Kaku Gothic New','Hiragino Sans',sans-serif}
  .kz-end .tj .best{font-size:12px;opacity:.75;font-family:'Zen Kaku Gothic New','Hiragino Sans',sans-serif}
  .kz-toast{position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 92px);transform:translateX(-50%);z-index:70;display:flex;align-items:center;gap:10px;padding:8px 14px 8px 8px;border-radius:14px;background:rgba(14,18,34,.72);border:1px solid rgba(255,211,106,.8);color:#fff;font-family:${MIN};opacity:0;transition:opacity .3s;pointer-events:none}
  .kz-toast.in{opacity:1}.kz-toast b{font-size:18px;font-weight:600}.kz-toast small{display:block;font-size:11px;opacity:.85;font-family:'Zen Kaku Gothic New','Hiragino Sans',sans-serif}
  .kz-lose{position:fixed;left:16px;right:16px;top:calc(env(safe-area-inset-top) + 16px);z-index:120;display:flex;gap:12px;align-items:flex-start;padding:10px;border-radius:14px;background:rgba(10,12,24,.72);color:#fff;font-family:${MIN};pointer-events:none;opacity:0;transition:opacity .5s}
  .kz-lose.in{opacity:1}.kz-lose canvas{border-radius:8px;flex:0 0 auto}
  .kz-lose .tx{display:flex;flex-direction:column;gap:4px}.kz-lose .tx .a{font-size:14px;opacity:.85}.kz-lose .tx .a b{font-size:30px;font-weight:600;margin:0 4px}
  .kz-lose .tx .s{font-size:12px;opacity:.8;font-family:'Zen Kaku Gothic New','Hiragino Sans',sans-serif;line-height:1.5}`;
  const style2 = () => { style(); if (document.getElementById('kz-end-css2')) return; const s = document.createElement('style'); s.id = 'kz-end-css2'; s.textContent = css2; document.head.appendChild(s); };

  // 授けの 3 枚：1 枚は必ず誓い。持っている札は出さない。まだ出していない合わせ技に掛かる札は縁を光らせる（発見の引き）
  function offer(k) { const r = rng(21 + k), pool = BOONS.filter((b) => !has(b.id)), vows = pool.filter((b) => b.vow), rest = pool.filter((b) => !b.vow), out = [];
    if (vows.length) out.push(pick(r, vows)); while (out.length < 3 && rest.length) { const b = pick(r, rest); rest.splice(rest.indexOf(b), 1); out.push(b); }
    return out.sort(() => r() - 0.5); }
  const comboFor = (id) => { const ab = swAb(); return Object.keys(COMBOS).find((c) => COMBOS[c].boon === id && COMBOS[c].ab === ab) || null; };

  // 辻の札：辻の数（最深との比べ）・足された嵐の型（初めての型だけ名前と 1 行）・授けの 3 枚
  function showTsuji(k, done) {
    style2(); const L = $('div', 'kz-end'); const ty = TYPE_AT[k], first = ty && !rec.seen[ty];
    const top = $('div', 'tj', `<div class="no">辻<b class="num">${k}</b></div>`);
    if (ty) { const row = $('div', 'ty'); row.appendChild(flagPict(ty, 64)); row.appendChild($('div', '', `<div class="nm">${first ? TYPES[ty].name : ''}</div><div class="ln">${first ? TYPES[ty].line : ''}</div>`)); top.appendChild(row); }
    else top.appendChild($('div', 'best', '風が凪ぐ（この辻では型が増えない）'));
    if (has('kazami') && TYPE_AT[k + 1]) { const row = $('div', 'ty'); row.style.opacity = '.7'; const c = flagPict(TYPE_AT[k + 1], 40); row.appendChild(c); row.appendChild($('div', 'ln', '次の辻')); top.appendChild(row); }
    top.appendChild($('div', 'best', rec.best ? (k > rec.best ? '最深を越えた' : `最深 辻 ${rec.best}`) : ''));
    L.appendChild(top); L.appendChild($('div', 'hd', '<span>授けを 1 つ</span>'));
    const cards = offer(k); let chosen = false;
    cards.forEach((b, i) => { const cb = comboFor(b.id), c = $('div', 'card' + (b.vow ? ' vow' : '')); if (cb && !rec.combos[cb]) c.style.boxShadow = '0 0 0 2px rgba(255,211,106,.85), 0 0 18px rgba(255,211,106,.45)';
      c.appendChild(pict(DRAW[b.id], 76, 96, i * 0.4)); c.appendChild($('div', '', `<h3>${b.vow ? '<span class="v">誓い</span>' : ''}${b.name}</h3><p>${b.line}</p>`)); c.style.transitionDelay = (0.08 * i) + 's';
      tap(c, () => { if (chosen) return; chosen = true; c.classList.add('sel'); sfx('ui_ok'); setTimeout(() => { L.remove(); R.end.ui = null; done(b.id); }, 380); }); L.appendChild(c); });
    const sk = $('button', 'skip', '取らない'); tap(sk, () => { if (chosen) return; chosen = true; sfx('ui_back'); L.remove(); R.end.ui = null; done(null); }); L.appendChild(sk);
    document.body.appendChild(L); requestAnimationFrame(() => requestAnimationFrame(() => L.classList.add('in')));
    R.end.ui = { kind: 'tsuji', k, cards: cards.map((b) => b.id), pick: (i) => { const c = L.querySelectorAll('.card')[i]; if (c) c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); else sk.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); } };
    if (ty && first) { rec.seen[ty] = k; save(); }
    const ap = Q.get('endpick'); if (ap != null) setTimeout(() => R.end.ui && R.end.ui.k === k && R.end.ui.pick(+ap | 0), 1400);
  }
  // 遊びの中：左上に、乗っている嵐の型の幟（小）と持っている授けの印。HUD の決まり（docs/01 2026-12-08）
  let HUD = null;
  function hud() { if (HUD) HUD.remove(); style2(); HUD = $('div', 'kz-endhud'); run.types.forEach((t, i) => HUD.appendChild(flagPict(t, 30))); if (run.types.length && run.boons.length) HUD.appendChild($('span', '', '')).style.width = '6px';
    run.boons.forEach((id, i) => HUD.appendChild(pict(DRAW[id], 30, 96, i * 0.3))); document.body.appendChild(HUD); }
  // 合わせ技の知らせ（初めての時は図鑑に残す）
  const shown = {};
  R.end.combo = (id) => { if (shown[id] || !COMBOS[id]) return; shown[id] = true; const fresh = !rec.combos[id]; rec.combos[id] = rec.combos[id] || run.tsuji || 1; save(); style2();
    const T = $('div', 'kz-toast'); T.appendChild(pict(DRAW[COMBOS[id].boon], 40, 96)); T.appendChild($('div', '', `<b>${fresh ? '合わせ技　' : ''}${COMBOS[id].name}</b><small>${COMBOS[id].line}</small>`)); document.body.appendChild(T);
    requestAnimationFrame(() => T.classList.add('in')); setTimeout(() => { T.classList.remove('in'); setTimeout(() => T.remove(), 400); }, 2600); sfx('ui_ok'); };

  // ───────────────────────── 負ける前の 2 秒（巻き戻しの絵） ─────────────────────────
  //   描いた直後（main.js の R.afterDraw）に、遊びの 0.1 秒ごとに小さな絵（150×324）を写して 20 枚を回して持つ（約 3.9MB）。予兆の始まりと斬られた時刻も持つ
  const REW = { n: 20, w: 150, h: 324, buf: [], last: -9, marks: [] };
  const simT = () => { const S = R.combat && R.combat.sim && R.combat.sim(); return S ? S.rt : 0; };
  R.afterDraw = (cv) => { if (R.state && R.state.phase !== 'duel' && R.state.phase !== 'intro') return; const t = simT(); if (t - REW.last < 0.1) return; REW.last = t;
    let c = REW.buf.length >= REW.n ? REW.buf.shift().c : null; if (!c) { c = document.createElement('canvas'); c.width = REW.w; c.height = REW.h; }
    try { c.getContext('2d').drawImage(cv, 0, 0, REW.w, REW.h); } catch (e) { return; } REW.buf.push({ c, t }); };
  if (R.bus) { R.bus.on('enemy:tell', (d) => { REW.marks.push({ t: simT(), k: 'tell', big: !!(d && (d.big || d.held)) }); if (REW.marks.length > 40) REW.marks.shift(); });
    R.bus.on('playerHit', () => { REW.marks.push({ t: simT(), k: 'hit' }); }); }
  function showLose() {
    style2(); const reached = run.tsuji, best = Math.max(rec.best, reached), L = $('div', 'kz-lose');
    const cv = document.createElement('canvas'); cv.width = REW.w; cv.height = REW.h; cv.style.width = '120px'; cv.style.height = '259px'; L.appendChild(cv);
    const left = rec.best > reached ? rec.best - reached : 0;
    L.appendChild($('div', 'tx', `<div class="a">${left ? `最深まで あと<b class="num">${left}</b>辻` : `最深<b class="num">${best}</b>辻`}</div><div class="s">届いた辻 ${reached}<br>嵐の型 ${run.types.length}・授け ${run.boons.length}<br>負ける前の 2 秒（黄の輪＝予兆の始まり、赤＝斬られた）</div>`));
    document.body.appendChild(L); requestAnimationFrame(() => L.classList.add('in'));
    const fr = REW.buf.slice(), t0 = fr.length ? fr[0].t : 0, t1 = fr.length ? fr[fr.length - 1].t : 0, g = cv.getContext('2d'); let i = 0;
    const tells = REW.marks.filter((m) => m.t >= t0 - 0.05 && m.t <= t1 + 0.1);
    const step = () => { if (!L.isConnected || !fr.length) return; const f = fr[i % fr.length]; g.drawImage(f.c, 0, 0);
      for (const m of tells) if (Math.abs(m.t - f.t) < 0.35) { const a = 1 - Math.abs(m.t - f.t) / 0.35; g.strokeStyle = m.k === 'hit' ? `rgba(255,90,80,${a})` : `rgba(255,211,106,${a})`; g.lineWidth = 4; g.beginPath(); g.arc(REW.w / 2, REW.h * 0.42, 34 + (1 - a) * 18, 0, Math.PI * 2); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, REW.h - 14, REW.w, 14); g.fillStyle = '#fff'; g.fillRect(0, REW.h - 14, REW.w * ((i % fr.length) + 1) / fr.length, 3);
      i++; setTimeout(step, (i % fr.length) === 0 ? 900 : 200); };   // 半分の速さ（0.1 秒の絵を 0.2 秒ずつ）で繰り返す
    step(); R.end.loseEl = L; return L; }

  // ───────────────────────── 流れ ─────────────────────────
  const setTsuji = (k) => { run.tsuji = k; run.types = typesUpTo(k); hud(); };
  if (R.bus) {
    R.bus.on('duel:start', (d) => { if (!d) return; { const k = Math.floor((d.n | 0) / PER); if (k !== run.tsuji) setTsuji(k); }   /* ?duel=N で途中から入った時も、その区切りの型を乗せて見せる */ if (d.restart || d.retry || d.n === 0) { if (d.n === 0 || d.restart) { run.boons = BOONS0.slice(); remod(); setTsuji(Math.floor((d.n | 0) / PER)); } if (R.end.loseEl) { R.end.loseEl.remove(); R.end.loseEl = null; } REW.buf = []; REW.marks = []; } });
    R.bus.on('duel:clear', (d) => { const n = d ? d.n | 0 : -1; if ((n + 1) % PER !== 0) return; const k = (n + 1) / PER; if (k > rec.best) { rec.best = k; save(); }
      const C = R.combat; if (C && C.setPaused) C.setPaused(true);   // 辻：風が止まる（遊びを止めて札を出す）
      setTimeout(() => showTsuji(k, (id) => { if (id) run.boons.push(id); remod(); setTsuji(k); if (C && C.setPaused) C.setPaused(false); }), 1100); });
    R.bus.on('gameover', () => { if (R.end.ui) R.end.ui = null; setTimeout(showLose, 900); });
  }
  const boot = () => { setTsuji(0); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  R.end.showAll = () => { style2(); const L = $('div', 'kz-end in'); L.style.gap = '8px'; L.style.justifyContent = 'flex-start'; L.appendChild($('div', 'hd', '<span>授け（縦切りの 8 枚）</span>'));
    BOONS.forEach((b) => { const c = $('div', 'card' + (b.vow ? ' vow' : '')); c.appendChild(pict(DRAW[b.id], 64, 96, 0)); c.appendChild($('div', '', `<h3>${b.vow ? '<span class="v">誓い</span>' : ''}${b.name}</h3><p>${b.line}</p>`)); L.appendChild(c); });
    document.body.appendChild(L); return L; };
  R.end.showTypes = () => { style2(); const L = $('div', 'kz-end in'); L.style.justifyContent = 'flex-start'; L.appendChild($('div', 'hd', '<span>嵐の型（縦切りの 4 つ）</span>'));
    Object.keys(TYPES).forEach((id) => { const c = $('div', 'card'); c.appendChild(flagPict(id, 72)); c.appendChild($('div', '', `<h3>${TYPES[id].name}</h3><p>${TYPES[id].line}</p>`)); L.appendChild(c); }); document.body.appendChild(L); return L; };
  R.end.showTsuji = showTsuji; R.end.showLose = showLose;
  console.info('[tsuji] seed', run.seed, '型の並び', TYPE_AT.slice(1, 13).map((t) => t || '谷').join(','), '授け', run.boons.join(',') || '無し', '最深', rec.best);
})();
