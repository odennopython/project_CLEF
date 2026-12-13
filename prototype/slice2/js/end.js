// end.js：高難易度のエンド「辻風（仮）」の縦切り（docs/150 第 3 版 §16）。クラシックのスクリプト。stages.js の次、combat.js の前に読む（R.stages.current を差し替えるため）。
//   入口は開発者モードの時だけ（?dev・開発者モードの「全ステージを開く」・操作盤の「辻風を始める」が付ける sessionStorage kz.end.dev・検査の道具の ?manual）。それ以外では ?tsuji を付けても何もしない。
//   世界は当面、S1 の道を仮の器にする（統括 2026-12-13。辻風の街の部品は AR6 の 0 段の後）。作るのは世界の部品に依らない側：
//     辻（5 戦ごと）・嵐の型（辻ごとに 1 つ足す。深さの帯の山から seed で引く。谷（辻 4・9・15・22・30）＝足さない）・授け（3 枚から 1 枚、その回だけ）・刀の合わせ技・記録（最深の辻・出会った型・合わせ技）・
//     負けの画面の上の札（最深まであと何辻、負ける前の 2 秒の巻き戻し）。
//   変えない物：弾きの窓・一拍の窓・予兆の下限・技の入力。命 ＋1 は使わない。復活の札も縦切りでは出さない。音の既定は変えない。新しい画（世界の形）は作らない。
//   型（TYPES）は既にある規則だけ：風の帯（stages の windDir、docs/93 §4.3）・拍（combat の mod beat）・停電（mod dark）・待ち手（組の人数、composeSets の min）。
//   授けの効きは combat.js が R.end.mods() を読む（刀の SWm と同じ口の形）。合わせ技は combat.js が R.end.combo(id) で知らせる。
//   確かめ用：?es=<seed>・?tsujitypes=wind,beat,dark,mob（型の順を決め打ち）・?endb=all（授けを全部持って始める）・?endpick=0|1|2|nv（札を自動で選ぶ。nv＝誓いでない最初の札、無ければ取らない）・?endpow=0（刀の威力の頭打ちを外す）・?duel=N（N 戦目から。main.js）
(() => {
  'use strict';
  const R = window.RIDE = window.RIDE || {}, Q = R.query = R.query || new URLSearchParams(location.search), SG = R.stages;
  const DEV = Q.has('dev') || Q.has('manual') || (() => { try { return localStorage.getItem('kazekiri.devall') === '1' || sessionStorage.getItem('kz.end.dev') === '1'; } catch (e) { return false; } })();
  R.end = { on: false, dev: DEV, mods: () => null, combo: () => {} };
  if (!(Q.get('tsuji') === '1' || Q.has('end')) || !SG || !SG.defs || !SG.defs[1] || SG.n !== 1) return;
  if (!DEV && !(typeof SG.ringOpen === 'function' && SG.ringOpen())) return;   // ふつうの入り口（統括 2026-12-13、ホームの「飆」の枠）：開く条件は前の環と同じ（ステージ 3 のクリア）。開発者は条件なし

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
    yomi: { name: '読み返し', flag: '#9fe6b8', bells: 2, band: 1, line: '相手が斬りを受け、癖を読んで返す' },
    okure: { name: '遅らせ', flag: '#e6a8ff', bells: 3, band: 2, line: '相手が溜めを見せてから半拍遅れて打つ' },
    kamae: { name: '堅い構え', flag: '#c9d3e0', bells: 4, band: 2, line: '相手の構えが早く戻る。差の中で崩し切る' },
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
  const run = { seed: (+Q.get('es') >>> 0) || ((Date.now() % 1000000) + 1), boons: [], gone: [], lv: {}, tsuji: 0, types: [] };
  // 授けは 4 つまで（統括 2026-12-13、docs/150 §18.11）。5 つ目を取る時は 1 つ手放す。手放した授けは、その走りでは二度と出ない（run.gone）
  const MAXB = +(Q.get('endmax') || 4);
  const BOONS0 = Q.get('endb') === 'all' ? BOONS.map((b) => b.id) : (Q.get('eb') || '').split(',').filter((k) => BY[k]);
  run.boons = BOONS0.slice();
  const has = (id) => run.boons.includes(id);
  const rng = (k) => { let a = (run.seed * 2654435761 + k * 40503) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];

  // ───────────────────────── 嵐の型の引き（1 本道：辻ごとに 1 つ。谷は辻 4・9・15・22・30） ─────────────────────────
  //   辻 k（1 始まり）で足す型：TYPE_AT[k]（null＝谷）。同じ型も重ねて引ける（重なると強まる：風の帯は全部の組、拍・停電は数が増える、待ち手は 3 人まで）
  const drawTypes = () => { const r = rng(5), forced = (Q.get('tsujitypes') || '').split(',').filter((k) => TYPES[k]), out = [null];
    let fi = 0; for (let k = 1; k <= TSUJI; k++) { if (VALLEY(k) && !forced.length) { out.push(null); continue; }   // 谷（Tetris Effect の緩急、docs/150 §16）
      out.push(fi < forced.length ? forced[fi++] : pick(r, Object.keys(TYPES).filter((t) => TYPES[t].band <= 1 + Math.floor(k / 5) && (t !== 'dark' || NIGHT)))); } return out; };
  // 谷の置き方（統括 2026-12-13：human の中央値が 6 を越えたら谷で合わせる）。?tvalley=3,6,9 で決め打ち（確かめ用。前の形＝3 辻ごと）
  //   頁の bot（流れ 0.6）で 3 辻ごとの谷は human の中央値 8（1,2,3,6,10+×4）。授けが揃った後に楽になるので、谷の間を開いていく（4,5,6,7,8）＝深いほど型が重なる
  const VALLEYS = [4, 9, 15, 22, 30];
  const VALLEY = (() => { const v = (Q.get('tvalley') || '').split(',').map(Number).filter((x) => x > 0); return v.length ? (k) => v.includes(k) : (k) => VALLEYS.includes(k); })();
  const NIGHT = Q.get('tsujidark') === '1';   // 停電は夜の器でだけ山に入れる（統括 2026-12-13：S1 の昼の器では効かない）。?tsujitypes=dark か ?tsujidark=1 で確かめる
  let TYPE_AT = drawTypes();
  const typesUpTo = (k) => TYPE_AT.slice(1, k + 1).filter(Boolean);   // 辻 k を越えた後に乗っている型

  // ───────────────────────── 区切りの組み立て（S1 の表から。世界は S1 のまま） ─────────────────────────
  const src = SG.defs[1], clone = (f) => Object.assign({}, f, { ov: Object.assign({}, f.ov || {}) });
  const POOL = [[1, 2, 3], [3, 7, 8], [4, 6, 8], [2, 7], [9]];   // 区切りの 5 戦の候補（軽い → 重い。5 戦目は右腕）
  const beatOf = (() => { const b = src.boss; return b && b.mod && b.mod.type === 'beat' ? b.mod : null; })();
  // 拍の句は得物ごと（統括 2026-12-13：見えない型を作らない）。定速会＝S1 の番太の拍子木の句、猫足＝S2 の招きの第二形の太鼓の句。ほかの得物（大太刀など）は写せないので、拍の区切りの組に置かない
  const BEAT_BY = { teiso: beatOf, neko: (() => { const b = SG.defs[2] && SG.defs[2].boss; return b && b.mod2 && b.mod2.type === 'beat' ? b.mod2 : null; })() };
  const beatFor = (id) => { const m = BEAT_BY[id]; return m ? Object.assign({}, m, { phase: undefined }) : null; };
  const canBeat = (st) => st.foes.every((f) => !!BEAT_BY[f.b] && !f.mod);   // 元から型を持つ組（囲み・型の組など）には拍を重ねられない
  // ───────────────────────── 部品の世界（docs/150 §18。?tworld=1 と一緒の時だけ） ─────────────────────────
  //   骨：組 k は区間 k の上で戦う（区間＝街の 1 区間。地形の表の帯 fight＝組、AR6 の js/tsuji.js・terrain.js）。辻 k で次の区切り（区間 5k〜5k+4）の部品を決める。
  //   型と部品の掛け合わせ（§18.3）：風の帯は P1（町家）の組だけ向きを入れ替える。拍は P2（軒下）の組の定速会に拍の型を写す。P3（石段）は高さの理（型は足さない）。
  //   決まり：乗っている「部品に結ぶ型」の部品を区切りに最低 1 つ。同じ部品は 3 つまで。5 組目（右腕・関の主）は P2 に置かない。
  //   AR6 の口（R.tsuji.plan(頭, 列)・partAt(区間)・rebuild(頭, 数)）は main.js の後に出来るので、使う時に探す。無い間は仮の口（記録だけ）
  const WORLD = Q.get('tworld') === '1';
  const PART = { P1: 0, P2: 1, P3: 2 }, PART_OF_TYPE = { wind: 0, beat: 1 };
  const PLAN = { parts: [] };   // 区間ごとの部品（0＝P1・1＝P2・2＝P3）。仮の口でも、本物の口でも、ここに持つ
  const tsujiApi = () => { const T = R.tsuji; return T && typeof T.plan === 'function' ? T : null; };
  function planSeg(k, head, len) {   // 区切り k の部品を決める（seed と、その時に乗っている型から）。head＝書く区間の頭（既定 5k）、len＝書く区間の数（既定 5。世界では主人公の先 15 区間の穴を埋める分）
    if (head == null) head = PER * k; if (!(len >= 1)) len = PER; const r = rng(300 + k), ty = typesUpTo(k), need = [...new Set(ty.filter((t) => t in PART_OF_TYPE).map((t) => PART_OF_TYPE[t]))], out = [];
    for (let j = 0; j < len; j++) { let p = Math.floor(r() * 3); if (j === len - 1 && p === 1) p = r() < 0.5 ? 0 : 2;   // 区切りの終わりの区間は軒下に置かない
      const prev = PLAN.parts.slice(0, head).concat(out); if (prev.length >= 3 && prev.slice(-3).every((x) => x === p)) p = (p + 1 + (j === len - 1 && p === 0 ? 1 : 0)) % 3; out.push(p); }
    need.forEach((p, i) => { if (!out.includes(p)) { const at = p === 1 ? 1 + (i % 3) : len - 1 - i; out[Math.max(0, Math.min(len - 1, at))] = p; } });   // 型に結ぶ部品が無ければ差し込む（軒下は 2〜4 番目へ）
    for (let j = 0; j < len; j++) PLAN.parts[head + j] = out[j];
    return out; }
  function applySeg(k, sets) {   // 区切り k の組に、部品に応じた型を書く（sets＝def.sets か、FIGHTS の該当の組の入れ物）
    const ty = typesUpTo(k), cw = ty.filter((t) => t === 'wind').length, cb = ty.filter((t) => t === 'beat').length;
    for (let j = 0; j < PER; j++) { const si = PER * k + j, jt = R.endWorld && R.endWorld.jit ? R.endWorld.jit(si) : 0, part = PLAN.parts[Math.max(0, si + jt)], S = sets(si); if (!S) continue;   // jit：模擬で「組と区間は ±1 でずれる」（docs/160 §8.2）を入れる
      S.windDir(cw && part === 0 ? ((j + k) % 2 ? 1 : -1) * Math.min(1, 0.6 + 0.2 * cw) : 0);
      S.beat(cb && part === 1 ? beatFor : null); } }
  // 区間の数え方は「主人公の今いる区間」から（統括 2026-12-13 の 30 辻の走り：区間は組より速く進み、辻 24 で 5k＋2 区切りの先の並びを越えて、口の書かない区間（P4）に出た）。
  //   並びの終わり（PLAN の長さ）から、主人公の区間＋14 までを書く。見えている枠（主人公の区間＋3 まで）は書かない。書く数は 5 より多くも少なくもなる
  function worldHead(k) { const T = tsujiApi(), z = R.roll && typeof R.roll.z === 'number' ? R.roll.z : 0, cur = T && typeof T.partAtZ === 'function' ? Math.max(0, T.partAtZ(z).k) : PER * k;
    const head = Math.max(cur + 4, Math.min(PLAN.parts.length, cur + 10)), len = Math.max(PER, cur + 15 - head); return { head, len, rb: Math.max(0, cur - 1), cur }; }
  function callWorld(k, head, rb, len) { const T = tsujiApi(); if (!T) return false; T.manual = true; if (head == null) head = PER * k; if (!(len >= 1)) len = PER; try { T.plan(head, PLAN.parts.slice(head, head + len)); if (typeof T.rebuild === 'function') { const r0 = rb != null ? rb : Math.max(0, head - 1); T.rebuild(r0, Math.max(15, head + len - r0)); } } catch (e) { console.error('[tsuji] 世界の口', e); } (R.endWorld.calls = R.endWorld.calls || []).push({ k, head, len }); return true; }   // 札で止めている間だけ呼ぶ（走りの最中に作り直さない。統括 2026-12-13）
  // FIGHTS（combat）の組 si の入れ物：まだ始まっていない戦いの mod と windDir だけを書き換える
  const fightsSet = (si) => { const C = R.combat, F = C && C.FIGHTS; if (!F) return null; const L = F.filter((f) => f.set === si); if (!L.length) return null; const S0 = C.sim && C.sim(), cur = S0 ? S0.ei : -1;
    const live = L.filter((f) => F.indexOf(f) > cur); return { windDir: (v) => { for (const f of live) f.windDir = v; }, beat: (bf) => { for (const f of live) { if (f.boss) continue; const m = bf ? bf(f.id) : null; if (m && (!f.mod || f.endBeat)) { f.mod = m; f.endBeat = true; } else if (!m && f.endBeat) { f.mod = null; f.endBeat = false; } } } }; };
  const defSet = (si) => { const st = def && def.sets[si]; if (!st) return null; return { windDir: (v) => { def.windDir[si] = v; }, beat: (bf) => { for (const f of st.foes) { const m = bf ? bf(f.b) : null; if (m && (!f.mod || f.endBeat)) { f.mod = m; f.endBeat = true; } else if (!m && f.endBeat) { f.mod = null; f.endBeat = false; } } } }; };
  // 型の効きは「今いる区間の部品」で引く（統括 2026-12-13：組と区間は ±1 区間でしか結べない、docs/160 §8.2）。次の戦いが始まる前（前の戦いのとどめの時）に、
  //   主人公の 40m 先（相手の入りの間に進む分）の区間の部品を R.tsuji.partAtZ で引いて、その戦いの windDir と拍の型を書く。口が無い時（模擬）は組の割り当て（applySeg）のまま
  const WIND_K = (cw) => Math.min(1, 0.6 + 0.2 * cw);
  function applyFight(i) { const T = tsujiApi(), C = R.combat, F = C && C.FIGHTS, f = F && F[i]; if (!T || !f || f.boss || typeof T.partAtZ !== 'function') return null;
    const z = (R.roll && typeof R.roll.z === 'number' ? R.roll.z : 0) - 40, pz = T.partAtZ(z), part = PART[pz.part] != null ? PART[pz.part] : -1, k = Math.floor(f.set / PER), ty = typesUpTo(k), cw = ty.filter((t) => t === 'wind').length, cb = ty.filter((t) => t === 'beat').length;
    f.windDir = cw && part === 0 ? ((f.set + k) % 2 ? 1 : -1) * WIND_K(cw) : 0;
    const bm = cb && part === 1 ? beatFor(f.id) : null; if (bm && (!f.mod || f.endBeat)) { f.mod = bm; f.endBeat = true; } else if (f.endBeat) { f.mod = null; f.endBeat = false; }
    const r = { i, set: f.set, z: +z.toFixed(1), sec: pz.k, part: pz.part, wind: f.windDir, beat: !!(f.mod && f.mod.type === 'beat') }; (R.endWorld.log = R.endWorld.log || []).push(r); return r; }
  R.endWorld = { on: WORLD, PLAN, planSeg, applySeg, applyFight, fightsSet: (si) => fightsSet(si) };

  function buildDef() {
    const sets = [], q = [], windDir = [];
    for (let k = 0; k < TSUJI; k++) {   // 区切り k（辻 k から辻 k+1 まで。k＝0 は最初の辻の前）
      const r = rng(100 + k), used = [], ty = typesUpTo(k), cnt = (t) => ty.filter((x) => x === t).length;
      POOL.forEach((pool, j) => { let cand = pool.filter((i) => !used.includes(i) && i < src.sets.length); const bt = WORLD && cnt('beat'); if (bt) { const cb2 = cand.filter((i) => canBeat(src.sets[i])); if (cb2.length) cand = cb2; else cand = src.sets.map((_, i) => i).filter((i) => i > 0 && !used.includes(i) && canBeat(src.sets[i])); } const si = cand.length ? pick(r, cand) : pool[0]; used.push(si);   // 予備も拍を写せる組から
        const boss = j === PER - 1 && k % 5 === 4;   // 5 辻ごとの「関」＝番太（S1 の主）
        const st = boss ? { foes: [clone(src.boss)] } : Object.assign({}, src.sets[si], { foes: src.sets[si].foes.map(clone) });
        if (k === 0 && j === 0) st.foes.length = 1;
        let wd = src.windDir ? src.windDir[si] || 0 : 0;
        if (cnt('wind') && !WORLD) wd = ((j + k) % 2 ? 1 : -1) * Math.min(1, 0.6 + 0.2 * cnt('wind'));   // 風の帯：組ごとに追い風と向かい風
        if (cnt('beat') && beatOf && !WORLD && j > 0 && j <= cnt('beat') * 2) { const f = st.foes[0]; if (f.b === 'teiso' && !f.mod && !boss) f.mod = Object.assign({}, beatOf, { phase: undefined }); }
        if (cnt('dark') && j > 0 && (j % 2 === 1 || cnt('dark') > 1)) { const f = st.foes[0]; if (!f.mod && !boss) f.mod = { type: 'dark', lead: 0.62 }; }
        if (cnt('mob') && !boss) st.min = Math.min(3, 1 + cnt('mob'));
        for (const f of st.foes) { if (cnt('yomi')) { f.ov.read = Math.min(0.95, (f.ov.read || 0) + 0.35 * cnt('yomi')); f.ov.parry = Math.min(0.5, (f.ov.parry || 0.1) + 0.12 * cnt('yomi')); f.ov.counter = Math.min(0.7, (f.ov.counter || 0) + 0.2 * cnt('yomi')); }
          if (cnt('kamae')) f.ov.regen = (f.ov.regen || 1) * (1 + 0.35 * cnt('kamae'));   // 堅い構え：崩れ（En.B）の戻りが早い＝差の中で崩し切る問い（環の regen と同じ値の口）   // 読み返し：受けと読みと返し（docs/140 の値の範囲）
          if (cnt('okure')) f.ov.delay = Math.min(0.6, (f.ov.delay || 0.1) + 0.12 * cnt('okure')); }   // 遅らせ：溜めを見せてからずらす（delay は S2 の猫足と同じ仕組み。予兆の下限は変えない）
        sets.push(st); q.push(src.q && src.q[si] ? src.q[si].slice() : ['']); windDir.push(wd); });
    }
    const last = sets.pop(); q.pop(); windDir.pop();
    return { n: 1, id: 'tsuji', title: '飆', tsuji: true, end: true, wind: { start: 0.2, perSet: 0.006, boss: 1 }, windDir: windDir.concat([0]), q: q.concat([['']]), restart: [0], sets, boss: last.foes[0], bossRest: 4 };
  }
  let def = buildDef();
  if (WORLD) { PLAN.parts = []; planSeg(0); applySeg(0, defSet); }
  // composeSets（combat.js）は st.min を読む。待ち手の型の組は 2〜3 人になる（囲みの人数の決まりのまま）

  // ───────────────────────── 授けの効き（combat.js が読む） ─────────────────────────
  const swAb = () => { try { const m = R.swords && R.swords.mods && R.swords.mods(); return m && Q.get('sword') !== 'off' ? m.ab : ''; } catch (e) { return ''; } };
  let MODS = null;
  const remod = () => { const ab = swAb(); MODS = { chain: has('chain'), kaze: has('kaze'), mik: has('mik'), nidachi: has('nidachi'), tame: has('tame'), kazami: has('kazami'), ichi: has('ichi'), mugaeshi: has('mugaeshi'),
    hakuhyo: has('ichi') && ab === 'heal', notou: has('mugaeshi') && ab === 'ctr', oikaze: has('kaze') && ab === 'win',
    powCap: Q.get('endpow') === '0' ? 9 : 1.3, lv: run.lv }; };   // 刀の威力は辻風の中では ×1.3 で頭打ち（docs/150 §15）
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
    nidachi(g, t) { const u = t % 1.6; blade(g, 36, 50, -0.6 + (u < 0.35 ? 0.5 * ease(u / 0.35) : 0.5), 50, COL.white, 3); if (u > 0.3 && u < 0.8) spark(g, 46, 40, 12, COL.blue, 1 - ease((u - 0.45) / 0.35)); const k = ease((u - 0.7) / 0.35); if (u > 0.7) { blade(g, 84 - 26 * k, 30 + 14 * k, 2.3, 46, COL.coral, 3); } if (u > 1.05) { spark(g, 56, 44, 14, COL.white, 1 - ease((u - 1.1) / 0.45)); ring(g, 56, 44, 8 + 10 * ease((u - 1.05) / 0.4), COL.white, 1 - ease((u - 1.1) / 0.45), 2); } },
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
  const tick = (now) => { raf = 0; const t = now / 1000; for (const L of loops) { if (!L.c.isConnected) { loops.delete(L); continue; } const g = L.g; g.clearRect(0, 0, L.c.width, L.c.height); g.save(); g.scale(L.c.width / L.w, L.c.height / L.w); try { L.f(g, t + L.ph); } catch (e) { loops.delete(L); console.error('[end] 絵', e); } g.restore(); } if (loops.size) raf = requestAnimationFrame(tick); };
  const pict = (f, size, w, ph) => { const c = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1); c.width = c.height = Math.round(size * dpr); c.style.width = c.style.height = size + 'px'; const L = { c, g: c.getContext('2d'), f, w: w || 96, ph: ph || 0 }; loops.add(L); if (!raf) raf = requestAnimationFrame(tick); return c; };
  R.end.pict = (id, size) => pict(DRAW[id], size || 96);
  R.end.gpict = (id, size) => pict(GDRAW[id], size || 64, 64);

  // ───────────────────────── 画面の型 ─────────────────────────
  const MIN = "'Shippori Mincho','Hiragino Mincho ProN','Yu Mincho','YuMincho','Noto Serif JP',serif";
  const css = `
  .kz-end{position:fixed;inset:0;z-index:80;display:flex;flex-direction:column;align-items:stretch;justify-content:center;gap:12px;padding:calc(env(safe-area-inset-top) + 56px) 16px calc(env(safe-area-inset-bottom) + 28px);
    background:rgba(14,18,34,.82);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);font-family:${MIN};color:#fff;opacity:0;transition:opacity .45s}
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
  .kz-endhud{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 10px);z-index:30;display:flex;gap:4px;pointer-events:none;opacity:.85}
  .kz-endhud canvas{border-radius:6px;background:rgba(10,14,28,.45)}`;
  const style = () => { if (document.getElementById('kz-end-css')) return; const s = document.createElement('style'); s.id = 'kz-end-css'; s.textContent = css; document.head.appendChild(s); };
  const $ = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const tap = (el, f) => el.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); f(); });
  const sfx = (n) => { try { if (R.audio && R.audio.sfx) R.audio.sfx(n, {}); } catch (e) { /* 無音でも */ } };
  GDRAW.yomi = (g, t) => { const u = t % 1.4; blade(g, 22, 34, -0.5, 26, COL.white, 3); if (u > 0.25 && u < 0.7) spark(g, 30, 28, 9, COL.blue, 1 - ease((u - 0.4) / 0.3)); const k = ease((u - 0.55) / 0.3); if (u > 0.55) blade(g, 52 - 14 * k, 18 + 10 * k, 2.4, 26, COL.coral, 3); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2; g.beginPath(); g.arc(46, 46, 6, 0, Math.PI * 2); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(46 + Math.sin(t * 3) * 2, 46, 2.4, 0, Math.PI * 2); g.fill(); };   // 読み返し：受け（青白）→ 返しの太刀（珊瑚）、癖を見る目
  GDRAW.okure = (g, t) => { const u = t % 1.6, k = ease(u / 0.9); arc(g, 32, 34, 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k, COL.gold, 3); if (u > 0.9 && u < 1.05) { g.fillStyle = 'rgba(255,211,106,.35)'; g.beginPath(); g.arc(32, 34, 18, 0, Math.PI * 2); g.fill(); } if (u > 1.05) blade(g, 32, 34, 0.7 - 1.4 * ease((u - 1.05) / 0.2), 34, COL.white, 3); };   // 遅らせ：溜めの光が満ちてから打つ
  GDRAW.kamae = (g, t) => { const u = t % 1.6, b = u < 0.6 ? u / 0.6 : Math.max(0, 1 - (u - 0.6) / 0.4); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(10, 26, 44, 10); g.fillStyle = COL.gold; g.fillRect(10, 26, 44 * b, 10); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(10, 26, 44, 10); if (u > 0.6 && u < 1.0) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(54, 31); g.lineTo(62, 26); g.lineTo(62, 36); g.fill(); } };   // 堅い構え：崩れの棒が満ちても早く戻る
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
  // やり直し：毎回新しい seed（同じ道の覚えにしない。統括 2026-12-13）。同じページで型の引きと組を作り直し、combat の戦いの表（FIGHTS）を中身ごと差し替えてから、ふつうのやり直しへ
  SG.endRetry = () => { const C = R.combat; if (!C || !C.FIGHTS || !C.stageFights) return C && C.retry && C.retry();
    if (!Q.has('es')) { run.seed = ((run.seed * 48271 + 11) % 2147483647) >>> 0 || 1; TYPE_AT = drawTypes(); def = buildDef(); if (WORLD) { PLAN.parts = []; planSeg(0); applySeg(0, defSet); } SG.current = def; R.end.def = def; R.end.TYPE_AT = TYPE_AT;
      const nf = C.stageFights(def, { seed: C.mobSeed }); C.FIGHTS.splice(0, C.FIGHTS.length, ...nf); C.FIGHTS.checkpoints = nf.checkpoints; }
    if (WORLD && tsujiApi()) { const T = tsujiApi(); PLAN.parts = []; for (let k = 0; k < 3; k++) planSeg(k); try { T.plan(0, PLAN.parts.slice(0, PER * 3)); } catch (e) { /* */ } }   // やり直し：並びを決め直す（地形は AR6 の base の結び直しが作り直す）
    return C.retry(); };

  // ───────────────────────── 画面の部品 ─────────────────────────
  const css2 = `
  .kz-end .row3{display:flex;gap:8px;justify-content:center}
  .kz-end .bc,.kz-end .sl{position:relative}.kz-end .lvb{position:absolute;left:6px;top:6px;min-width:22px;height:22px;padding:0 4px;border-radius:11px;background:rgba(255,211,106,.92);color:#1a1408;font:600 14px/22px ${MIN};font-style:normal;text-align:center}
  .kz-end .slots .lvb{left:auto;right:-6px;top:-6px;min-width:16px;height:16px;font-size:11px;line-height:16px;border-radius:8px}.kz-end .bc.deep{border-color:rgba(255,211,106,.6)}.kz-end .bc.deep b{font-size:14px;white-space:nowrap;letter-spacing:0}
  .kz-end .slots{display:flex;gap:6px;justify-content:center;margin-top:2px}.kz-end .slots .sl{width:40px;height:40px;border-radius:9px;border:1px solid rgba(255,255,255,.35);display:flex;align-items:center;justify-content:center;background:rgba(10,14,28,.45)}.kz-end .slots .sl.em{border-style:dashed;opacity:.5}.kz-end .slots canvas{border-radius:7px}
  .kz-drop .nw{display:flex;justify-content:center}.kz-drop .bc.new{max-width:132px;border-color:rgba(255,211,106,.9);box-shadow:0 0 18px rgba(255,211,106,.35);transition:transform .5s cubic-bezier(.4,0,.2,1),opacity .5s}
  .kz-drop .bc.new.down{transform:translateY(150px) scale(.8)!important;opacity:.2}
  .kz-drop .ar{display:flex;justify-content:center;opacity:.8}
  .kz-drop .row4{display:flex;gap:6px;justify-content:center}.kz-drop .row4 .bc{max-width:86px;padding:6px 3px 8px}.kz-drop .row4 .bc b{font-size:13px;white-space:nowrap;letter-spacing:.02em}
  .kz-drop .row4 .bc.out{transform:translateY(80px)!important;opacity:0!important;transition:transform .45s ease-in,opacity .45s}
  .kz-end .bc{flex:1;max-width:118px;display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px 4px 10px;border-radius:14px;background:rgba(250,246,238,.08);border:1px solid rgba(255,255,255,.22);transform:translateY(14px);opacity:0;transition:transform .5s cubic-bezier(.2,.8,.2,1),opacity .5s,background .25s,border-color .25s;position:relative}
  .kz-end.in .bc{transform:none;opacity:1}.kz-end .bc.vow{border-color:rgba(255,138,112,.75)}.kz-end .bc.sel{background:rgba(255,255,255,.2);border-color:#fff}
  .kz-end .bc canvas{border-radius:10px;background:rgba(10,14,28,.55)}.kz-end .bc b{font-size:17px;font-weight:600;letter-spacing:.08em}
  .kz-end .bc .vw{position:absolute;top:6px;right:6px;width:9px;height:9px;transform:rotate(45deg);background:#ff8a70}
  .kz-end .tip{position:fixed;left:16px;right:16px;bottom:calc(env(safe-area-inset-bottom) + 96px);padding:10px 14px;border-radius:12px;background:rgba(10,12,24,.9);font-size:13px;line-height:1.5;font-family:'Zen Kaku Gothic New','Hiragino Sans',sans-serif;opacity:0;transition:opacity .2s;pointer-events:none}
  .kz-end .tip.on{opacity:1}
  .kz-end .tj{display:flex;flex-direction:column;align-items:center;gap:6px;margin-bottom:6px}
  .kz-end .tj .md{font-size:36px;line-height:1.1;letter-spacing:.1em;opacity:.9}.kz-end .tj .md rt{font-size:12px;letter-spacing:.3em;opacity:.8}
  .kz-tsuji-name{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:${MIN};color:#fff;pointer-events:none;opacity:0;transition:opacity .6s;background:rgba(14,18,34,.35)}
  .kz-tsuji-name.in{opacity:1}.kz-tsuji-name b{font-size:56px;font-weight:600;line-height:1.1;letter-spacing:.1em}.kz-tsuji-name rt{font-size:15px;letter-spacing:.35em;opacity:.85}
  .kz-tsuji-lose .nm{font-size:56px;font-weight:600;line-height:1.1;letter-spacing:.1em}
  .kz-end .tj .no{font-size:15px;letter-spacing:.3em;opacity:.85}.kz-end .tj .no b{font-size:56px;font-weight:600;letter-spacing:.05em;margin:0 6px}
  .kz-end .tj .ty{display:flex;align-items:center;gap:10px}.kz-end .tj .ty .nm{font-size:18px}.kz-end .tj .ty .ln{font-size:12px;opacity:.8;font-family:'Zen Kaku Gothic New','Hiragino Sans',sans-serif}
  .kz-end .tj .best{font-size:12px;opacity:.75;font-family:'Zen Kaku Gothic New','Hiragino Sans',sans-serif}
  .kz-toast{position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 92px);transform:translateX(-50%);z-index:70;display:flex;align-items:center;gap:10px;padding:8px 14px 8px 8px;border-radius:14px;background:rgba(14,18,34,.72);border:1px solid rgba(255,211,106,.8);color:#fff;font-family:${MIN};opacity:0;transition:opacity .3s;pointer-events:none}
  .kz-toast.in{opacity:1}.kz-toast b{font-size:18px;font-weight:600}.kz-toast small{display:block;font-size:11px;opacity:.85;font-family:'Zen Kaku Gothic New','Hiragino Sans',sans-serif}
  .kz-tsuji-lose{position:fixed;left:16px;right:16px;top:calc(env(safe-area-inset-top) + 56px);z-index:120;display:flex;flex-direction:column;align-items:center;gap:8px;color:#fff;font-family:${MIN};pointer-events:none;opacity:0;transition:opacity .5s}
  body.kz-tsuji .kz-lose .rec .where,body.kz-tsuji .kz-lose .rec .hero,body.kz-tsuji .kz-lose .rec .prog,body.kz-tsuji .kz-lose .chi{display:none}
  .kz-tsuji-lose.in{opacity:1}.kz-tsuji-lose canvas{border-radius:12px;box-shadow:0 6px 30px rgba(0,0,0,.5)}
  .kz-tsuji-lose .a{font-size:15px;opacity:.9;letter-spacing:.1em}.kz-tsuji-lose .a b{font-size:34px;font-weight:600;margin:0 6px}`;
  const style2 = () => { style(); if (document.getElementById('kz-end-css2')) return; const s = document.createElement('style'); s.id = 'kz-end-css2'; s.textContent = css2; document.head.appendChild(s); };

  // 授けの 3 枚：1 枚は必ず誓い。持っている札は出さない。まだ出していない合わせ技に掛かる札は縁を光らせる（発見の引き）
  function offer(k) { const r = rng(21 + k), pool = BOONS.filter((b) => !has(b.id) && !run.gone.includes(b.id)), vows = pool.filter((b) => b.vow), rest = pool.filter((b) => !b.vow), out = [];
    if (vows.length) out.push(pick(r, vows)); while (out.length < 3 && rest.length) { const b = pick(r, rest); rest.splice(rest.indexOf(b), 1); out.push(b); }
    const deep = run.boons.filter((id) => !(DEEP_MAX[id] && lvOf(id) >= DEEP_MAX[id]));   // 3 枚に満たない時は、持っている授けを深める札で埋める（統括 2026-12-13、docs/150 §18.12）
    while (out.length < 3 && deep.length) { const id = pick(r, deep); deep.splice(deep.indexOf(id), 1); const B = BY[id], l = lvOf(id) + 1; out.push({ id, deep: l, vow: B.vow, name: B.name + '・' + KNUM[l], line: '段' + KNUM[l] + '：' + DEEP_LINE[id] }); }
    return out.sort(() => r() - 0.5); }
  // 深める札（段）：段 2 で効きが少し伸び、段が上がるほど伸びは小さくなる（combat.js の ELv：段 2 で +B、以後 0.6 倍ずつ、上限 +2.5B）。風見・二の太刀は段 3 まで（それより先は効きが無い）。
  //   誓いも深められる：縛りはそのまま、見返りだけが伸びる（一太刀は崩しの倍、無返しは差の倍）。誓いを飲み続けた人の「研ぎ澄ます」先
  const KNUM = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十'];
  const lvOf = (id) => run.lv[id] || 1, DEEP_MAX = { kazami: 3, nidachi: 3 };
  const DEEP_LINE = { chain: '一拍が続く時の崩しが、さらに深い', kaze: '速い時の差が、さらに長い', mik: '見切り返しの一太刀が、さらに深い', nidachi: '受け止めが 1 戦にもう 1 度', tame: '溜めた崩し斬りが、さらに深い',
    kazami: '型がもう 1 つ先の辻まで見える', ichi: '弾きの崩しが、さらに深い（縛りは同じ）', mugaeshi: '弾いた後の差が、さらに長い（縛りは同じ）' };
  const comboFor = (id) => { const ab = swAb(); return Object.keys(COMBOS).find((c) => COMBOS[c].boon === id && COMBOS[c].ab === ab) || null; };

  // 辻の札：辻の数（最深との比べ）・足された嵐の型（初めての型だけ名前と 1 行）・授けの 3 枚
  // 押し方：触れて離す（0.45 秒未満）＝選ぶ。長押し＝説明の 1 行を出す（離しても選ばない）
  const press = (el, onTap, onHold, tip) => { let tm = 0, held = false;
    el.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); held = false; clearTimeout(tm); tm = setTimeout(() => { held = true; if (tip) { tip.textContent = onHold(); tip.classList.add('on'); } }, 450); });
    const up = (e) => { e.stopPropagation(); clearTimeout(tm); if (tip) tip.classList.remove('on'); if (!held && e.type === 'pointerup') onTap(); held = false; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', (e) => { clearTimeout(tm); if (tip) tip.classList.remove('on'); }); };
  const nameHtml = () => { const h = rec.nameShown ? '飆' : '<ruby>飆<rt>つむじ</rt></ruby>'; if (!rec.nameShown) { rec.nameShown = 1; save(); } return h; };
  // 入る時の一枚：名を主に 56px（統括 2026-12-13）。頁に入った最初の戦いの前に 1.8 秒だけ。字は明朝、縁取りも光も足さない
  function showName() { style2(); const L = $('div', 'kz-tsuji-name', `<b>${nameHtml()}</b>`); document.body.appendChild(L); requestAnimationFrame(() => requestAnimationFrame(() => L.classList.add('in'))); setTimeout(() => { L.classList.remove('in'); setTimeout(() => L.remove(), 700); }, 1800); return L; }
  R.end.showName = showName;
  // 辻の札：辻の数・足された嵐の型（幟と鈴と、型の見本の動き。初めての型だけ名前 1 語）・授けの 3 枚（大きな絵と名前 1 語。説明は長押し）
  // 手放す画（統括 2026-12-13 の条件：文字だけの画面にしない。持っている 4 つの絵と新しい 1 つの絵を並べ、触れて入れ替える）
  //   上に新しい 1 つ（金の縁）、下に持っている 4 つ。下の 1 つに触れると、それが下へ落ちて消え、新しい 1 つがその枠へ降りる。「やめる」＝新しいのを取らない
  function showDrop(k, nb, done) {
    style2(); const L = $('div', 'kz-end kz-drop'), tip = $('div', 'tip'); let fin = false;
    const top = $('div', 'nw'); const nc = $('div', 'bc new'); nc.appendChild(pict(DRAW[nb.id], 96, 96)); nc.appendChild($('b', '', nb.name)); if (nb.vow) { nc.classList.add('vow'); nc.appendChild($('i', 'vw')); }
    press(nc, () => {}, () => nb.line, tip); top.appendChild(nc); L.appendChild(top);
    L.appendChild($('div', 'ar', '<svg viewBox="0 0 40 28" width="40" height="28"><path d="M20 26 L4 6 M20 26 L36 6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></svg>'));   // 新しいのが下の枠へ入る向き
    const row = $('div', 'row4');
    run.boons.forEach((id, i) => { const B = BY[id], c = $('div', 'bc' + (B.vow ? ' vow' : '')); c.appendChild(pict(DRAW[id], 72, 96, i * 0.4)); c.appendChild($('b', '', B.name)); if (lvOf(id) > 1) c.appendChild($('i', 'lvb', KNUM[lvOf(id)])); if (B.vow) c.appendChild($('i', 'vw')); c.style.transitionDelay = (0.06 * i) + 's';
      press(c, () => { if (fin) return; fin = true; sfx('ui_ok'); c.classList.add('out'); nc.classList.add('down'); setTimeout(() => { L.remove(); R.end.ui = null; done(nb.id, id); }, 520); }, () => B.line, tip); row.appendChild(c); });
    L.appendChild(row);
    const sk = $('button', 'skip', 'やめる'); tap(sk, () => { if (fin) return; fin = true; sfx('ui_back'); L.remove(); R.end.ui = null; done(null); }); L.appendChild(sk); L.appendChild(tip);
    document.body.appendChild(L); requestAnimationFrame(() => requestAnimationFrame(() => L.classList.add('in')));
    R.end.ui = { kind: 'drop', k, held: run.boons.slice(), add: nb.id, pick: (i) => { const c = row.querySelectorAll('.bc')[i]; if (c) { c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); c.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); } else sk.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); } };
    const ad = Q.get('enddrop'); if (ad != null) setTimeout(() => R.end.ui && R.end.ui.kind === 'drop' && R.end.ui.pick(+ad | 0), +(Q.get('endpickms') || 1400));   // 確かめ用：手放す枠を自動で（0＝一番古い）
  }
  function showTsuji(k, done) {
    style2(); const L = $('div', 'kz-end'); const ty = TYPE_AT[k], first = ty && !rec.seen[ty], tip = $('div', 'tip');
    const nm = nameHtml();   // エンドの名（オーナー 2026-12-13）。初めて出る時だけ「つむじ」のふりがな
    const top = $('div', 'tj', `<div class="md">${nm}</div><div class="no">辻<b class="num">${k}</b></div>`);
    if (ty) { const row = $('div', 'ty'); row.appendChild(flagPict(ty, 72)); const demo = pict(GDRAW[ty], 72, 64); demo.style.borderRadius = '10px'; demo.style.background = 'rgba(10,14,28,.55)'; row.appendChild(demo); row.appendChild($('div', 'nm', TYPES[ty].name)); top.appendChild(row); }
    else { const row = $('div', 'ty'); row.style.opacity = '.75'; row.appendChild(pict((g, t) => { for (let i = 0; i < 3; i++) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(12, 30 + i * 14); g.lineTo(84, 30 + i * 14 + Math.sin(t * 0.8 + i) * 1.5); g.stroke(); } }, 56, 96)); row.appendChild($('div', 'nm', '凪')); top.appendChild(row); }   // 谷：型が増えない（風が凪ぐ）
    for (let j = 1; j <= Math.min(3, lvOf('kazami')); j++) if (has('kazami') && TYPE_AT[k + j]) { const row = $('div', 'ty'); row.style.opacity = String(0.75 - 0.12 * j); row.appendChild(pict((g) => { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(10, 48); g.lineTo(60, 48); g.lineTo(48, 36); g.moveTo(60, 48); g.lineTo(48, 60); g.stroke(); }, 28, 72)); row.appendChild(flagPict(TYPE_AT[k + j], 44)); top.appendChild(row); }   // 風見：次の辻の型
    L.appendChild(top);
    const cards = offer(k), row3 = $('div', 'row3'); let chosen = false;
    cards.forEach((b, i) => { const cb = b.deep ? null : comboFor(b.id), c = $('div', 'bc' + (b.vow ? ' vow' : '') + (b.deep ? ' deep' : '')); if (cb && !rec.combos[cb]) c.style.boxShadow = '0 0 0 2px rgba(255,211,106,.85), 0 0 18px rgba(255,211,106,.45)';
      c.appendChild(pict(DRAW[b.id], 96, 96, i * 0.4)); c.appendChild($('b', '', b.name)); if (b.vow) c.appendChild($('i', 'vw')); if (b.deep) c.appendChild($('i', 'lvb', KNUM[b.deep])); c.style.transitionDelay = (0.08 * i) + 's';
      press(c, () => { if (chosen) return; chosen = true; c.classList.add('sel'); sfx('ui_ok'); setTimeout(() => { L.remove(); R.end.ui = null; if (b.deep) done('+' + b.id); else if (run.boons.length >= MAXB) showDrop(k, b, done); else done(b.id); }, 380); }, () => b.line + (cb ? `　（${COMBOS[cb].name}）` : ''), tip); row3.appendChild(c); });
    L.appendChild(row3);
    { const sl = $('div', 'slots'); for (let i = 0; i < MAXB; i++) { const id = run.boons[i], d = $('div', 'sl' + (id ? '' : ' em')); if (id) { d.appendChild(pict(DRAW[id], 34, 96, i * 0.3)); if (lvOf(id) > 1) d.appendChild($('i', 'lvb', KNUM[lvOf(id)])); } sl.appendChild(d); } L.appendChild(sl); }   // 持てる 4 つの枠（埋まっていれば、取ると 1 つ手放す）
    const sk = $('button', 'skip', '取らない'); tap(sk, () => { if (chosen) return; chosen = true; sfx('ui_back'); L.remove(); R.end.ui = null; done(null); }); L.appendChild(sk); L.appendChild(tip);
    document.body.appendChild(L); requestAnimationFrame(() => requestAnimationFrame(() => L.classList.add('in')));
    R.end.ui = { kind: 'tsuji', k, cards: cards.map((b) => b.id), pick: (i) => { const c = L.querySelectorAll('.bc')[i]; if (c) { c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); c.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); } else sk.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); },
      hold: (i) => { const c = L.querySelectorAll('.bc')[i]; if (c) c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); } };
    if (!rec.holdHint) { const c0 = row3.querySelector('.bc'); if (c0) { const f = pict((g, t) => { const u = t % 1.8, k = u < 0.35 ? ease(u / 0.35) : 1, fill = u < 0.4 ? 0 : Math.min(1, (u - 0.4) / 0.9);
          g.save(); g.translate(48, 40 + 14 * (1 - k)); g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.ellipse(0, 0, 9, 12, 0, 0, Math.PI * 2); g.fill(); g.fillRect(-9, 0, 18, 30); g.restore();   // 指先
          if (u >= 0.4) { arc(g, 48, 40, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fill, COL.gold, 4); }   // 置いたまま満ちる輪＝長押し
        }, 64, 96); f.style.position = 'absolute'; f.style.left = '50%'; f.style.top = '30%'; f.style.transform = 'translate(-50%,-50%)'; f.style.pointerEvents = 'none'; f.style.background = 'transparent'; f.className = 'hint'; c0.appendChild(f);
        c0.addEventListener('pointerdown', () => { rec.holdHint = 1; save(); f.remove(); }, { once: true }); } }   // 長押しで説明が出ることを、最初の 1 回だけ指の印で（QA 17 巡）
    if (ty && first) { rec.seen[ty] = k; save(); }
    const ap = Q.get('endpick'); if (ap != null) setTimeout(() => R.end.ui && R.end.ui.k === k && R.end.ui.pick(ap === 'nv' ? (((i) => (i < 0 ? 99 : i))(cards.findIndex((b) => !b.vow))) : +ap | 0), +(Q.get('endpickms') || 1400));
  }
  // 遊びの中：左上に、乗っている嵐の型の幟（小）と持っている授けの印。HUD の決まり（docs/01 2026-12-08）
  let HUD = null;
  function hud() { if (HUD) HUD.remove(); HUD = null; style2(); HUD = $('div', 'kz-endhud'); run.types.forEach((t, i) => HUD.appendChild(flagPict(t, 30))); if (run.types.length && run.boons.length) HUD.appendChild($('span', '', '')).style.width = '6px';
    run.boons.forEach((id, i) => HUD.appendChild(pict(DRAW[id], 30, 96, i * 0.3))); document.body.appendChild(HUD); }
  // 合わせ技の知らせ（初めての時は図鑑に残す）
  const shown = {};
  R.end.combo = (id) => { if (shown[id] || !COMBOS[id]) return; shown[id] = true; const fresh = !rec.combos[id]; rec.combos[id] = rec.combos[id] || run.tsuji || 1; save(); style2();
    const T = $('div', 'kz-toast'); T.appendChild(pict(DRAW[COMBOS[id].boon], 40, 96)); T.appendChild($('div', '', `<b>${fresh ? '合わせ技　' : ''}${COMBOS[id].name}</b><small>${COMBOS[id].line}</small>`)); document.body.appendChild(T);
    requestAnimationFrame(() => T.classList.add('in')); setTimeout(() => { T.classList.remove('in'); setTimeout(() => T.remove(), 400); }, 2600); sfx('ui_ok'); };

  // ───────────────────────── 負ける前の 2 秒（巻き戻しの絵） ─────────────────────────
  //   描いた直後（main.js の R.afterDraw）に、遊びの 0.1 秒ごと（倒れうる時。他は 0.5 秒）に小さな絵（300×325）を写して 25 枚を回して持つ（約 9.8MB）。倒れた所で止め、倒れる直前の 2.5 秒を繰り返す。予兆の始まりと斬られた時刻も持つ
  const REW = { n: 25, w: 300, h: 325, buf: [], last: -9, lastOld: -9, marks: [], maxHit: 0, lastP: 0 };
  // 軽くする（統括 2026-12-13、PF の測り docs/127 §8.21：WebGL の画からの drawImage は 1 回ごとに画を読み戻すので、0.1 秒ごとでは 100ms 超のコマが出た）。
  //   要る時だけ 0.1 秒ごとに写す：次の 1 太刀で倒れうる時（受けた量＋この走りで見た一番重い 1 太刀の 1.3 倍が 100 に届く時・一太刀の誓い）。それ以外は 0.5 秒ごと。
  //   倒れる 2 秒前からは、ほぼいつも 0.1 秒ごとになる（巻き戻しの画は同じ）。一番重い 1 太刀をまだ見ていない間は 45 と見る
  const danger = () => { const S = R.combat && R.combat.sim && R.combat.sim(), P = S && S.p; if (!P) return true; const d = P.P - REW.lastP; if (d > REW.maxHit && d < 100) REW.maxHit = d; REW.lastP = P.P;
    return !!(MODS && MODS.ichi) || P.P + 1.3 * Math.max(45, REW.maxHit) >= 100; };
  const simT = () => { const S = R.combat && R.combat.sim && R.combat.sim(); return S ? S.rt : 0; };
  const scr = (o) => { const L = window.__slice; if (!o || !o.chest || !L || !L.camera) return null; const v = new L.camera.position.constructor(); o.chest(v); v.project(L.camera); return [(v.x + 1) / 2, (1 - v.y) / 2]; };   // 画面の 0〜1
  R.afterDraw = (cv) => { if (R.state && R.state.phase !== 'duel' && R.state.phase !== 'intro') return; const t = simT(); if (REW.fallT != null) return; { const S0 = R.combat && R.combat.sim && R.combat.sim(); if (S0 && (S0.mode === 'defeat' || S0.mode === 'over' || (S0.p && S0.p.P >= 100))) { REW.fallT = t; return; } }   /* 倒れた所で写しを止める（統括 2026-12-13：繰り返しの半分が地に伏せた画だった） */ if (t - REW.lastOld >= 0.1) { REW.lastOld = t; REW.old = (REW.old || 0) + 1; }   /* 確かめ用：前の形（0.1 秒ごと）なら写した回数 */ if (t - REW.last < (RGPU.on() || danger() ? 0.1 : 0.5)) return; REW.last = t;   /* GPU の中で写せる時はいつも 0.1 秒（読み戻しが無いので間引かない） */
    const old = REW.buf.length >= REW.n ? REW.buf.shift() : null, L = window.__slice, f = { t, e: scr(L && L.enemy), h: scr(L && L.hero) };
    if (RGPU.on()) { f.slot = old && old.slot != null ? old.slot : REW.buf.length; if (!RGPU.copy(f.slot)) return; }   // GPU の中で写す（読み戻しなし）。読むのは負けの画を出す時だけ
    else { let c = old && old.c; if (!c) { c = document.createElement('canvas'); c.width = REW.w; c.height = REW.h; } try { c.getContext('2d').drawImage(cv, 0, cv.height * 0.25, cv.width, cv.height * 0.5, 0, 0, REW.w, REW.h); } catch (e) { return; } f.c = c; }   // 画の真ん中の半分（二人がいる帯）
    REW.buf.push(f); REW.shots = (REW.shots || 0) + 1; };
  // 巻き戻しの写しを GPU の中に持つ（統括・PF 2026-12-13、docs/127 §8.27：drawImage は 1 回ごとに画を読み戻すので、写しのコマが 100ms を越えていた）。
  //   描いた直後の画（既定の描き先）から真ん中の半分を、小さな描き先（300×325 の renderbuffer、25 枚）へ blitFramebuffer で縮めて写す＝読み戻しなし。
  //   負けの画を出す時に、25 枚を 1 回ずつ readPixels で読んで 2D の絵にする（1 度だけ）。WebGL2 が無い・?rewgpu=0 の時は前の drawImage のまま
  const RGPU = (() => { let gl = null, ok = null; const slots = [];
    const on = () => { if (ok !== null) return ok; ok = false; try { const L = window.__slice, r = L && L.renderer; gl = r && r.getContext && r.getContext(); if (!gl || typeof gl.blitFramebuffer !== 'function' || Q.get('rewgpu') === '0') return ok;
        const prb = gl.getParameter(gl.RENDERBUFFER_BINDING), pdf = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING);
        for (let i = 0; i < REW.n; i++) { const rb = gl.createRenderbuffer(), fb = gl.createFramebuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, REW.w, REW.h); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb); gl.framebufferRenderbuffer(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb); slots.push({ rb, fb }); }
        const st = gl.checkFramebufferStatus(gl.DRAW_FRAMEBUFFER); gl.bindRenderbuffer(gl.RENDERBUFFER, prb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, pdf); ok = st === gl.FRAMEBUFFER_COMPLETE; } catch (e) { ok = false; } return ok; };
    const copy = (i) => { const S = slots[i]; if (!S) return false; try { const pr = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), pd = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING), sc = gl.isEnabled(gl.SCISSOR_TEST), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
        if (sc) gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, S.fb);
        gl.blitFramebuffer(0, Math.round(H * 0.25), W, Math.round(H * 0.75), 0, 0, REW.w, REW.h, gl.COLOR_BUFFER_BIT, gl.LINEAR);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, pr); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, pd); if (sc) gl.enable(gl.SCISSOR_TEST); return true; } catch (e) { return false; } };
    const read = (i) => { const S = slots[i]; if (!S) return null; const c = document.createElement('canvas'); c.width = REW.w; c.height = REW.h; try { const pr = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), px = new Uint8Array(REW.w * REW.h * 4);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, S.fb); gl.readPixels(0, 0, REW.w, REW.h, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, pr);
        const im = new ImageData(REW.w, REW.h), row = REW.w * 4; for (let y = 0; y < REW.h; y++) im.data.set(px.subarray((REW.h - 1 - y) * row, (REW.h - y) * row), y * row);   // GL は下から上：上下を返す
        for (let k = 3; k < im.data.length; k += 4) im.data[k] = 255; c.getContext('2d').putImageData(im, 0, 0); } catch (e) { /* 読めなければ黒い絵 */ } return c; };
    return { on, copy, read }; })();
  const realize = (f) => { if (!f.c && f.slot != null) f.c = RGPU.read(f.slot); return f; };   // 負けの画・確かめ用：GPU の写しを 2D の絵にする（1 枚 1 度）
  R.end.rewImg = () => REW.buf.filter((f) => REW.fallT == null || f.t >= REW.fallT - 2.5).map(realize).map((f) => ({ t: +f.t.toFixed(2), url: f.c.toDataURL('image/jpeg', 0.8) }));   // 確かめ用：巻き戻しに使う絵
  R.end.rew = () => ({ gpu: RGPU.on(), shots: REW.shots || 0, old: REW.old || 0, fallT: REW.fallT, t: REW.buf.map((f) => +f.t.toFixed(2)), maxHit: +REW.maxHit.toFixed(1) });   // 確かめ用：写した回数と、持っている絵の時刻
  if (R.bus) { R.bus.on('enemy:tell', (d) => { REW.marks.push({ t: simT(), k: 'tell' }); if (REW.marks.length > 40) REW.marks.shift(); });
    R.bus.on('playerHit', () => { REW.marks.push({ t: simT(), k: 'hit' }); }); }
  // 負けの札：画面の主役は巻き戻し（負ける前の 2 秒を半分の速さで繰り返す）。予兆の始まりは相手に黄の輪が広がり、斬られた所は主人公に赤の輪。数は「最深まで あと N 辻」だけ
  function showLose() {
    style2(); const reached = run.tsuji, best = Math.max(rec.best, reached), L = $('div', 'kz-tsuji-lose'), left = rec.best > reached ? rec.best - reached : 0;
    L.appendChild($('div', 'nm', '飆')); L.appendChild($('div', 'a', left ? `最深まで あと<b class="num">${left}</b>辻` : `最深<b class="num">${best}</b>辻`));
    const cv = document.createElement('canvas'); cv.width = REW.w; cv.height = REW.h; cv.style.width = 'min(100%, 340px)'; L.appendChild(cv);
    document.body.appendChild(L); requestAnimationFrame(() => L.classList.add('in'));
    const fr = REW.buf.filter((f) => REW.fallT == null || f.t >= REW.fallT - 2.5).map(realize), g = cv.getContext('2d'); let i = 0;   // 倒れる直前の 2.5 秒だけ
    const toC = (p) => (p ? [p[0] * REW.w, (p[1] - 0.25) / 0.5 * REW.h] : [REW.w / 2, REW.h / 2]);
    const step = () => { if (!L.isConnected || !fr.length) return; const f = fr[i % fr.length]; g.drawImage(f.c, 0, 0);
      for (const m of REW.marks) { const d = f.t - m.t; if (d < -0.02 || d > 0.6) continue; const a = 1 - d / 0.6, [x, y] = toC(m.k === 'hit' ? f.h : f.e);
        g.strokeStyle = m.k === 'hit' ? `rgba(255,80,70,${a})` : `rgba(255,211,106,${a})`; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 22 + d * 90, 0, Math.PI * 2); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, REW.h - 8, REW.w, 8); g.fillStyle = '#fff'; g.fillRect(0, REW.h - 8, REW.w * ((i % fr.length) + 1) / fr.length, 4);
      i++; setTimeout(step, (i % fr.length) === 0 ? 900 : 200); };
    step(); R.end.loseEl = L; return L; }

  // ───────────────────────── 流れ ─────────────────────────
  const setTsuji = (k) => { run.tsuji = k; run.types = typesUpTo(k); hud(); };
  if (R.bus) {
    const setOf = (n) => { const F = R.combat && R.combat.FIGHTS, f = F && F[n]; return f ? f.set : n; }, lastOf = (n) => { const F = R.combat && R.combat.FIGHTS, f = F && F[n]; return f ? f.lastOfSet : true; };
    R.bus.on('duel:start', (d) => { if (!d) return; { const k = Math.floor(setOf(d.n | 0) / PER); if (k !== run.tsuji) setTsuji(k); }   /* ?duel=N で途中から入った時も、その区切りの型を乗せて見せる */ if (d.restart || d.retry || d.n === 0) { if (d.n === 0 || d.restart) { run.boons = BOONS0.slice(); run.gone = []; run.lv = {}; remod(); setTsuji(Math.floor(setOf(d.n | 0) / PER)); } if (R.end.loseEl) { R.end.loseEl.remove(); R.end.loseEl = null; } REW.buf = []; REW.fallT = null; REW.marks = []; } });
    R.bus.on('duel:clear', (d) => { if (WORLD && d) applyFight((d.n | 0) + 1); });   // 部品の世界：次の戦いの型を、その時いる区間の部品で書く
    R.bus.on('duel:clear', (d) => { const n = d ? d.n | 0 : -1; if (n < 0 || !lastOf(n) || (setOf(n) + 1) % PER !== 0) return; const k = (setOf(n) + 1) / PER; { const nb = k > rec.best; if (nb) { rec.best = k; save(); } try { R.bus.emit('tsuji:pass', { k, best: nb }); } catch (e) { /* 報いの受け手（meta.js）の失敗で止めない */ } }
      const C = R.combat; if (C && C.setPaused) C.setPaused(true);   // 辻：風が止まる（遊びを止めて札を出す）
      if (WORLD) { if (tsujiApi()) { const W = worldHead(k); planSeg(k + 2, W.head, W.len); callWorld(k + 2, W.head, W.rb, W.len); applyFight(n + 1); } else { planSeg(k); applySeg(k, fightsSet); } }   // 世界：並びは 2 区切り先を書く（見えている枠の外。型は seed で前もって引いてあるので先の区切りの型も分かる）   // 並びを書いた後に、次の戦いの型を引き直す   // 部品の世界：次の区切りの並び・組の型・地形の表（止めている間だけ）
      setTimeout(() => showTsuji(k, (id, drop) => { if (drop) { run.boons = run.boons.filter((x) => x !== drop); run.gone.push(drop); delete run.lv[drop]; } if (id && id[0] === '+') run.lv[id.slice(1)] = lvOf(id.slice(1)) + 1; else if (id) run.boons.push(id); remod(); setTsuji(k); if (C && C.setPaused) C.setPaused(false); }), 1100); });
    R.bus.on('gameover', () => { if (R.end.ui) R.end.ui = null; if (HUD) HUD.style.display = 'none'; setTimeout(showLose, 900); });   // 負けの札の「最深 N 辻」と上の真ん中の印が重ならない（QA 17 巡）
  }
  const boot = () => { setTsuji(0); document.body.classList.add('kz-tsuji'); if (R.bus) { const once = (d) => { if (R.end.nameDone || Q.has('card') || !d || (d.n | 0) !== 0) return;   /* ホームから入った時は章の札が名を見せている */ R.end.nameDone = true; showName(); }; R.bus.on('duel:start', once); } if (WORLD) { let n = 0; const tryW = () => { const T = tsujiApi(); if (!T) { if (++n <= 40) setTimeout(tryW, 250); return; } PLAN.parts = []; for (let k = 0; k < 3; k++) planSeg(k); T.manual = true; try { T.plan(0, PLAN.parts.slice(0, PER * 3)); T.rebuild(0, 15); } catch (e) { console.error('[tsuji] 世界の口', e); } (R.endWorld.calls = R.endWorld.calls || []).push({ k: 0, head: 0, n: 15 }); }; /* 起動：区間 0〜14（3 区切り）を決める（区間 0・1 は口が書かない＝始まりの P1） */ tryW(); } };   // 世界の口は main.js の後に出来る（出来るまで 10 秒待つ）
  if (typeof document === 'undefined') { /* node の模擬（tools/tsuji_sim.js）：画面は作らない */ } else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  R.end.showAll = () => { style2(); const L = $('div', 'kz-end in'); L.style.gap = '8px'; L.style.justifyContent = 'flex-start'; L.appendChild($('div', 'hd', '<span>授け（縦切りの 8 枚）</span>'));
    const row = $('div', 'row3'); row.style.flexWrap = 'wrap'; BOONS.forEach((b) => { const c = $('div', 'bc' + (b.vow ? ' vow' : '')); c.style.flex = '0 0 30%'; c.appendChild(pict(DRAW[b.id], 96, 96, 0)); c.appendChild($('b', '', b.name)); if (b.vow) c.appendChild($('i', 'vw')); row.appendChild(c); }); L.appendChild(row);
    document.body.appendChild(L); return L; };
  R.end.showTypes = () => { style2(); const L = $('div', 'kz-end in'); L.style.justifyContent = 'flex-start'; L.appendChild($('div', 'hd', '<span>嵐の型（縦切りの 4 つ）</span>'));
    Object.keys(TYPES).forEach((id) => { const c = $('div', 'ty'); c.style.display = 'flex'; c.style.gap = '10px'; c.style.alignItems = 'center'; c.appendChild(flagPict(id, 72)); const d = pict(GDRAW[id], 72, 64); d.style.background = 'rgba(10,14,28,.55)'; d.style.borderRadius = '10px'; c.appendChild(d); c.appendChild($('b', '', TYPES[id].name)); L.appendChild(c); }); document.body.appendChild(L); return L; };
  R.end.showTsuji = showTsuji; R.end.showLose = showLose;
  console.info('[tsuji] seed', run.seed, '型の並び', TYPE_AT.slice(1, 13).map((t) => t || '谷').join(','), '授け', run.boons.join(',') || '無し', '最深', rec.best);
})();
