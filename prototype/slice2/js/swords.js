// swords.js（docs/119）：刀の表（35 振り）・持ち物と装備の保存・主人公と相手の刀の見た目・威力とアビリティ。クラシックのスクリプト（home.js の後、combat.js の前）。
//   口（docs/110 §7）：R.swords.owned() equipped() equip(id) forEnemy(stage, role[, set]) mods()。鍛冶（forge.js）が add(id) で刀を足す。
//   保存：localStorage 'kazekiri.swords.v1'（成長の担当の 'kazekiri.meta.v1' とは分けた。理由は docs/119 §3）。読めなくても動く（最初から「無銘」を持つ）。
//   見た目：3D の手の刀は、得物の形（native.js の gear、1 つの形・頂点の色）の頂点の色だけを塗り替える＝描画の回数も三角形も増えない。
//     刃の地鉄の色・鍔・柄巻・（大太刀の）鞘。宝刀より上は刃が淡く光り（色を 1 より上へ＝bloom が拾う）、fx の粒（既存の粒の池）が刃から昇る。
//     一覧・詳細・鍛冶の演出の刀は 2D の絵（drawSword）。刃文・鍔の透かし・柄巻の菱・鞘の漆をここで描く。
//   威力とアビリティ：combat.js は mods() を読むだけ（崩し量 pow・弾きの窓 win・弾きの崩し par・傷 dmg・太刀の種類ごとの崩し lab）。命の戻りと玉鋼はここで出来事（R.bus の 'k'）から。
(() => {
  'use strict';
  const R = window.RIDE = window.RIDE || {}, Q = R.query || new URLSearchParams(location.search);
  const KEY = 'kazekiri.swords.v1';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ───────────────────────── 段（docs/110 §2）。heat＝炉の中の鋼の色（温度が高いほど 暗い赤→橙→黄→白→青白）。鍛冶の予兆の火の粉の色もこれ ─────────────────────────
  const TIERS = [
    { id: 'samurai', name: '侍刀', yomi: 'さむらいがたな', heat: '#d2683e', ui: '#e9b49a', glow: 0, motes: 0 },
    { id: 'meito', name: '名刀', yomi: 'めいとう', heat: '#ff9a3c', ui: '#ffc58a', glow: 0.12, motes: 0 },
    { id: 'houtou', name: '宝刀', yomi: 'ほうとう', heat: '#ffd65a', ui: '#ffe08a', glow: 0.32, motes: 0.6 },
    { id: 'kokuhou', name: '国宝刀', yomi: 'こくほうとう', heat: '#fff3d2', ui: '#fff0c8', glow: 0.55, motes: 1.2 },
    { id: 'jingi', name: '神器刀', yomi: 'じんぎとう', heat: '#a9dcff', ui: '#c4e6ff', glow: 0.9, motes: 2.4 },
  ];
  // ───────────────────────── アビリティ（一つずつ。値は段で大きく）。text は画面の説明 ─────────────────────────
  const pc = (v) => Math.round(v * 100);
  const AB = {
    tama: { name: '玉鋼の取り分', text: (v) => `相手を倒すたびに、玉鋼が ${v} 多く入ります` },
    guard: { name: '傷が浅い', text: (v) => `斬られた時の傷が ${pc(v)}% 浅くなります` },
    win: { name: '弾きやすい', text: (v) => `弾きやすくなります（受け付ける時間 ＋${pc(v)}%。一拍の時間は変わりません）` },
    par: { name: '弾きの崩し', text: (v) => `弾いた時に、相手の構えを ${pc(v)}% 多く崩します` },
    cut: { name: '斬りの崩し', text: (v) => `ふつうの斬りで、相手の構えを ${pc(v)}% 多く崩します` },
    ctr: { name: '反撃の崩し', text: (v) => `弾いた後の反撃で、相手の構えを ${pc(v)}% 多く崩します` },
    waza: { name: '技の崩し', text: (v) => `技（回り斬り・風乗り）で、相手の構えを ${pc(v)}% 多く崩します` },
    heal: { name: '弾くと命が戻る', text: (v) => `弾くたびに命が ${v} 戻ります（一拍なら ${Math.round(v * 1.6)}）` },
  };
  // 上限（docs/110 §8 S-7）：弾きの窓 ＋15%、構え（崩しと傷）＋20%、威力 ×1.5。研ぎで伸びるのは威力だけ
  const CAP = { win: 0.15, pct: 0.20, pow: 1.5 };
  // 1 行の短い形（鍛冶の結果に大きく出す）
  const SHORT = { tama: (v) => `玉鋼の取り分 ＋${v}（倒すたび）`, guard: (v) => `傷が浅い −${pc(v)}%`, win: (v) => `弾きやすい（受け付ける時間 ＋${pc(v)}%）`, par: (v) => `弾きの崩し ＋${pc(v)}%`,
    cut: (v) => `斬りの崩し ＋${pc(v)}%`, ctr: (v) => `反撃の崩し ＋${pc(v)}%`, waza: (v) => `技の崩し ＋${pc(v)}%`, heal: (v) => `弾くと命が戻る ＋${v}` };
  // ───────────────────────── 刀の表（35 振り）。pow＝威力（崩し量への倍率＝とどめまでの速さ）。見た目：steel 地鉄、hamon 刃文、tsuba 鍔の色と形、saya 鞘、ito 柄巻 ─────────────────────────
  //   hamon：sugu 直刃／notare のたれ／gunome 互の目／choji 丁子／midare 乱れ／hitatsura 皆焼／fuji 富士見西行（山の形が並ぶ）
  //   tsubaS：maru 丸／mokko 木瓜／kaku 角／aoi 葵／kiku 菊。sukashi＝透かしの数
  const S = (id, tier, name, yomi, pow, ab, v, look, desc) => ({ id, tier, name, yomi, pow, ab, v, look, desc });
  const L = (steel, hamon, tsuba, tsubaS, saya, ito, extra) => Object.assign({ steel, hamon, tsuba, tsubaS, saya, ito, sukashi: 0 }, extra || {});
  const TABLE = [
    // 侍刀
    S('mumei', 0, '無銘', 'むめい', 1.00, 'tama', 1, L('#d9dee6', 'sugu', '#3a3a40', 'maru', '#26222c', '#2b2a36'), '銘が刻まれていない、数打ちの刀です。最初から腰に差しています。'),
    S('tetsugoshirae', 0, '鉄拵', 'てつごしらえ', 1.02, 'guard', 0.03, L('#cfd4dc', 'sugu', '#5a5d66', 'kaku', '#3b3d44', '#45474f'), '鍔も柄頭も鉄で拵えてあります。飾りは無く、そのぶん頑丈です。'),
    S('kurozaya', 0, '黒鞘', 'くろざや', 1.03, 'win', 0.04, L('#dfe3ea', 'notare', '#2e2a30', 'mokko', '#141218', '#1c1a24'), '黒漆を塗った鞘に納めた刀です。夜道で目立たないので、町の見回りが好んで差しました。'),
    S('shuzaya', 0, '朱鞘', 'しゅざや', 1.03, 'par', 0.05, L('#dde1e8', 'notare', '#6b4a2e', 'mokko', '#b8402e', '#2a1c1c'), '鞘を朱で塗った刀です。遠くからでも持ち主が分かります。'),
    S('suguha', 0, '直刃', 'すぐは', 1.05, 'cut', 0.05, L('#e2e6ed', 'sugu', '#4a4f5a', 'maru', '#2c3140', '#e8e2d2'), '刃文が切先までまっすぐ通っています。焼きにむらの無い、素直な出来です。'),
    S('midareba', 0, '乱刃', 'みだれば', 1.04, 'ctr', 0.06, L('#d6dbe4', 'midare', '#4e3e34', 'kaku', '#3a2a26', '#5a2a24'), '刃文が大きく波打っています。焼き入れの水が荒れた日に打たれました。'),
    S('kogarashi', 0, '木枯', 'こがらし', 1.05, 'waza', 0.06, L('#d3d9e2', 'gunome', '#5c5240', 'aoi', '#4a3e2a', '#6a5a3a'), '冬のはじめに木の葉を落とす北風から、銘を取りました。'),
    S('nowaki', 0, '野分', 'のわき', 1.06, 'heal', 2, L('#d8dde8', 'notare', '#3e4a44', 'mokko', '#2e3a34', '#3a5a4a'), '秋の大風が過ぎた翌朝に仕上がった刀です。柄巻は松葉の色です。'),
    // 名刀
    S('shigure', 1, '時雨', 'しぐれ', 1.09, 'heal', 3, L('#d4dce8', 'choji', '#3a4558', 'mokko', '#263248', '#4a6a8a', { sukashi: 2 }), '刃文のきわに細かい粒が散り、雨の跡のように見えます。'),
    S('kagerou', 1, '陽炎', 'かげろう', 1.10, 'win', 0.07, L('#e6e2da', 'notare', '#8a6a3a', 'maru', '#6a4a2a', '#c08a4a', { sukashi: 2 }), '地鉄にわずかに赤みがあり、光の下では揺らいで見えます。'),
    S('hayate', 1, '疾風', 'はやて', 1.11, 'waza', 0.10, L('#dde6ee', 'gunome', '#4a5a5e', 'aoi', '#2a3a40', '#7aa0a8', { sukashi: 3 }), '身幅を細く打った、軽い刀です。'),
    S('tsukikage', 1, '月影', 'つきかげ', 1.10, 'ctr', 0.10, L('#d8e0f0', 'sugu', '#5a5e72', 'maru', '#1e2238', '#c8cce0', { sukashi: 4 }), '地鉄が青白く、月明かりの下でよく光ります。'),
    S('yuudachi', 1, '夕立', 'ゆうだち', 1.12, 'par', 0.09, L('#dfe3ea', 'notare', '#4a5462', 'mokko', '#3a4656', '#8aa0b8', { sukashi: 2 }), '夏の夕方の通り雨から銘を取りました。鞘は雨に濡れた瓦の色です。'),
    S('yukiore', 1, '雪折', 'ゆきおれ', 1.13, 'cut', 0.09, L('#eef2f6', 'choji', '#c8ccd4', 'kiku', '#e6e8ee', '#8a96a8', { sukashi: 6 }), '重ねを厚く打った、重い刀です。受けても刃がこぼれにくい作りです。'),
    S('karasuba', 1, '鴉羽', 'からすば', 1.11, 'guard', 0.07, L('#b8bec8', 'midare', '#1e1c24', 'kaku', '#0e0c14', '#2a2838', { sukashi: 2 }), '地鉄が黒く、光を当てると鴉の羽のように青く返ります。'),
    S('momiji', 1, '紅葉', 'もみじ', 1.10, 'tama', 3, L('#e6dcd8', 'choji', '#a8442e', 'kiku', '#8e2a20', '#e07a3a', { sukashi: 5 }), '鍔に紅葉の葉の透かしを入れた、華やかな拵えです。'),
    // 宝刀
    S('nagi', 2, '凪', 'なぎ', 1.20, 'par', 0.14, L('#e8eef6', 'sugu', '#d9a520', 'maru', '#1e2a4a', '#2d2f56', { sukashi: 0, bright: 1 }), '主人公と同じ名の刀です。刃文がまっすぐ静かに通っています。'),
    S('satsu', 2, '颯', 'さつ', 1.18, 'waza', 0.14, L('#e2eef0', 'gunome', '#5ab0a8', 'aoi', '#164a4a', '#a8e0d8', { sukashi: 3 }), '柄巻を青磁の色で巻いています。抜くと、風を切る短い音がします。'),
    S('oboro', 2, '朧', 'おぼろ', 1.17, 'win', 0.10, L('#e0e2ee', 'notare', '#8a7ab0', 'mokko', '#3a305a', '#b8a8d8', { sukashi: 4 }), '刃文の境がぼやけていて、霞んだ月のように見えます。'),
    S('kagari', 2, '篝', 'かがり', 1.19, 'heal', 5, L('#f0e4d4', 'midare', '#c86a2a', 'kiku', '#5a2416', '#f0a050', { sukashi: 6 }), '地鉄に火の色が残っています。夜の篝火の前で打たれました。'),
    S('mio', 2, '澪', 'みお', 1.18, 'ctr', 0.14, L('#dceaf4', 'notare', '#3a7aa8', 'maru', '#123050', '#7ab8e0', { sukashi: 3 }), '刃文が水の流れのように長くうねっています。'),
    S('kasumi', 2, '霞', 'かすみ', 1.16, 'guard', 0.12, L('#eceef2', 'hitatsura', '#b8b0c8', 'mokko', '#6a6478', '#e8e4f0', { sukashi: 4 }), '地鉄のあちこちに白い焼きが散る、皆焼（ひたつら）の刀です。'),
    // 国宝刀
    S('kunikuzushi', 3, '國崩し', 'くにくずし', 1.30, 'par', 0.20, L('#f4f0e6', 'midare', '#e0b040', 'kaku', '#2a1414', '#a02a20', { sukashi: 4, bright: 1 }), 'ある国の城門を一太刀で割ったと伝わっています。朱の柄巻に金の鍔です。'),
    S('yamadachi', 3, '山断ち', 'やまだち', 1.31, 'cut', 0.18, L('#eef0f2', 'fuji', '#8a8e98', 'kaku', '#30343c', '#6a707a', { sukashi: 2 }), '身幅が広く、刃文が山の連なりのような形をしています。'),
    S('uminari', 3, '海鳴り', 'うみなり', 1.27, 'heal', 7, L('#e4f0f4', 'notare', '#2a8aa0', 'maru', '#0e2e3e', '#5ac0d0', { sukashi: 5 }), '嵐の前の夜に打ち上がりました。弾くと、波に似た低い鳴りが残ります。'),
    S('kikoku', 3, '鬼哭', 'きこく', 1.28, 'ctr', 0.20, L('#e6e2ea', 'choji', '#5a1e2a', 'aoi', '#1a0a10', '#7a1a2a', { sukashi: 3 }), '振ると、すすり泣くような風の音がします。'),
    S('hoshiotoshi', 3, '星落とし', 'ほしおとし', 1.27, 'waza', 0.20, L('#eef0fa', 'hitatsura', '#c8c0ff', 'kiku', '#16163a', '#e8e4ff', { sukashi: 8 }), '地鉄に星のような白い粒が散っています。'),
    S('arashiyobi', 3, '嵐呼び', 'あらしよび', 1.26, 'win', 0.14, L('#e2e8f0', 'gunome', '#4a5a7a', 'aoi', '#1a2236', '#8aa0c8', { sukashi: 3 }), '抜くたびに空が荒れたので、長いあいだ蔵に納められていました。'),
    S('tsukihami', 3, '月喰み', 'つきはみ', 1.28, 'guard', 0.16, L('#dcdcea', 'notare', '#2a2a3a', 'maru', '#0a0a14', '#c8b880', { sukashi: 6 }), '拵えがすべて黒く、柄巻だけが月の色です。'),
    S('hyakkigiri', 3, '百鬼斬り', 'ひゃっきぎり', 1.29, 'tama', 10, L('#f2ece4', 'midare', '#b8862a', 'kiku', '#3a1a0e', '#e0c070', { sukashi: 6 }), '一夜で百の鬼を斬ったという話が残っています。'),
    S('jinarashi', 3, '地鳴らし', 'じならし', 1.32, 'cut', 0.14, L('#ebe6de', 'gunome', '#6a5038', 'kaku', '#2e2016', '#8a6a48', { sukashi: 2 }), '刀身が長く重い刀です。振り下ろすと、足もとの地面まで鳴ります。'),
    S('yashamaru', 3, '夜叉丸', 'やしゃまる', 1.29, 'ctr', 0.18, L('#ece4ea', 'choji', '#a82a4a', 'mokko', '#2a0a1a', '#e04a6a', { sukashi: 4 }), '反りが深く、刃文が丁子の花のように重なっています。'),
    // 神器刀（三種の神器になぞらえた三振り。敵は持たない）
    S('murakumo', 4, '叢雲', 'むらくも', 1.40, 'waza', 0.20, L('#f2f6ff', 'midare', '#dfe8ff', 'kiku', '#202a4a', '#f0f4ff', { sukashi: 8, bright: 1, mark: 'cloud' }), '三種の神器の剣になぞらえた一振りです。抜くと雲が集まると言われています。'),
    S('yata', 4, '八咫', 'やた', 1.38, 'win', 0.15, L('#fffaf0', 'sugu', '#f4d070', 'maru', '#3a2a10', '#fff0c0', { sukashi: 8, bright: 1, mark: 'sun' }), '三種の神器の鏡になぞらえた一振りです。地鉄が鏡のように光を返します。'),
    S('yasakani', 4, '八尺瓊', 'やさかに', 1.36, 'heal', 10, L('#f0fff8', 'notare', '#6ad0a8', 'aoi', '#0a2a22', '#b0f0d8', { sukashi: 6, bright: 1, mark: 'jewel' }), '三種の神器の勾玉になぞらえた一振りです。鍔と柄巻が玉の緑です。'),
  ];
  const BY = {}; TABLE.forEach((s, i) => { s.i = i; BY[s.id] = s; });
  const byTier = (t) => TABLE.filter((s) => s.tier === t);

  // ───────────────────────── 保存 ─────────────────────────
  const fresh = () => ({ v: 1, own: { mumei: { n: 1, togi: 0, at: 0 } }, eq: 'mumei', pulls: 0, cK: 0, cJ: 0, tK: 0, tJ: 0, seen: 0, log: [] });   // cK・cJ＝国宝刀・神器刀が鍛冶に入ってから打った回数（戻らない）、tK・tJ＝選び札の枚数
  const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x), num = (x, hi) => (typeof x === 'number' && isFinite(x) && x > 0 ? Math.min(Math.floor(x), hi) : 0);
  const fill = (o) => { const r = fresh();
    if (isObj(o.own)) for (const k of Object.keys(o.own)) if (BY[k] && isObj(o.own[k])) r.own[k] = { n: Math.max(1, num(o.own[k].n, 1e6)), togi: num(o.own[k].togi, 5), at: num(o.own[k].at, 1e7) };
    r.own.mumei = r.own.mumei || { n: 1, togi: 0, at: 0 };
    r.eq = typeof o.eq === 'string' && r.own[o.eq] ? o.eq : 'mumei';
    r.pulls = num(o.pulls, 1e7); for (const k of ['cK', 'cJ']) r[k] = num(o[k], 1e7); for (const k of ['tK', 'tJ']) r[k] = num(o[k], 999); r.seen = num(o.seen, 1);
    if (Array.isArray(o.log)) r.log = o.log.filter((x) => typeof x === 'string' && BY[x]).slice(-60);
    return r; };
  const read = () => { if (Q.has('fresh')) return fresh(); try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (isObj(o) && o.v === 1) return fill(o); } catch (e) { /* 読めなくても遊べる */ } return fresh(); };
  const P = read();
  const save = () => { if (Q.get('nosave') === '1') return true; try { localStorage.setItem(KEY, JSON.stringify(P)); return true; } catch (e) { return false; } };

  // ───────────────────────── 威力とアビリティ（combat.js が毎回読む。装備を変えた時だけ作り直す） ─────────────────────────
  const TOGI_POW = 0.02;   // 研ぎ 1 つにつき威力 +2%（＋5 で +10%）。アビリティは研ぎで変わらない（§8 S-7）
  const abVal = (s) => (s.ab === 'tama' || s.ab === 'heal' ? s.v : Math.min(s.ab === 'win' ? CAP.win : CAP.pct, s.v));
  const powOf = (s, togi) => Math.min(CAP.pow, Math.round(s.pow * (1 + TOGI_POW * (togi || 0)) * 1000) / 1000);
  let MODS = null;
  const LAB = { cut: ['cut'], ctr: ['counter', 'counterMik', 'debana'], waza: ['back', 'kaze', 'kuzushi', 'iaigiri'] };
  const makeMods = () => { const s = BY[P.eq] || BY.mumei, togi = (P.own[s.id] || {}).togi || 0, v = abVal(s, togi), m = { id: s.id, tier: s.tier, pow: powOf(s, togi), win: 1, par: 1, dmg: 1, lab: {}, heal: 0, tama: 0, ab: s.ab, v };
    if (s.ab === 'win') m.win = 1 + v; else if (s.ab === 'par') m.par = 1 + v; else if (s.ab === 'guard') m.dmg = 1 - v; else if (s.ab === 'heal') m.heal = v; else if (s.ab === 'tama') m.tama = v;
    else for (const l of LAB[s.ab] || []) m.lab[l] = 1 + v;
    if (Q.get('sword') === 'off') Object.assign(m, { pow: 1, win: 1, par: 1, dmg: 1, lab: {}, heal: 0, tama: 0 });   // 比べる用：刀の効き目を全部外す
    return (MODS = m); };

  // ───────────────────────── 相手の刀（ステージの奥ほど上の段。ボスは国宝刀。神器刀は持たない） ─────────────────────────
  const hash = (a) => { let h = 2166136261; for (const c of String(a)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const forEnemy = (stage, role, set) => {
    const ring = stage === 'ring', n = ring ? 3 : clamp(+stage || 1, 1, 5), st = set | 0;
    if (role === 'boss' || role === 'mufu-boss') { const K = byTier(3); return K[ring ? 5 + (st % 5) : (n - 1) % K.length]; }
    let t = 0;
    if (ring) t = st >= 10 ? 2 : 1;
    else if (n === 1) t = 0; else if (n === 2) t = st >= 6 ? 1 : 0; else if (n === 3) t = 1; else if (n === 4) t = st >= 6 ? 2 : 1; else t = 2;
    const pool = byTier(t).filter((s) => s.id !== 'nagi');   // 凪は主人公の名の刀（相手は持たない）
    return pool[hash(n + ':' + role + ':' + st) % pool.length];
  };

  // ───────────────────────── 3D：得物の頂点の色を塗り替える ─────────────────────────
  const hexRGB = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const linRGB = (h) => hexRGB(h).map(lin);
  const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const gearOf = (c) => { const ms = c && c.meshes; if (!ms) return null; for (const m of ms) { const g = m && m.geometry, a = g && g.attributes; if (a && a.aKind && a.color && a.skinIndex && !(m.userData && m.userData.isLine)) { for (let i = 0; i < a.aKind.count; i++) if (a.aKind.getX(i) === 5) return m; } } return null; };
  const paint = (c, s) => {
    if (!c || c.disposed || !s) return false; const me = gearOf(c); if (!me) return false;
    const g = me.geometry, A = g.attributes, col = A.color, kind = A.aKind, si = A.skinIndex, n = col.count;
    if (!g.userData.swOrig) g.userData.swOrig = Float32Array.from(col.array);
    const O = g.userData.swOrig, bones = me.skeleton ? me.skeleton.bones : [], H = c.vrm && c.vrm.humanoid;
    const bi = (name) => { const nd = H && H.getRawBoneNode(name); return nd ? bones.indexOf(nd) : -1; };
    const hands = new Set([bi('rightHand'), bi('leftHand')].filter((x) => x >= 0)), spine = bi('spine');
    const T = TIERS[s.tier], st = linRGB(s.look.steel), ts = linRGB(s.look.tsuba), it = linRGB(s.look.ito), sy = linRGB(s.look.saya), hc = linRGB(T.heat), gl = T.glow * (c === R.swords._hero ? 1 : 0.7);
    const uv = A.uv; let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) if (kind.getX(i) === 5 && hands.has(si.getX(i))) { const x = uv ? uv.getX(i) : 0; if (x < lo) lo = x; if (x > hi) hi = x; }
    for (let i = 0; i < n; i++) {
      const k = kind.getX(i), b = si.getX(i), o = [O[i * 3], O[i * 3 + 1], O[i * 3 + 2]]; let rgb = o;
      if (k === 5 && hands.has(b)) { const u = uv && hi > lo ? (uv.getX(i) - lo) / (hi - lo) : 0.5, e = gl * (0.35 + 0.65 * u);   // 先ほど光る
        rgb = [st[0] * 1.06 + hc[0] * e, st[1] * 1.06 + hc[1] * e, st[2] * 1.06 + hc[2] * e]; }
      else if (k === 0 && hands.has(b)) rgb = lum(o[0], o[1], o[2]) < 0.12 ? it : ts;   // 握り（暗い）＝柄巻、明るい＝鍔・柄頭
      else if (k === 0 && b === spine && c.role === 'odachi') rgb = sy;   // 大太刀の背の鞘
      col.array[i * 3] = rgb[0]; col.array[i * 3 + 1] = rgb[1]; col.array[i * 3 + 2] = rgb[2];
    }
    col.needsUpdate = true; c._sw = s.id; c._swTier = s.tier; return true;
  };

  // 毎コマ（home.js の frame に重ねる＝main.js・arms.js を触らない）：主人公と相手の刀の塗り、宝刀より上の粒、相手の刀の割り当て
  let fr = 0, Vc = null, Cc = null; const motes = { hero: 0, foe: 0 };
  const sliceL = () => window.__slice;
  const fightInfo = () => { const C = R.combat, F = C && C.FIGHTS, S = C && C.sim && C.sim(), SG = R.stages; if (!F) return null; return { F, ei: S ? S.ei : 0, stage: SG && SG.ring ? 'ring' : (SG && SG.n) || 1 }; };
  const wantFor = (key, fi) => { if (!fi) return null; let best = null; for (let i = 0; i < fi.F.length; i++) { const f = fi.F[i]; if (f.key !== key) continue; if (i >= fi.ei) { best = f; break; } best = f; } if (!best) return null;
    return forEnemy(fi.stage, best.boss ? 'boss' : best.kind, best.set); };
  const tick = () => {
    const Lx = sliceL(); if (!Lx || !Lx.hero) return; fr++;
    const hero = Lx.hero; R.swords._hero = hero;
    if (hero._sw !== P.eq) paint(hero, BY[P.eq]);
    if (fr % 20 === 0 && Lx.enemies) { const fi = fightInfo(); for (const key of Object.keys(Lx.enemies)) { const c = Lx.enemies[key]; if (!c || c.disposed || c === hero) continue; const w = wantFor(key, fi); if (w && c._sw !== w.id) { paint(c, w); c._swWant = w.id; } } }
    // 粒：宝刀より上。fx の粒の池（既存の描画）へ、刃の上の点から昇る光の粒を少しずつ
    const fx = Lx.fx, ride = Lx.ride; if (!fx || !fx.motes || !ride || Q.get('swmotes') === '0') return;
    if (!Vc) { Vc = hero.root.position.constructor; Cc = hero.own && hero.own.uRimCol ? hero.own.uRimCol.value.constructor : null; } if (!Cc) return;
    const dt = Math.min(0.05, (R.time && R.time.rdt) || 1 / 60);
    const emit = (c, tier, slot) => { const T = TIERS[tier]; if (!T || !T.motes || !c || c.disposed || !c.root.visible || !c.tip) return; motes[slot] += dt * T.motes * 2.2; if (motes[slot] < 1) return; motes[slot] -= 1;
      const a = c.grip(new Vc()), b = c.tip(new Vc()), u = 0.25 + Math.random() * 0.75, p = a.lerp(b, u); const rgb = linRGB(T.heat), k = tier >= 4 ? 7 : 5;
      fx.motes(ride.worldToLocal(p), 1, new Cc(rgb[0] * k, rgb[1] * k, rgb[2] * k), 0.04); };
    emit(hero, (BY[P.eq] || BY.mumei).tier, 'hero');
    const e = Lx.enemy; if (e && e._sw && BY[e._sw]) emit(e, BY[e._sw].tier, 'foe');
  };
  const hook = () => { const H = R.home; if (!H || H._swHooked) return; H._swHooked = true; const f0 = H.frame; H.frame = () => { if (f0) f0(); try { tick(); } catch (e) { if (!tick.err) { tick.err = 1; console.error('[swords]', e); } } }; };
  hook();

  // ───────────────────────── 命の戻り・玉鋼の取り分（出来事から。combat.js の行を増やさない） ─────────────────────────
  if (R.bus) R.bus.on('k', (ev) => { const m = MODS || makeMods(); if (!ev) return;
    if (m.heal && (ev.type === 'parry' || ev.type === 'perfect')) { const Sm = R.combat && R.combat.sim && R.combat.sim(); if (Sm && Sm.p) Sm.p.P = Math.max(0, Sm.p.P - (ev.type === 'perfect' ? Math.round(m.heal * 1.6) : m.heal)); }
    if (m.tama && ev.type === 'finish' && R.meta && typeof R.meta.add === 'function') { try { R.meta.add('tama', m.tama, 'sword:' + m.id); } catch (e) { /* 無くても遊べる */ } } });

  // ───────────────────────── 2D の刀の絵（一覧・詳細・鍛冶の演出） ─────────────────────────
  //   横向き。切先は左、刃は下、柄は右。x,y＝鎺（はばき）の位置、len＝刃の長さ(px)。o：{ drawn 0..1（鞘から抜けた割合。1＝刃が全部見える）, sil（影）, glint 0..1, glow, heat 0..1（赤熱）, scale }
  const rgba = (h, a) => { const c = hexRGB(h); return `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a})`; };
  const mix = (h1, h2, t) => { const a = hexRGB(h1), b = hexRGB(h2); return '#' + a.map((x, i) => Math.round(255 * (x + (b[i] - x) * t)).toString(16).padStart(2, '0')).join(''); };
  const hamonF = (kind, u, seed) => {   // 刃先からの刃文の高さ（身幅に対する割合）
    const s = Math.sin, r = (x) => { const v = Math.sin(x * 127.1 + seed * 311.7) * 43758.5453; return v - Math.floor(v); };
    switch (kind) {
      case 'sugu': return 0.3 + 0.01 * s(u * 40);
      case 'notare': return 0.32 + 0.08 * s(u * 9 + seed);
      case 'gunome': { const p = (u * 16 + seed) % 1; return 0.26 + 0.14 * Math.pow(Math.sin(Math.PI * p), 0.6); }
      case 'choji': { const p = (u * 13 + seed) % 1; return 0.24 + 0.16 * Math.pow(Math.sin(Math.PI * p), 2) + 0.06 * Math.pow(Math.sin(Math.PI * ((p * 2) % 1)), 3); }
      case 'midare': return 0.3 + 0.1 * s(u * 11 + seed) + 0.07 * s(u * 27 + seed * 3) + 0.05 * (r(Math.floor(u * 18)) - 0.5);
      case 'hitatsura': return 0.34 + 0.1 * s(u * 14 + seed) + 0.06 * s(u * 31);
      case 'fuji': { const p = (u * 7 + seed) % 1; return 0.24 + 0.2 * Math.max(0, 1 - Math.abs(p - 0.5) * 3.2); }
      default: return 0.3;
    }
  };
  const fitOf = (s) => (s.tier >= 2 ? (s.look.bright ? '#f2d27a' : '#d8b45e') : s.tier === 1 ? mix(s.look.tsuba, '#c09a52', 0.55) : mix(s.look.tsuba, '#000000', 0.1));   // 縁・頭・鯉口・鐺の金具
  function drawSword(ctx, s, x, y, len, o) {
    o = o || {}; const T = TIERS[s.tier], Lk = s.look, sil = !!o.sil, drawn = o.drawn == null ? 1 : o.drawn, seed = (s.i || 0) * 1.37;
    const sori = len * 0.035, w0 = len * 0.046 * (s.id === 'yamadachi' ? 1.25 : 1), N = 64;
    const P0 = (u) => { const xx = x - u * len, yb = y - sori * Math.sin(Math.PI * Math.min(1, u * 0.92)) - sori * 0.6 * u; return [xx, yb]; };
    const W = (u) => w0 * (1 - 0.32 * u) * (u > 0.9 ? Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.9) / 0.1, 2))) * 0.85 + 0.15 * (1 - (u - 0.9) / 0.1) : 1);
    ctx.save(); ctx.lineJoin = 'round';
    // 光（段）
    if (!sil && (o.glow || T.glow) > 0.05) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gk = o.glow != null ? o.glow : T.glow; const mid = P0(0.5), gr = ctx.createRadialGradient(mid[0], mid[1], 0, mid[0], mid[1], len * 0.62);
      gr.addColorStop(0, rgba(T.heat, 0.32 * gk)); gr.addColorStop(1, rgba(T.heat, 0)); ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(mid[0], mid[1], len * 0.62, len * 0.16, -0.05, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    // 刃
    const back = [], edge = [], ham = [], shin = []; for (let i = 0; i <= N; i++) { const u = i / N, p = P0(u), w = W(u); back.push(p); edge.push([p[0], p[1] + w]); shin.push([p[0], p[1] + w * 0.34]); ham.push([p[0], p[1] + w * (1 - clamp(hamonF(Lk.hamon, u, seed) * (u > 0.88 ? 0.75 : 1), 0.12, 0.7))]); }
    const path = (A, B) => { ctx.beginPath(); ctx.moveTo(A[0][0], A[0][1]); for (const p of A) ctx.lineTo(p[0], p[1]); for (let i = B.length - 1; i >= 0; i--) ctx.lineTo(B[i][0], B[i][1]); ctx.closePath(); };
    const vis = clamp(drawn, 0, 1);   // 抜けている所：鎺から vis まで
    ctx.save(); if (vis < 1) { ctx.beginPath(); ctx.rect(x - len * vis - 2, y - len, len * vis + len * 2, len * 2); ctx.clip(); }
    if (sil) { path(back, edge); ctx.fillStyle = 'rgba(255,248,238,.10)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,248,238,.16)'; ctx.lineWidth = 1; ctx.stroke(); }
    else {
      const heat = clamp(o.heat || 0, 0, 1);
      path(back, edge); const g = ctx.createLinearGradient(0, y - sori - w0 * 0.1, 0, y + w0); g.addColorStop(0, mix(Lk.steel, '#1a1c24', 0.55)); g.addColorStop(0.3, mix(Lk.steel, '#2a2e38', 0.25)); g.addColorStop(0.36, Lk.steel); g.addColorStop(1, mix(Lk.steel, '#ffffff', 0.2)); ctx.fillStyle = g; ctx.fill();
      // 地鉄の肌（細い流れ）
      ctx.save(); path(back, edge); ctx.clip(); ctx.globalAlpha = 0.13; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.6; for (let k = 0; k < 9; k++) { ctx.beginPath(); for (let i = 0; i <= N; i += 2) { const u = i / N, p = P0(u), w = W(u), yy = p[1] + w * (0.38 + k * 0.035 + 0.012 * Math.sin(u * 40 + k * 2 + seed)); i ? ctx.lineTo(p[0], yy) : ctx.moveTo(p[0], yy); } ctx.stroke(); } ctx.restore();
      // 刃文（焼刃）：境から刃先まで白く霞む。境に沸（にえ）の粒
      path(ham, edge); const hg = ctx.createLinearGradient(0, y - sori, 0, y + w0); hg.addColorStop(0, 'rgba(255,255,255,.55)'); hg.addColorStop(1, 'rgba(255,255,255,.92)'); ctx.fillStyle = hg; ctx.fill();
      ctx.save(); ctx.globalAlpha = 0.85; ctx.fillStyle = '#ffffff'; for (let i = 2; i < N; i++) { if ((i * 7 + seed * 10) % 3 > 1.2) continue; const p = ham[i]; ctx.fillRect(p[0] + ((i * 13) % 5) - 2, p[1] - 1.2 + ((i * 7) % 3) * 0.6, 1, 1); } ctx.restore();
      if (Lk.hamon === 'hitatsura' || Lk.mark) { ctx.save(); ctx.globalAlpha = 0.45; ctx.fillStyle = '#ffffff'; for (let i = 0; i < 26; i++) { const u = ((i * 0.618 + seed) % 1) * 0.85 + 0.05, p = P0(u), w = W(u); ctx.beginPath(); ctx.ellipse(p[0], p[1] + w * (0.15 + ((i * 0.37) % 0.4)), 1.6 + (i % 3), 1, 0, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); }
      // 鎬筋・棟・刃先の線
      ctx.strokeStyle = 'rgba(20,22,30,.35)'; ctx.lineWidth = 0.8; ctx.beginPath(); shin.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 0.9; ctx.beginPath(); edge.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
      ctx.strokeStyle = 'rgba(10,10,16,.55)'; ctx.lineWidth = 1; ctx.beginPath(); back.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
      // 赤熱（鍛冶の途中）
      if (heat > 0) { ctx.save(); path(back, edge); ctx.globalCompositeOperation = 'source-atop'; const hg2 = ctx.createLinearGradient(x - len, 0, x, 0); const hc = o.heatCol || '#ff6a2a'; hg2.addColorStop(0, rgba(hc, heat)); hg2.addColorStop(0.5, rgba(mix(hc, '#fff4c0', 0.35), heat)); hg2.addColorStop(1, rgba(hc, heat * 0.85)); ctx.fillStyle = hg2; ctx.fill(); ctx.restore(); }
      // 光の走り（glint）
      if (o.glint != null && o.glint > 0 && o.glint < 1) { ctx.save(); path(back, edge); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; const gx = x - len * (1.1 * o.glint - 0.05), gg = ctx.createLinearGradient(gx - 40, 0, gx + 40, 0); gg.addColorStop(0, 'rgba(255,255,255,0)'); gg.addColorStop(0.5, 'rgba(255,255,255,.95)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gg; ctx.fillRect(gx - 40, y - len * 0.2, 80, len * 0.4); ctx.restore(); }
    }
    ctx.restore();
    // 鎺・鍔・柄（bare＝鍛冶の途中の刀身だけ）。段が上がるほど拵えが凝る：侍刀＝鉄の金具、名刀＝真鍮、宝刀より上＝金の金具と目貫、国宝刀より上＝大きな鍔と金の縁取り
    if (!o.bare) {
    const tier = s.tier, fit = fitOf(s), tw = Math.max(4, len * (0.012 + 0.003 * tier)), th = w0 * (2.2 + 0.18 * tier), hx = x;
    if (!sil) { ctx.fillStyle = tier >= 2 ? '#e6c36a' : '#c9a75a'; ctx.fillRect(hx - len * 0.03, y - 1, len * 0.03, w0 * 1.02 + 1); }
    ctx.fillStyle = sil ? 'rgba(255,248,238,.12)' : Lk.tsuba; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(hx, y + w0 / 2 - th / 2, tw, th, 2); else ctx.rect(hx, y + w0 / 2 - th / 2, tw, th); ctx.fill();
    if (!sil) { ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(hx + 1, y + w0 / 2 - th / 2 + 2, 1.2, th - 4); if (tier >= 3) { ctx.strokeStyle = fit; ctx.lineWidth = 1; ctx.strokeRect(hx + 0.5, y + w0 / 2 - th / 2 + 0.5, tw - 1, th - 1); } }
    const tl = len * 0.3, ty = y + w0 * 0.04, tH = w0 * 1.0, tx = hx + tw;
    if (sil) { ctx.fillStyle = 'rgba(255,248,238,.10)'; ctx.fillRect(tx, ty, tl, tH); }
    else {
      ctx.save(); ctx.beginPath(); ctx.rect(tx, ty, tl, tH); ctx.clip();
      ctx.fillStyle = Lk.ito; ctx.fillRect(tx, ty, tl, tH);   // 柄巻（地の色）
      const step = tH * 1.1; ctx.fillStyle = '#efe9dc';   // 巻きの間から見える鮫皮（小さな菱）
      for (let k = 0; k < tl / step + 1; k++) { const cx = tx + k * step + step * 0.5, cy = ty + tH * 0.5, a = step * 0.2, b = tH * 0.22; ctx.beginPath(); ctx.moveTo(cx - a, cy); ctx.lineTo(cx, cy - b); ctx.lineTo(cx + a, cy); ctx.lineTo(cx, cy + b); ctx.closePath(); ctx.fill(); }
      ctx.strokeStyle = mix(Lk.ito, '#ffffff', 0.35); ctx.lineWidth = 0.7; for (let k = 0; k < tl / step + 1; k++) { const cx = tx + k * step; ctx.beginPath(); ctx.moveTo(cx, ty); ctx.lineTo(cx + step, ty + tH); ctx.moveTo(cx, ty + tH); ctx.lineTo(cx + step, ty); ctx.stroke(); }
      if (tier >= 2) { ctx.fillStyle = fit; ctx.beginPath(); ctx.ellipse(tx + tl * 0.46, ty + tH * 0.5, tH * 0.55, tH * 0.28, 0, 0, Math.PI * 2); ctx.fill(); }   // 目貫
      ctx.restore();
      ctx.fillStyle = fit; ctx.fillRect(tx, ty - 1, len * 0.022, tH + 2);   // 縁
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(tx + tl - len * 0.026, ty - 1.5, len * 0.03, tH + 3, 2); else ctx.rect(tx + tl - len * 0.026, ty - 1.5, len * 0.03, tH + 3); ctx.fill();   // 頭
      if (tier >= 3) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(tx + tl - len * 0.022, ty, 1, tH); } }
    }
    // 鞘：抜いている途中（drawn < 1）は、鯉口が鎺から切先の方へ滑って離れていく
    if (vis < 1) { ctx.globalAlpha *= vis > 0.9 ? (1 - vis) / 0.1 : 1; drawSaya(ctx, s, x - len * vis, y, len, sil, P0, W, w0, x); }
    ctx.restore();
  }
  // 鞘（koi＝鯉口の x。そこから左へ刃の長さ＋少し）。P0・W は刀の線（無ければ同じ式で作る）
  function drawSaya(ctx, s, koi, y, len, sil, P0, W, w0, x0) {
    const Lk = s.look; x0 = x0 == null ? koi : x0; w0 = w0 || len * 0.046;
    if (!P0) { const sori = len * 0.035; P0 = (u) => [x0 - u * len, y - sori * Math.sin(Math.PI * Math.min(1, u * 0.92)) - sori * 0.6 * u]; W = (u) => w0 * (1 - 0.32 * u); }
    const sp = [], sp2 = [], L1 = len * 1.04; for (let i = 0; i <= 40; i++) { const xx = koi - L1 * i / 40, uu = clamp((x0 - xx) / len, 0, 1.06), p = P0(Math.min(uu, 1)), w = W(Math.min(uu, 0.85)) + w0 * 0.26; sp.push([xx, p[1] - w0 * 0.16]); sp2.push([xx, p[1] + w]); }
    ctx.beginPath(); ctx.moveTo(sp[0][0], sp[0][1]); for (const p of sp) ctx.lineTo(p[0], p[1]); const e = sp2[40], b = sp[40]; ctx.quadraticCurveTo(b[0] - w0 * 0.9, (b[1] + e[1]) / 2, e[0], e[1]); for (let i = 40; i >= 0; i--) ctx.lineTo(sp2[i][0], sp2[i][1]); ctx.closePath();
    const sg = ctx.createLinearGradient(0, y - len * 0.06, 0, y + w0 * 1.4); sg.addColorStop(0, sil ? 'rgba(255,248,238,.12)' : mix(Lk.saya, '#ffffff', 0.28)); sg.addColorStop(0.32, sil ? 'rgba(255,248,238,.1)' : Lk.saya); sg.addColorStop(1, sil ? 'rgba(255,248,238,.08)' : mix(Lk.saya, '#000000', 0.5)); ctx.fillStyle = sg; ctx.fill();
    if (!sil) { const tier = s.tier, fit = fitOf(s);
      ctx.save(); ctx.strokeStyle = 'rgba(255,248,238,.28)'; ctx.lineWidth = 0.8; ctx.stroke(); ctx.clip();
      ctx.globalAlpha = 0.22; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.beginPath(); sp.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1] + w0 * 0.3) : ctx.moveTo(p[0], p[1] + w0 * 0.3))); ctx.stroke(); ctx.globalAlpha = 1;   // 漆の照り
      const band = (i0, wd) => { const a = sp[i0], b = sp2[i0]; ctx.fillRect(a[0] - wd, a[1] - 1, wd, b[1] - a[1] + 2); };
      if (tier >= 2) { ctx.fillStyle = fit; band(14, 2); band(26, 2); }   // 金の帯
      if (tier >= 3) { ctx.fillStyle = fit; for (let k = 0; k < 18 + 10 * (tier - 3); k++) { const i0 = 3 + Math.floor(((k * 0.618) % 1) * 34), a = sp[i0], b = sp2[i0], yy = a[1] + (b[1] - a[1]) * (0.25 + 0.5 * ((k * 0.37) % 1)); ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.arc(a[0] - ((k * 3.1) % 5), yy, 0.7 + (k % 3) * 0.35, 0, Math.PI * 2); ctx.fill(); } ctx.globalAlpha = 1; }   // 蒔絵の金の粒
      ctx.restore();
      ctx.fillStyle = fit; const k0 = sp[0], k1 = sp2[0]; ctx.fillRect(k0[0] - 4, k0[1], 4, k1[1] - k0[1]);   // 鯉口
      if (tier >= 1) { const e0 = sp[40], e1 = sp2[40], c0 = sp[36]; ctx.save(); ctx.beginPath(); ctx.moveTo(c0[0], c0[1]); ctx.lineTo(e0[0], e0[1]); ctx.quadraticCurveTo(e0[0] - w0 * 0.9, (e0[1] + e1[1]) / 2, e1[0], e1[1]); ctx.lineTo(sp2[36][0], sp2[36][1]); ctx.closePath(); ctx.fillStyle = fit; ctx.fill(); ctx.restore(); }   // 鐺
      const kr = sp[8], kr2 = sp2[8]; ctx.fillStyle = mix(Lk.ito, '#000000', 0.1); ctx.fillRect(kr[0] - 6, kr2[1] - 1, 6, 3);   // 栗形
      ctx.strokeStyle = Lk.ito; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(kr[0] - 3, kr2[1] + 1); ctx.bezierCurveTo(kr[0] - len * 0.04, kr2[1] + w0 * 1.6, kr[0] - len * 0.1, kr2[1] + w0 * 1.2, kr[0] - len * 0.16, kr2[1] + w0 * 0.5); ctx.stroke();   // 下緒
      if (tier >= 3) { ctx.fillStyle = Lk.ito; ctx.beginPath(); ctx.ellipse(kr[0] - len * 0.16, kr2[1] + w0 * 0.5, 1.6, 2.6, 0.6, 0, Math.PI * 2); ctx.fill(); } }
  }
  // 鍔の正面（詳細の小窓）
  function drawTsuba(ctx, s, cx, cy, r, o) {
    o = o || {}; const Lk = s.look, sh = Lk.tsubaS; ctx.save(); ctx.translate(cx, cy);
    const shape = () => { ctx.beginPath(); if (sh === 'kaku') { const k = r * 0.86; ctx.moveTo(-k, -k + 6); ctx.quadraticCurveTo(-k, -k, -k + 6, -k); ctx.lineTo(k - 6, -k); ctx.quadraticCurveTo(k, -k, k, -k + 6); ctx.lineTo(k, k - 6); ctx.quadraticCurveTo(k, k, k - 6, k); ctx.lineTo(-k + 6, k); ctx.quadraticCurveTo(-k, k, -k, k - 6); ctx.closePath(); }
      else if (sh === 'mokko' || sh === 'aoi') { const n = 4; for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2, rr = r * (sh === 'aoi' ? 0.84 + 0.16 * Math.abs(Math.cos(a * n / 2)) : 0.86 + 0.14 * Math.pow(Math.abs(Math.cos(a * n / 2)), 0.5)); i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.92) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.92); } ctx.closePath(); }
      else if (sh === 'kiku') { for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2, rr = r * (0.9 + 0.1 * Math.abs(Math.sin(a * 8))); i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); }
      else ctx.arc(0, 0, r, 0, Math.PI * 2); };
    shape(); const g = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r * 1.1); g.addColorStop(0, mix(Lk.tsuba, '#ffffff', 0.35)); g.addColorStop(1, mix(Lk.tsuba, '#000000', 0.35)); ctx.fillStyle = o.sil ? 'rgba(255,248,238,.1)' : g; ctx.fill();
    ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.12, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();   // 中心の穴（茎の通る所）
    const n = Lk.sukashi || 0; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.4, d = r * 0.6; ctx.beginPath(); if (n >= 6) ctx.ellipse(Math.cos(a) * d, Math.sin(a) * d, r * 0.09, r * 0.17, a, 0, Math.PI * 2); else { ctx.moveTo(Math.cos(a - 0.35) * d * 0.75, Math.sin(a - 0.35) * d * 0.75); ctx.quadraticCurveTo(Math.cos(a) * d * 1.35, Math.sin(a) * d * 1.35, Math.cos(a + 0.35) * d * 0.75, Math.sin(a + 0.35) * d * 0.75); ctx.quadraticCurveTo(Math.cos(a) * d * 0.95, Math.sin(a) * d * 0.95, Math.cos(a - 0.35) * d * 0.75, Math.sin(a - 0.35) * d * 0.75); } ctx.fill(); }
    ctx.globalCompositeOperation = 'source-over'; shape(); ctx.strokeStyle = o.sil ? 'rgba(255,248,238,.2)' : 'rgba(255,248,238,.3)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
  }

  // ───────────────────────── 口 ─────────────────────────
  const W = R.swords = {
    TIERS, TABLE, AB, BY, KEY, CAP,
    get: (id) => BY[id] || null,
    tierOf: (id) => (BY[id] ? TIERS[BY[id].tier] : null),
    owned: () => TABLE.filter((s) => P.own[s.id]).map((s) => ({ id: s.id, tier: s.tier, name: s.name, n: P.own[s.id].n, togi: P.own[s.id].togi })),
    has: (id) => !!P.own[id], togi: (id) => (P.own[id] ? P.own[id].togi : 0), count: (id) => (P.own[id] ? P.own[id].n : 0),
    equipped: () => BY[P.eq] || BY.mumei,
    equip: (id) => { if (!BY[id] || !P.own[id]) return false; P.eq = id; makeMods(); save(); const Lx = sliceL(); if (Lx && Lx.hero) paint(Lx.hero, BY[id]); if (R.bus) R.bus.emit('sword:equip', { id }); return true; },
    forEnemy, mods: () => MODS || makeMods(),
    power: (id) => (BY[id] ? powOf(BY[id], W.togi(id)) : 1), powAt: (id, togi) => (BY[id] ? powOf(BY[id], togi || 0) : 1), abValue: (id) => (BY[id] ? abVal(BY[id], W.togi(id)) : 0), abShort: (id) => { const s = BY[id]; return s ? SHORT[s.ab](abVal(s)) : ''; }, abText: (id, togi) => { const s = BY[id]; if (!s) return ''; return AB[s.ab].text(abVal(s, togi == null ? W.togi(id) : togi)); },
    // 鍛冶から：持ち物に足す。被り＝研ぎ +1（上限 +5）。上限を越えた分は玉鋼に戻す（量は forge.js の REFUND）
    add: (id, refund) => { const s = BY[id]; if (!s) return null; const o = P.own[id]; let r;
      if (!o) { P.own[id] = { n: 1, togi: 0, at: Date.now() / 1000 | 0 }; r = { id, isNew: true, togi: 0, refund: 0 }; }
      else { o.n++; if (o.togi < 5) { o.togi++; r = { id, isNew: false, togi: o.togi, refund: 0 }; } else r = { id, isNew: false, togi: 5, refund: refund ? refund(s) : 0 }; }
      P.log.push(id); if (P.log.length > 60) P.log.shift(); if (id === P.eq) makeMods(); return r; },
    state: () => P, save,
    reset: () => { const f = fresh(); for (const k of Object.keys(P)) delete P[k]; Object.assign(P, f); makeMods(); save(); },
    paint, drawSword, drawSaya, drawTsuba, mix, rgba,
    stat: () => ({ eq: P.eq, own: Object.keys(P.own).length, hero: sliceL() && sliceL().hero ? sliceL().hero._sw : null, enemies: sliceL() && sliceL().enemies ? Object.fromEntries(Object.entries(sliceL().enemies).map(([k, c]) => [k, c && c._sw])) : null, mods: W.mods() }),
  };
  makeMods();
})();
