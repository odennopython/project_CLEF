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
  const POWV0 = Q.get('powv') !== '0';   // 段の差（下の rmp・GROW、オーナー 2026-12-11）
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
  const UI3 = Q.get('ui3') !== '0';   // P3（docs/129）：括弧の補足を取った名と短い形。?ui3=0 で前
  const UI4 = Q.get('ui4') !== '0';   // docs/131：初めて読む人に通じない語（傷が浅い、柄巻・刃文など）を直す。?ui4=0 で前
  const KM = UI4 ? '体勢' : '構え';   // 統括（docs/01 2026-12-10、X2）：相手の崩れのゲージは「体勢」。居合の「構え」と分ける
  const AB = {
    tama: { name: UI4 ? '撃破時の玉鋼' : UI3 ? '倒した時の玉鋼' : '玉鋼の取り分', text: (v) => `相手を倒すたびに、玉鋼が ${v} 多く入ります` },
    guard: { name: UI4 ? '被ダメージ' : '傷が浅い', text: (v) => `斬られた時の傷が ${pc(v)}% 浅くなります` },
    win: { name: UI4 ? '弾きの受付時間' : '弾きやすい', text: (v) => `弾きやすくなります（受け付ける時間 ＋${pc(v)}%。一拍の時間は変わりません）` },
    par: { name: '弾きの崩し', text: (v) => `弾いた時に、相手の${KM}を ${pc(v)}% 多く崩します` },
    cut: { name: UI4 ? '仕掛けの崩し' : '斬りの崩し', text: (v) => `${UI4 ? '自分から斬った時' : 'ふつうの斬りで'}、相手の${KM}を ${pc(v)}% 多く崩します` },   // X3：修練の「斬り」は弾いた後の上スワイプ（ctr）。こちらは自分から仕掛ける斬り（剣道の仕掛け技）
    ctr: { name: UI4 ? '斬りの崩し' : '反撃の崩し', text: (v) => `${UI4 ? '弾いた後の斬り' : '弾いた後の反撃'}で、相手の${KM}を ${pc(v)}% 多く崩します` },
    waza: { name: '技の崩し', text: (v) => `技（回り斬り・風乗り・崩し斬り・居合斬り）で、相手の${KM}を ${pc(v)}% 多く崩します` },
    heal: { name: UI4 ? '弾き時の体力回復' : UI3 ? '弾くと体力が戻る' : '弾くと命が戻る', text: (v) => `弾くたびに体力が ${v} 戻ります（一拍なら ${Math.round(v * 1.6)}）` },
  };
  // 上限（docs/110 §8 S-7）：弾きの窓 ＋15%、構え（崩しと傷）＋20%、威力 ×1.5。研ぎで伸びるのは威力だけ
  const CAP = { win: 0.15, pct: 0.20, pow: POWV0 ? 2.0 : 1.5, powJ: POWV0 ? 2.7 : 2.2 };   // 神器刀だけ威力の上限 2.2（オーナー 2026-12-10：神器刀は格が違う。威力 1000〜。docs/110 §8 S-7）
  // 1 行の短い形（鍛冶の結果に大きく出す）
  const SHORT = { tama: (v) => (UI4 ? `撃破時の玉鋼 ＋${v}` : UI3 ? `倒した時の玉鋼 ＋${v}` : `玉鋼の取り分 ＋${v}（倒すたび）`), guard: (v) => `${UI4 ? '被ダメージ' : '傷が浅い'} −${pc(v)}%`, win: (v) => (UI4 ? `弾きの受付時間 ＋${pc(v)}%` : UI3 ? `弾きやすい ＋${pc(v)}%` : `弾きやすい（受け付ける時間 ＋${pc(v)}%）`), par: (v) => `弾きの崩し ＋${pc(v)}%`,
    cut: (v) => `${UI4 ? '仕掛けの崩し' : '斬りの崩し'} ＋${pc(v)}%`, ctr: (v) => `${UI4 ? '斬りの崩し' : '反撃の崩し'} ＋${pc(v)}%`, waza: (v) => `技の崩し ＋${pc(v)}%`, heal: (v) => (UI4 ? `弾き時の体力回復 ＋${v}` : UI3 ? `弾くと体力が戻る ＋${v}` : `弾くと命が戻る ＋${v}`) };
  // ───────────────────────── 刀の表（35 振り）。pow＝威力（崩し量への倍率＝とどめまでの速さ）。見た目：steel 地鉄、hamon 刃文、tsuba 鍔の色と形、saya 鞘、ito 柄巻 ─────────────────────────
  //   hamon：sugu 直刃／notare のたれ／gunome 互の目／choji 丁子／midare 乱れ／hitatsura 皆焼／fuji 富士見西行（山の形が並ぶ）
  //   tsubaS：maru 丸／mokko 木瓜／kaku 角／aoi 葵／kiku 菊（国宝刀だけ：ware 割れ角／hakkaku 八角／nami 波／hoshi 星／tate 竪丸／tsuki 欠け月）。sukashi＝透かしの数
  //   国宝刀だけ：mon＝鞘の蒔絵の型（名の意味に寄せる）、sageo＝下緒の色。並べて 10 振りが一目で別物に見える（docs/119）
  /* 段の差（オーナー 2026-12-11、docs/01）：「下の刀を強化して上位に届くのはおかしい。上位の刀は伸び率も高く」。
     基の威力を段ごとに離し（侍 500〜530／名 560〜580／宝 660〜680／国宝 800〜820／神器 1000〜1050）、重ね・研ぎの伸びを段で大きくする（下の GROW）。
     どの段も、重ね 4・研ぎ ＋100 の最大で、1 段上の一番弱い刀の基に届かない。?powv=0 で前の値（全段で重ね +5%・研ぎ +2.5%） */
  const POWV = POWV0;
  const OLDR = [[1.00, 1.06], [1.09, 1.13], [1.16, 1.20], [1.26, 1.32], [2.00, 2.10]], NEWR = [[1.00, 1.06], [1.12, 1.16], [1.32, 1.36], [1.60, 1.64], [2.00, 2.10]];
  const rmp = (t, p) => { if (!POWV) return p; const [a, b] = OLDR[t], [c, d] = NEWR[t]; return Math.round((c + (d - c) * Math.min(1, Math.max(0, (p - a) / (b - a)))) * 1000) / 1000; };
  const S = (id, tier, name, yomi, pow, ab, v, look, desc) => ({ id, tier, name, yomi, pow: rmp(tier, pow), ab, v, look, desc });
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
    S('kunikuzushi', 3, '國崩し', 'くにくずし', 1.30, 'par', 0.20, L('#f4f0e6', 'midare', '#e0b040', 'ware', '#a8823a', '#a02a20', { sukashi: 4, bright: 1, mon: 'ware', sageo: '#b8302a' }), 'ある国の城門を一太刀で割ったと伝わっています。金の鞘に、黒い割れの筋が走っています。'),
    S('yamadachi', 3, '山断ち', 'やまだち', 1.31, 'cut', 0.18, L('#eef0f2', 'fuji', '#8a8e98', 'hakkaku', '#2c4a34', '#6a707a', { sukashi: 2, mon: 'yama', sageo: '#e8e4da' }), '身幅が広く、刃文が山の連なりのような形をしています。緑の鞘に、銀の山並みを描いています。'),
    S('uminari', 3, '海鳴り', 'うみなり', 1.27, 'heal', 7, L('#e4f0f4', 'notare', '#2a8aa0', 'nami', '#0f4664', '#5ac0d0', { sukashi: 5, mon: 'nami', sageo: '#f0f4f4' }), '弾くと、波に似た低い鳴りが残ります。海の色の鞘に、白い波を描いています。'),
    S('kikoku', 3, '鬼哭', 'きこく', 1.28, 'ctr', 0.20, L('#e6e2ea', 'choji', '#5a1e2a', 'aoi', '#a29a8e', '#7a1a2a', { sukashi: 3, mon: 'oni', sageo: '#e04a2a' }), '振ると、すすり泣くような風の音がします。灰の鞘に、朱の鬼の目が描かれています。'),
    S('hoshiotoshi', 3, '星落とし', 'ほしおとし', 1.27, 'waza', 0.20, L('#eef0fa', 'hitatsura', '#c8c0ff', 'hoshi', '#1a1c52', '#e8e4ff', { sukashi: 8, mon: 'hoshi', sageo: '#c8cce0' }), '地鉄に星のような白い粒が散っています。紺の鞘に、銀の星と流れ星を描いています。'),
    S('arashiyobi', 3, '嵐呼び', 'あらしよび', 1.26, 'win', 0.14, L('#e2e8f0', 'gunome', '#4a5a7a', 'tate', '#40305e', '#8aa0c8', { sukashi: 3, mon: 'arashi', sageo: '#a07ad8' }), '抜くたびに空が荒れたので、長く蔵に納められていました。鞘に金の稲妻が走ります。'),
    S('tsukihami', 3, '月喰み', 'つきはみ', 1.28, 'guard', 0.16, L('#dcdcea', 'notare', '#2a2a3a', 'tsuki', '#0a0a12', '#c8b880', { sukashi: 6, mon: 'tsuki', sageo: '#2a2a36' }), '拵えは黒で、鞘に欠けた月が一つだけ描かれています。柄巻は月の色です。'),
    S('hyakkigiri', 3, '百鬼斬り', 'ひゃっきぎり', 1.29, 'tama', 10, L('#f2ece4', 'midare', '#b8862a', 'kiku', '#2a140a', '#e0c070', { sukashi: 6, mon: 'hyakki', sageo: '#d0a040' }), '一夜で百の鬼を斬ったという話が残っています。鞘は金の粒で埋め尽くされています。'),
    S('jinarashi', 3, '地鳴らし', 'じならし', 1.32, 'cut', 0.14, L('#ebe6de', 'gunome', '#6a5038', 'kaku', '#8a4a22', '#8a6a48', { sukashi: 2, mon: 'jinari', sageo: '#6a7a3a' }), '刀身が長く重い刀です。振り下ろすと地面まで鳴ります。赤土の色の鞘に、地割れの筋があります。'),
    S('yashamaru', 3, '夜叉丸', 'やしゃまる', 1.29, 'ctr', 0.18, L('#ece4ea', 'choji', '#a82a4a', 'mokko', '#6a0c2a', '#e04a6a', { sukashi: 4, mon: 'yasha', sageo: '#f08aa8' }), '反りが深く、刃文が丁子の花のように重なっています。臙脂の鞘に、金の炎を描いています。'),
    // 神器刀（三振り。敵は持たない）。拵え：布都御魂＝銀と青白・印 bolt（稲妻）、迦具土＝紅と黒・印 flame（炎）（JF 3 回目。GA の神器の演出も look.mark を読む）。docs/132 §23（JF、2026-12-10）：それぞれ属性を 1 つ持つ＝叢雲（風、天叢雲剣）・布都御魂（雷、建御雷神の剣）・迦具土（炎、火の神）。id は保存の互換のため変えない
    S('murakumo', 4, '叢雲', 'むらくも', 2.10, 'waza', 0.20, L('#f2f6ff', 'midare', '#dfe8ff', 'kiku', '#202a4a', '#f0f4ff', { sukashi: 8, bright: 1, mark: 'cloud' }), '天叢雲剣の名を継ぐ刀です。抜くと、まっすぐな風が吹き抜けます。'),
    S('yata', 4, '布都御魂', 'ふつのみたま', 2.05, 'win', 0.15, L('#f2f8ff', 'sugu', '#c8d6ec', 'maru', '#16203c', '#cfe6ff', { sukashi: 8, bright: 1, mark: 'bolt' }), '雷の神、建御雷神の剣の名を継ぐ刀です。刃を振るうたびに、雷が走ります。'),
    S('yasakani', 4, '迦具土', 'かぐつち', 2.00, 'heal', 10, L('#fff4ee', 'midare', '#1a0e0c', 'kiku', '#8a1812', '#1c1012', { sukashi: 6, bright: 1, mark: 'flame' }), '火の神の名を負う刀です。振れば、炎が噴き上がります。'),
  ];
  const BY = {}; TABLE.forEach((s, i) => { s.i = i; BY[s.id] = s; });
  // P3 の 2 周目（docs/129 §9）：由来の文で、作る側の言葉（数打ち・地鉄・重ね・身幅・皆焼・丁子など）と意味の取れない言い回しを、普通の言葉に。?ui3=0 で前
  if (UI3) { const D3 = {"無銘": "銘の無い、量産の刀です。最初から腰に差しています。", "直刃": "刃文が切先までまっすぐ通った、素直な出来の刀です。", "乱刃": "刃文が大きく波打った、荒々しい見た目の刀です。", "野分": "秋の大風（野分）が過ぎた翌朝に仕上がった刀です。柄巻は松葉の色です。", "陽炎": "刀身にわずかに赤みがあり、光の下では揺らいで見えます。", "疾風": "刀身を細く打った、軽い刀です。", "月影": "刀身が青白く、月明かりの下でよく光ります。", "雪折": "刀身を厚く打った、重い刀です。受けても刃が欠けにくい作りです。", "鴉羽": "刀身が黒く、光を当てると鴉の羽のように青く光ります。", "篝": "刀身に火の色が残っています。夜、篝火の前で打たれました。", "霞": "刀身のあちこちに白い模様が散り、霞がかかったように見えます。", "山断ち": "刀身が広く、刃文が山の連なりの形をしています。緑の鞘に、銀の山並みを描いています。", "星落とし": "刀身に星のような白い粒が散っています。紺の鞘に、銀の星と流れ星を描いています。", "月喰み": "鞘も柄も黒で、鞘に欠けた月が一つだけ描かれています。柄巻は月の色です。", "夜叉丸": "反りが深く、刃文が花びらのように重なっています。臙脂の鞘に、金の炎を描いています。", "叢雲": "天叢雲剣の名を継ぐ刀です。抜くと、まっすぐな風が吹き抜けます。", "布都御魂": "雷の神、建御雷神の剣の名を継ぐ刀です。刃を振るうたびに、雷が走ります。", "迦具土": "火の神の名を負う刀です。振れば、炎が噴き上がります。"}; TABLE.forEach((s) => { if (D3[s.name]) s.desc = D3[s.name]; }); }
  if (UI4) { const D4 = {   // 2 回目の通読（docs/141 A-5、統括 2026-12-10）：刃文は世界観の語として戻す。言い換えの名残・括弧の別名・説明の重い所だけ書き直す。神器刀（FX の持ち分）は触らない
      '鉄拵': '鍔も柄頭も鉄で作った、飾りの無い刀です。そのぶん頑丈です。',
      '無銘': '銘の無い、量産の刀です。最初から腰に差しています。',
      '野分': '秋の大風が過ぎた翌朝に仕上がった刀です。柄巻は松葉の色です。',
      '時雨': '刃文に細かな粒が散り、時雨の跡のように見えます。',
      '颯': '柄巻は青磁の色です。抜くと、風を切る短い音がします。' };
    TABLE.forEach((s) => { if (s.tier < 4 && D4[s.name]) s.desc = D4[s.name]; }); }
  const byTier = (t) => TABLE.filter((s) => s.tier === t);

  // ───────────────────────── 保存 ─────────────────────────
  const OLDF = Q.get('forgev') === '0';   // ?forgev=0：前の決まり（研ぎ ＋5 まで・1 つ +2%。docs/120 §12）
  const TOGI_MAX = OLDF ? 5 : 100, TOGI_TOT = 0.025;   // 研ぎ（docs/120 §12、オーナーの決定 2026-12-09）：＋1 ずつ上限 ＋100。威力の足しは 2.5%×√(研ぎ/100)＝＋1 で 0.25%・＋25 で 1.25%・＋100 で 2.5%。
  /* ↑ OLDF・TOGI_MAX は保存を読む（fill）より前に置く。後ろにあった時は、読むたびに fill が TDZ の例外を出し、catch で空の保存（fresh）になっていた＝再読み込みのたびに刀が消えていた（2026-12-09 の 4003966 から。docs/135 §18） */
  const fresh = () => ({ v: 1, own: { mumei: { n: 1, togi: 0, at: 0 } }, eq: 'mumei', pulls: 0, cK: 0, cJ: 0, tK: 0, tJ: 0, seen: 0, log: [] });   // cK・cJ＝国宝刀・神器刀が鍛冶に入ってから打った回数（戻らない）、tK・tJ＝選び札の枚数
  const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x), num = (x, hi) => (typeof x === 'number' && isFinite(x) && x > 0 ? Math.min(Math.floor(x), hi) : 0);
  const fill = (o) => { const r = fresh();
    if (isObj(o.own)) for (const k of Object.keys(o.own)) if (BY[k] && isObj(o.own[k])) r.own[k] = { n: Math.max(1, num(o.own[k].n, 1e6)), togi: num(o.own[k].togi, TOGI_MAX), at: num(o.own[k].at, 1e11) };   /* at は手に入れた時刻（秒、今は約 1.8e9）。前の上限 1e7 では読むたびに潰れていた */
    r.own.mumei = r.own.mumei || { n: 1, togi: 0, at: 0 };
    r.eq = typeof o.eq === 'string' && r.own[o.eq] ? o.eq : 'mumei';
    r.pulls = num(o.pulls, 1e7); for (const k of ['cK', 'cJ']) r[k] = num(o[k], 1e7); for (const k of ['tK', 'tJ']) r[k] = num(o[k], 999); r.seen = num(o.seen, 1);
    if (Array.isArray(o.log)) r.log = o.log.filter((x) => typeof x === 'string' && BY[x]).slice(-60);
    return r; };
  const okS = (o) => isObj(o) && o.v === 1;
  const read = () => { if (Q.has('fresh')) return fresh(); if (window.KZKEEP) { const o = window.KZKEEP.read(KEY, okS); return o ? fill(o) : fresh(); }   // 読めない時は最後に読めた控えから（savekeep.js、docs/155）
    try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (okS(o)) return fill(o); } catch (e) { /* 読めなくても遊べる */ } return fresh(); };
  const P = read();
  { const t = Q.get('swtry'); if (t && BY[t] && Q.get('nosave') === '1') { if (!P.own[t]) P.own[t] = { n: 1, togi: 0, at: 0 }; P.eq = t; } }   // 測る用：?swtry=<刀>&nosave=1 で、その刀を持って始める（保存しない。docs/126 §8）
  const TRY = (() => { const t = Q.get('sword'); if (!t || !BY[t]) return null; const r = { id: t, eq: P.eq, had: !!P.own[t] }; if (!r.had) P.own[t] = { n: 1, togi: 0, at: 0 }; P.eq = t; return r; })();   // 試し：?sword=<刀の id>（例 ?sword=yata）でその刀を装備して始める。保存には前の装備のまま書く（保存を汚さない）
  const save = () => { if (Q.get('nosave') === '1') return true; try { let js; if (TRY) { const eq = P.eq, own = P.own[TRY.id]; if (eq === TRY.id) P.eq = TRY.eq; if (!TRY.had) delete P.own[TRY.id]; js = JSON.stringify(P); P.eq = eq; if (own) P.own[TRY.id] = own; } else js = JSON.stringify(P); if (window.KZKEEP) window.KZKEEP.write(KEY, js); else localStorage.setItem(KEY, js); return true; } catch (e) { return false; } };

  // ───────────────────────── 威力とアビリティ（combat.js が毎回読む。装備を変えた時だけ作り直す） ─────────────────────────
  //   ＋100 でも 1 段上の刀の基の威力に届かない（段の一番強い刀×1.025 ＜ 次の段の一番弱い刀）。強さの大半は刀の基の威力とアビリティ。アビリティは研ぎで変わらない（§8 S-7）
  const TOGI_LIN = Q.get('togic') === 'lin';   // ?togic=lin：直線（＋100 で同じ 2.5%。オーナーが比べる用、C-22b）
  // 段ごとの伸び（POWV）：k＝重ね 1 段の足し、t＝研ぎ ＋100 の足し。上の段ほど大きい。最大（重ね 4・＋100）でも 1 段上の一番弱い基に届かない
  const GROW = POWV ? [{ k: 0.01, t: 0.005 }, { k: 0.025, t: 0.01 }, { k: 0.035, t: 0.015 }, { k: 0.045, t: 0.02 }, { k: 0.06, t: 0.03 }] : null;
  const togiK = (n, tier) => { const T = GROW && tier != null ? GROW[tier].t : TOGI_TOT; return OLDF ? 0.02 * n : TOGI_LIN ? T * Math.min(TOGI_MAX, n) / 100 : T * Math.sqrt(Math.min(TOGI_MAX, n) / 100); };
  const kasK = (tier) => (GROW && tier != null ? GROW[tier].k : KAS_K);
  const abVal = (s) => (s.ab === 'tama' || s.ab === 'heal' ? s.v : Math.min(s.ab === 'win' ? CAP.win : CAP.pct, s.v));
  /* 重ね（オーナー 2026-12-11、docs/01・docs/135 §19）：かぶりの 1〜4 回目は重ねが 1 段ずつ上がる（1 段で威力 +5%、4 段で +20%）。5 回目からは研ぎ（+1 ずつ、上限で玉鋼）。
     重ねは持ち数から決める（min(4, n − 1)）＝保存の形は変えない。威力の上限（CAP）は今のまま。?forgev=0（前の決まり）は重ね無し */
  const KAS_MAX = OLDF ? 0 : 4, KAS_K = 0.05, kasOf = (n) => Math.max(0, Math.min(KAS_MAX, (n || 1) - 1));
  const powOf = (s, togi, kas) => { const k = kas == null ? (P.own[s.id] ? kasOf(P.own[s.id].n) : 0) : kas; return Math.min(s.tier === 4 ? CAP.powJ : CAP.pow, Math.round(s.pow * (1 + togiK(togi || 0, s.tier) + kasK(s.tier) * k) * 1e5) / 1e5); }   // 研ぎ 1 つの伸びが丸めで消えないよう 5 桁;
  let MODS = null;
  const LAB = { cut: ['cut'], ctr: ['counter', 'counterMik', 'debana'], waza: ['back', 'kaze', 'kuzushi', 'iaigiri'] };
  // 段の特典「命 ＋1」（オーナー 2026-12-11「国宝刀以上だとアビリティにライフ+1ができるように」、docs/01）：国宝刀・神器刀を装備している間、1 ステージの挑戦につき 1 回、
  //   体力が尽きてもその場で起き上がる（体力は満たす）。刀の能力（1 振りに 1 つ）とは別の、段に付く 2 行目。?life=0 で切る（比べる用）
  //   段で数が違う（オーナー 2026-12-15「神器刀はライフ+2にして」、docs/01）：国宝刀は 1 回、神器刀は 2 回。?life2=0 で前の「どちらも 1 回」（比べる用）
  const LIFE_TIER = 3, LIFE_N = (t) => (t >= 4 && Q.get('life2') !== '0' ? 2 : t >= LIFE_TIER ? 1 : 0);
  const LIFE_T = (n) => ({ name: '命', short: '＋' + n, text: `1 ステージに ${n} 回、倒れてもその場で起き上がります。ボス戦では使えません。` }), LIFE = LIFE_T(1);   // LIFE は国宝刀の形（前からの口）。刀ごとの数は lifeInfo(id)
  const lifeOf = (s) => (s && Q.get('life') !== '0' ? LIFE_N(s.tier) : 0);
  const makeMods = () => { const s = BY[P.eq] || BY.mumei, togi = (P.own[s.id] || {}).togi || 0, v = abVal(s, togi), m = { id: s.id, tier: s.tier, pow: powOf(s, togi), win: 1, par: 1, dmg: 1, lab: {}, heal: 0, tama: 0, ab: s.ab, v, life: lifeOf(s) };   // life：段の特典「命 ＋1」（docs/01 2026-12-11。combat.js が読む）
    if (s.ab === 'win') m.win = 1 + v; else if (s.ab === 'par') m.par = 1 + v; else if (s.ab === 'guard') m.dmg = 1 - v; else if (s.ab === 'heal') m.heal = v; else if (s.ab === 'tama') m.tama = v;
    else for (const l of LAB[s.ab] || []) m.lab[l] = 1 + v;
    if (Q.get('sword') === 'off') Object.assign(m, { pow: 1, win: 1, par: 1, dmg: 1, lab: {}, heal: 0, tama: 0, life: 0 });   // 比べる用：刀の効き目を全部外す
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
  // 遊びの中の刀の見え方（docs/126）。shape＝姿（長さ・身幅・反りを刀の表 sugata から。0 で元の形）、glow＝刃の光の倍、fit＝拵え（鍔・柄頭）の光の倍。比べる道具（tools/sw126_shots.js）が書き換える
  //   suji＝残心の刃文（とどめの後の残心の間だけ、刃が地と刃に分かれて、その刀の刃文が見える。docs/126 §10。0 で出さない）
  //   zan＝ボスへのとどめの後、刃文の間に刀へ寄る（docs/126 §11。0 で寄らない）
  const LOOK = { shape: 1, glow: 1, fit: 0, suji: 1, zan: 1 };
  for (const k of Object.keys(LOOK)) if (Q.has('sw' + k) && isFinite(+Q.get('sw' + k))) LOOK[k] = +Q.get('sw' + k);   // 試す時：?swglow=12 など
  // 刃の頂点（aKind 5・手の骨）を、姿の表で作り替える：根（鍔元）から切先への軸に沿って長さ、刃の面の向きに身幅と反り。元の形は userData に取っておき、毎回そこから作る。輪郭線は同じ形を共有しているので一緒に変わる。描く回数・三角形は変わらない
  const reshape = (g, A, isBlade, uOf, sg, k) => {
    const pos = A.position; if (!pos) return; if (!g.userData.swPos) g.userData.swPos = Float32Array.from(pos.array); const O = g.userData.swPos, n = pos.count;
    const b = [0, 0, 0], t = [0, 0, 0]; let nb = 0, nt = 0;
    for (let i = 0; i < n; i++) if (isBlade(i)) { const u = uOf(i); if (u < 0.08) { b[0] += O[i * 3]; b[1] += O[i * 3 + 1]; b[2] += O[i * 3 + 2]; nb++; } else if (u > 0.92) { t[0] += O[i * 3]; t[1] += O[i * 3 + 1]; t[2] += O[i * 3 + 2]; nt++; } }
    if (!nb || !nt) return; for (let j = 0; j < 3; j++) { b[j] /= nb; t[j] /= nt; }
    const ax = [t[0] - b[0], t[1] - b[1], t[2] - b[2]], L0 = Math.hypot(ax[0], ax[1], ax[2]); if (L0 < 1e-6) return; for (let j = 0; j < 3; j++) ax[j] /= L0;
    // 身幅の向き：軸に直角な成分の、ばらつきが一番大きい向き（3×3 の共分散を冪乗法で）
    const Cv = [0, 0, 0, 0, 0, 0, 0, 0, 0], perp = (i) => { const d = [O[i * 3] - b[0], O[i * 3 + 1] - b[1], O[i * 3 + 2] - b[2]], q = d[0] * ax[0] + d[1] * ax[1] + d[2] * ax[2]; return [q, d[0] - q * ax[0], d[1] - q * ax[1], d[2] - q * ax[2]]; };
    for (let i = 0; i < n; i++) if (isBlade(i)) { const r = perp(i); for (let a = 0; a < 3; a++) for (let c2 = 0; c2 < 3; c2++) Cv[a * 3 + c2] += r[1 + a] * r[1 + c2]; }
    let w = [ax[1], -ax[0], 0.3]; for (let it = 0; it < 24; it++) { const v = [Cv[0] * w[0] + Cv[1] * w[1] + Cv[2] * w[2], Cv[3] * w[0] + Cv[4] * w[1] + Cv[5] * w[2], Cv[6] * w[0] + Cv[7] * w[1] + Cv[8] * w[2]], m = Math.hypot(v[0], v[1], v[2]) || 1; w = [v[0] / m, v[1] / m, v[2] / m]; }
    let bow = 0, nm = 0; for (let i = 0; i < n; i++) if (isBlade(i)) { const u = uOf(i); if (u > 0.4 && u < 0.6) { const r = perp(i); bow += r[1] * w[0] + r[2] * w[1] + r[3] * w[2]; nm++; } } bow = nm ? bow / nm : 0;
    const U = g.userData.swU || (g.userData.swU = new Float32Array(n)), PW = g.userData.swPw || (g.userData.swPw = new Float32Array(n)), ring = {};
    const sgn = bow < 0 ? -1 : 1, lenK = 1 + (sg.len - 1) * k, wK = 1 + (sg.w - 1) * 1.6 * k, dBow = (sgn * sg.sori * 0.03 * L0 - bow) * k;
    for (let i = 0; i < n; i++) { if (!isBlade(i)) { pos.array[i * 3] = O[i * 3]; pos.array[i * 3 + 1] = O[i * 3 + 1]; pos.array[i * 3 + 2] = O[i * 3 + 2]; continue; }
      const r = perp(i), u = Math.max(0, Math.min(1, r[0] / L0)), pw = r[1] * w[0] + r[2] * w[1] + r[3] * w[2]; U[i] = r[0] / L0; PW[i] = pw; const add = pw * (wK - 1) + dBow * Math.sin(Math.PI * Math.min(1, u * 1.04));
      for (let j = 0; j < 3; j++) pos.array[i * 3 + j] = b[j] + ax[j] * r[0] * lenK + r[1 + j] + w[j] * add; }
    // U＝鍔元 0 → 切先 1、PW＝棟 −1 → 刃 +1（反りの外側が刃。輪切りごとに、幅の中心と半分の幅で割る）。uv に書く＝shade.js の残心の刃文が読む（元の uv は取っておく）
    const uvA = A.uv; if (uvA && !g.userData.swUv) g.userData.swUv = Float32Array.from(uvA.array);
    { const ord = []; for (let i = 0; i < n; i++) if (isBlade(i)) ord.push(i); ord.sort((x, y) => U[x] - U[y]); let k = 0, last = -9; for (const i of ord) { if (U[i] - last > 0.012) k++; last = U[i]; const q = ring[k] || (ring[k] = [1e9, -1e9]); if (PW[i] < q[0]) q[0] = PW[i]; if (PW[i] > q[1]) q[1] = PW[i]; ring['i' + i] = q; } }   // 輪切り＝軸に沿った位置が近い頂点の組
    for (let i = 0; i < n; i++) { if (isBlade(i)) { const q = ring['i' + i], h = Math.max(1e-9, (q[1] - q[0]) / 2); PW[i] = Math.max(-1, Math.min(1, sgn * (PW[i] - (q[0] + q[1]) / 2) / h)); U[i] = Math.max(0, Math.min(1, U[i])); if (uvA) uvA.setXY(i, U[i], PW[i]); } else { U[i] = -1; PW[i] = 0; } }
    if (uvA) uvA.needsUpdate = true;
    pos.needsUpdate = true; };
  const paint = (c, s) => {
    if (!c || c.disposed || !s) return false; const me = gearOf(c); if (!me) return false;
    const g = me.geometry, A = g.attributes, col = A.color, kind = A.aKind, si = A.skinIndex, n = col.count;
    if (!g.userData.swOrig) g.userData.swOrig = Float32Array.from(col.array);
    const O = g.userData.swOrig, bones = me.skeleton ? me.skeleton.bones : [], H = c.vrm && c.vrm.humanoid;
    const bi = (name) => { const nd = H && H.getRawBoneNode(name); return nd ? bones.indexOf(nd) : -1; };
    const hands = new Set([bi('rightHand'), bi('leftHand')].filter((x) => x >= 0)), spine = bi('spine');
    const T = TIERS[s.tier], st = linRGB(s.look.steel), ts = linRGB(s.look.tsuba), it = linRGB(s.look.ito), sy = linRGB(s.look.saya), hc = linRGB(T.heat), isHero = c === R.swords._hero, gl = T.glow * (isHero ? LOOK.glow : 0.7), fk = isHero && s.tier >= 2 ? 1 + LOOK.fit * (s.tier - 1) : 1;
    const uv = A.uv, uv0 = g.userData.swUv, ux = (i) => (uv0 ? uv0[i * 2] : uv ? uv.getX(i) : 0); let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) if (kind.getX(i) === 5 && hands.has(si.getX(i))) { const x = ux(i); if (x < lo) lo = x; if (x > hi) hi = x; }
    for (let i = 0; i < n; i++) {
      const k = kind.getX(i), b = si.getX(i), o = [O[i * 3], O[i * 3 + 1], O[i * 3 + 2]]; let rgb = o;
      if (k === 5 && hands.has(b)) { const u = uv && hi > lo ? (ux(i) - lo) / (hi - lo) : 0.5, e = gl * (0.35 + 0.65 * u);   // 先ほど光る
        rgb = [st[0] * 1.06 + hc[0] * e, st[1] * 1.06 + hc[1] * e, st[2] * 1.06 + hc[2] * e]; }
      else if (k === 0 && hands.has(b)) rgb = lum(o[0], o[1], o[2]) < 0.12 ? it : [ts[0] * fk, ts[1] * fk, ts[2] * fk];   // 握り（暗い）＝柄巻、明るい＝鍔・柄頭
      else if (k === 0 && b === spine && c.role === 'odachi') rgb = sy;   // 大太刀の背の鞘
      col.array[i * 3] = rgb[0]; col.array[i * 3 + 1] = rgb[1]; col.array[i * 3 + 2] = rgb[2];
    }
    col.needsUpdate = true;
    if (isHero) { try { reshape(g, A, (i) => kind.getX(i) === 5 && hands.has(si.getX(i)), (i) => (uv && hi > lo ? (ux(i) - lo) / (hi - lo) : 0.5), sugata(s), LOOK.shape); } catch (e) { if (!reshape.err) { reshape.err = 1; console.error('[swords] 姿', e); } } }
    // 刀の先の点（弧・軌跡・火花の出どころ）を、姿の長さに合わせる（docs/126 §8）。刃は握りから 0.11 の所に始まり 0.74 の長さ（nagi.js）＝握り→先の 0.87 が刃
    if (isHero && c.tip && c.grip) { if (!c._tip0) { const t0 = c._tip0 = c.tip, tg = t0(new (c.root.position.constructor)()).clone(); c.tip = (out) => { t0(out); const k = c._tipK || 0; if (k) { c.grip(tg); out.x += (out.x - tg.x) * k; out.y += (out.y - tg.y) * k; out.z += (out.z - tg.z) * k; } return out; }; }
      c._tipK = (sugata(s).len - 1) * LOOK.shape * (0.74 / 0.85);
      // 斬りの弧（fx.js の軌跡）だけは、長い刀でも元の長さのまま：先を伸ばすと弧が相手の体に掛かる量が増えた（S4 の cut+10 で隠れ率 0.115 → 0.132。docs/126 §8）。短い刀では弧も短くする
      if (!c.tipArc) c.tipArc = (out) => ((c._tipK || 0) < 0 ? c.tip(out) : c._tip0(out)); }
    if (isHero) hamSet(c, 0);
    c._sw = s.id; c._swTier = s.tier; return true;
  };
  // 残心の刃文（docs/126 §10）：組の最後のとどめの後、刀を払って止めた間だけ、白く飛んだ刃を地（鋼の灰）と刃（明るい）に分け、その刀の刃文（一覧の絵と同じ式）を見せる。境の光が鍔元から切先へ 1 度浮かぶ。
  //   shade.js の刃の色を uniform で切り替えるだけ（描く物は増えない。弧や板は出さない＝隠れ率に関わらない）。白い閃きは足さない（値は 1 を越えない）。格で、地の沈み（地と刃の差）と境の光の強さが変わる。刃文の形は刀ごと
  const HAM_K = { sugu: 0, notare: 1, gunome: 2, choji: 3, midare: 4, hitatsura: 5, fuji: 6 }, HAM_T = [[0.4, 0.25], [0.34, 0.45], [0.28, 0.65], [0.23, 0.85], [0.19, 1.0]];   // 格ごと：地の明るさ・境の光の強さ
  const SUJI = { on: false, t: 0, wait: 0, n: 0, dur: 1.05, hold: 0 };
  const hamSet = (c, amt, u0) => { const o = c && c.own, s = BY[P.eq]; if (!o || !o.uHam || !s) return false; const tp = HAM_T[s.tier] || HAM_T[0], st = linRGB(s.look.steel);
    o.uHam.value.set(amt, HAM_K[s.look.hamon] || 0, (s.i || 0) * 1.37, 1.7); o.uHam2.value.set(u0 == null ? -9 : u0, 0.16, tp[0], tp[1]); o.uHamCol.value.setRGB(st[0], st[1], st[2]); return true; };
  const sujiGo = (wait, dur, boss) => { if (!LOOK.suji || !BY[P.eq]) return false; SUJI.on = true; SUJI.t = 0; SUJI.wait = wait || 0; SUJI.dur = dur || 1.05; SUJI.boss = !!boss; SUJI.n++; return true; };
  const sujiTick = (hero, dt) => { if (SUJI.hold) { hamSet(hero, SUJI.hold, SUJI.holdU); return; } if (!SUJI.on) return; if (SUJI.wait > 0) { SUJI.wait -= dt; return; } SUJI.t += dt;
    const t = SUJI.t, D = SUJI.dur, amt = LOOK.suji * Math.min(1, t / 0.14, Math.max(0, (D - t) / 0.25)), u0 = -0.2 + 1.4 * Math.min(1, Math.max(0, (t - 0.18) / 0.6));
    if (t >= D) { SUJI.on = false; hamSet(hero, 0); } else hamSet(hero, amt * amt * (3 - 2 * amt), u0); };
  // 残心の寄り（docs/126 §11 → §12 で構図を作り直し）：ボスへのとどめの後だけ、刃文が出ている間に、「手前に刃、奥に倒れるボス」の画にする。
  //   カメラは、ボス → 刃 の延長の手前・刃の少し上（ZP.phi 度の見下ろし。刃の平は上を向いているので、真横からでは平が見えない）。刃は画の下 3 分の 1 を横切り、ボスは画の中ほどに落ちる。刃の幅は等倍で 20 画素を越える。
  //   sk_heavy.js の bosscam と同じやり方（clash.js の post でカメラを置き、次のコマの pre で戻す）。bosscam は刃が抜けて 0.44 秒で返し終えるので、その後（+1.3 秒から）に継ぐ。bosscam が動いている間は置かない
  const ZC = { undo: null, n: 0, k: 0, e: -1, b: -1, geo: null };
  const ZP = { u: 0.66, span: 0.75, max: 0.66, phi: 26, ndc: 0.55, skew: 0.55, board: 1.8 };   // 刃のどこを画の中央に・画の幅に入れる刃の長さ（刀の長さ比／上限 m）・見下ろす角・刃の高さ（画の中心から下へ）・刃を斜めに見る限り
  const zanCam = () => { const Lx = sliceL(), hero = Lx && Lx.hero, cam = Lx && Lx.camera; ZC.k = 0; if (ZC.live) ZC.live--; if (!LOOK.zan || !SUJI.on || !SUJI.boss || SUJI.wait > 0 || !hero || !cam) return; if (Lx.heavy && Lx.heavy.bc) return;
    const t = SUJI.t, x = Math.max(0, Math.min(1, (t - 0.05) / 0.18, (0.92 - t) / 0.22)), k = x * x * (3 - 2 * x); if (k <= 0) return;
    const me = gearOf(hero), g = me && me.geometry, ud = g && g.userData; if (!ud || !ud.swU || !me.getVertexPosition) return;
    if (ZC.geo !== g) { ZC.geo = g; let be = 9, bb = 9; for (let i = 0; i < ud.swU.length; i++) { if (ud.swU[i] < 0) continue; const d = Math.abs(ud.swU[i] - 0.5) * 3, de = d + Math.abs(ud.swPw[i] - 1), db = d + Math.abs(ud.swPw[i] + 1); if (de < be) { be = de; ZC.e = i; } if (db < bb) { bb = db; ZC.b = i; } } }
    const V3 = hero.root.position.constructor, Q = cam.quaternion.constructor, M4 = cam.matrixWorld.constructor; hero.root.updateMatrixWorld(true);
    const eg = me.getVertexPosition(ZC.e, new V3()).applyMatrix4(me.matrixWorld), bk = me.getVertexPosition(ZC.b, new V3()).applyMatrix4(me.matrixWorld), gp = hero.grip(new V3()), tp = hero.tip(new V3());
    const D = tp.clone().sub(gp), len = D.length(); if (len < 0.2) return; D.normalize(); const B = gp.clone().lerp(tp, ZP.u), Y = new V3(0, 1, 0);
    const Dh = new V3(D.x, 0, D.z); if (Dh.lengthSq() < 1e-6) return; Dh.normalize(); const P = new V3(-Dh.z, 0, Dh.x), cw = cam.getWorldPosition(new V3()), en = Lx.enemy, ch = new V3();
    if (en && en.root && en.root.visible !== false) { en.root.getWorldPosition(ch); if (en.head) ch.lerp(en.head(new V3()), 0.6); if (en.board && en.board.getWorldPosition) { const bp = en.board.getWorldPosition(new V3()); ch.lerp(bp, Math.max(0, 1 - Math.hypot(bp.x - ch.x, bp.z - ch.z) / ZP.board) * Math.max(0, Math.min(1, (0.58 - t) / 0.25))); } ch.subVectors(B, ch); } /* 飛んだ板がボスの近くに在る間は、ボスと板の間を追う（板が画の縁で切れない）。板が離れるほど、また寄りの後半（板が地へ落ちる頃）はボスへ戻す＝板は はっきり画の外へ出る */ else ch.subVectors(cw, B);   // 奥に倒れるボス＝ボス → 刃 の延長にカメラ（ボスが居なければ今のカメラの側）
    ch.y = 0; if (ch.lengthSq() < 1e-6) ch.copy(P); ch.normalize(); if (P.dot(ch) < 0) P.negate(); { const sd = ch.dot(Dh); if (Math.abs(sd) > ZP.skew) ch.copy(P).multiplyScalar(Math.sqrt(1 - ZP.skew * ZP.skew)).addScaledVector(Dh, Math.sign(sd) * ZP.skew); }   // 刃を縦に見ない（刃は画を横切る）
    if (ZC.ch && ZC.live) ch.lerp(ZC.ch, 0.8).normalize(); ZC.ch = ch.clone(); ZC.live = 2;   // ボスが倒れながら流れるので、向きはなめらかに追う
    const th = Math.tan((cam.fov * Math.PI) / 360), dist = Math.min(len * ZP.span, ZP.max) / (2 * th * cam.aspect), ph = ZP.phi * Math.PI / 180, pt = ph - Math.atan(ZP.ndc * th);   // 刃は画の中心から ZP.ndc だけ下（＝下 3 分の 1 の中）
    const pos = B.clone().addScaledVector(ch, dist * Math.cos(ph)).addScaledVector(Y, dist * Math.sin(ph)), aim = pos.clone().addScaledVector(ch, -Math.cos(pt)).addScaledVector(Y, -Math.sin(pt));
    const qw = new Q().setFromRotationMatrix(new M4().lookAt(pos, aim, Y)), p0 = cam.position.clone(), q0 = cam.quaternion.clone(), par = cam.parent; let pl = pos;
    if (par) { par.updateWorldMatrix(true, false); pl = par.worldToLocal(pos.clone()); qw.premultiply(par.getWorldQuaternion(new Q()).invert()); }
    cam.position.lerp(pl, k); cam.quaternion.slerp(qw, k); cam.updateMatrixWorld(true); ZC.undo = () => { cam.position.copy(p0); cam.quaternion.copy(q0); }; ZC.k = k; if (k >= 1 && !ZC.full) ZC.n++; ZC.full = k >= 1;
    { const a = eg.project(cam), c = bk.project(cam), hw = (typeof innerWidth === 'number' ? innerWidth : 390) / 2, hh = (typeof innerHeight === 'number' ? innerHeight : 844) / 2; ZC.w = Math.hypot((a.x - c.x) * hw, (a.y - c.y) * hh); ZC.y = (a.y + c.y) / 2; ZC.pos = cam.getWorldPosition(new V3()); } };
  const zanHook = () => { const Lx = sliceL(), cl = Lx && Lx.clash; if (!cl || cl._swZan || !cl.pre || !cl.post) return; cl._swZan = 1; const pre0 = cl.pre, post0 = cl.post;
    cl.pre = function () { if (ZC.undo) { ZC.undo(); ZC.undo = null; } return pre0.apply(this, arguments); };
    cl.post = function () { const r = post0.apply(this, arguments); try { zanCam(); } catch (e) { if (!zanCam.err) { zanCam.err = 1; console.error('[swords] 寄り', e); } } return r; }; };

  // 毎コマ（home.js の frame に重ねる＝main.js・arms.js を触らない）：主人公と相手の刀の塗り、宝刀より上の粒、相手の刀の割り当て
  let fr = 0, Vc = null, Cc = null; const motes = { hero: 0, foe: 0 };
  const sliceL = () => window.__slice;
  const fightInfo = () => { const C = R.combat, F = C && C.FIGHTS, S = C && C.sim && C.sim(), SG = R.stages; if (!F) return null; return { F, ei: S ? S.ei : 0, stage: SG && SG.ring ? 'ring' : (SG && SG.n) || 1 }; };
  const wantFor = (key, fi) => { if (!fi) return null; let best = null; for (let i = 0; i < fi.F.length; i++) { const f = fi.F[i]; if (f.key !== key) continue; if (i >= fi.ei) { best = f; break; } best = f; } if (!best) return null;
    return forEnemy(fi.stage, best.boss ? 'boss' : best.kind, best.set); };
  const tick = () => {
    const Lx = sliceL(); if (!Lx || !Lx.hero) return; fr++;
    const hero = Lx.hero; R.swords._hero = hero;
    if (!Vc) { Vc = hero.root.position.constructor; Cc = hero.own && hero.own.uRimCol ? hero.own.uRimCol.value.constructor : null; }
    if (hero._sw !== P.eq) paint(hero, BY[P.eq]);
    zanHook(); sujiTick(hero, Math.min(0.05, (R.time && R.time.rdt) || 1 / 60));
    if (fr % 20 === 0 && Lx.enemies) { const fi = fightInfo(); for (const key of Object.keys(Lx.enemies)) { const c = Lx.enemies[key]; if (!c || c.disposed || c === hero) continue; const w = wantFor(key, fi); if (w && c._sw !== w.id) { paint(c, w); c._swWant = w.id; } } }
    // 既定で切る（docs/132 §22：剣筋は 1 振り 1 本＝fx2 の斬痕だけ。?swtrail=1 で戻す）
    // 相手の振りの残像（段の色）：振り（a.T − a.S から当たりまで）の間、刃の先と刃の中ほどの通り道を細い線で残す。
    //   新しい物は作らず、fx の「板の軌跡」（既存の 1 枚の mesh、頂点の色）を借りる＝描く回数・三角形は増えない。主人公が板の軌跡を使っている間は借りない
    //   色：侍刀＝鈍い鋼、名刀＝翠、宝刀＝金、国宝刀＝紫。白（弾きの合図の閃き）・琥珀（立ち直りの予兆）・紅（使わない）・藍（斬られた）を避ける。宝刀からは長く残す
    if (Lx.fx && Lx.fx.boardTrail && Q.get('swtrail') === '1') { const e = Lx.enemy, Cm = R.combat, Sm = Cm && Cm.sim && Cm.sim(), a = Sm && Sm.action;
      if (e && !e.disposed && e.tip && e.grip && e._sw && BY[e._sw] && a && a !== eAct && Sm.mode === 'attack' && !(Sm.E && Sm.E.yumi) && Sm.gt >= a.T - (a.S || 0.25) - 0.02 && Sm.gt < a.T) {
        eAct = a; const tier = BY[e._sw].tier, cnt = Lx.fx.count ? Lx.fx.count() : null;
        if (!(cnt && cnt.board > 0) && Vc && Cc) { const c = ETR[Math.min(tier, 3)];
          eWho.board = { localToWorld: (v) => { const g = e.grip(new Vc()), t = e.tip(new Vc()); return v.x > 0 ? v.copy(g.lerp(t, 0.5)) : v.copy(t); } };
          Lx.fx.boardTrail(eWho, new Cc(c[0], c[1], c[2]), Math.max(0, a.T - Sm.gt) + (tier >= 2 ? 0.24 : 0.06), [0.5, 0.85, 1.05, 1.2][Math.min(tier, 3)]); E_TR.n++; E_TR.last = { id: e._sw, tier, t: +Sm.gt.toFixed(2) }; } } }
    // 粒：宝刀より上。fx の粒の池（既存の描画）へ、刃の上の点から昇る光の粒を少しずつ
    const fx = Lx.fx, ride = Lx.ride; if (!fx || !fx.motes || !ride || Q.get('swmotes') === '0') return;
    if (!Cc) return;
    const dt = Math.min(0.05, (R.time && R.time.rdt) || 1 / 60);
    const emit = (c, tier, slot) => { const T = TIERS[tier]; if (!T || !T.motes || !c || c.disposed || !c.root.visible || !c.tip) return; motes[slot] += dt * T.motes * 2.2; if (motes[slot] < 1) return; motes[slot] -= 1;
      const a = c.grip(new Vc()), b = c.tip(new Vc()), u = 0.25 + Math.random() * 0.75, p = a.lerp(b, u); const rgb = linRGB(T.heat), k = tier >= 4 ? 7 : 5;
      fx.motes(ride.worldToLocal(p), 1, new Cc(rgb[0] * k, rgb[1] * k, rgb[2] * k), 0.04); };
    emit(hero, (BY[P.eq] || BY.mumei).tier, 'hero');
    const e = Lx.enemy; if (e && e._sw && BY[e._sw]) emit(e, BY[e._sw].tier, 'foe');
  };
  const ETR = [[1.3, 1.4, 1.7], [1.6, 6.4, 3.0], [9.0, 6.0, 1.2], [6.4, 2.2, 9.0]], eWho = { s: 1, board: null }, E_TR = { n: 0, last: null }; let eAct = null;
  const hook = () => { const H = R.home; if (!H || H._swHooked) return; H._swHooked = true; const f0 = H.frame; H.frame = () => { if (f0) f0(); try { tick(); } catch (e) { if (!tick.err) { tick.err = 1; console.error('[swords]', e); } } }; };
  hook();

  // ───────────────────────── 命の戻り・玉鋼の取り分（出来事から。combat.js の行を増やさない） ─────────────────────────
  if (R.bus) R.bus.on('k', (ev) => { const m = MODS || makeMods(); if (!ev) return;
    if (ev.type === 'issen' && ev.final) { let boss = false; try { const Sm = R.combat.sim(), F = R.combat.FIGHTS; boss = !!(Sm && F && F[Sm.ei] && F[Sm.ei].boss); } catch (e) { /* */ } sujiGo(boss ? 1.25 : 0.6, boss ? 1.3 : 1.4, boss); }
    if (ev.type === 'fightStart' && SUJI.on && !SUJI.boss && SUJI.wait <= 0) SUJI.dur = Math.min(SUJI.dur, SUJI.t + 0.25); else if (ev.type === 'fightStart' && SUJI.on && !SUJI.boss) SUJI.on = false;   // 次の戦いが始まったら、刃文は消す   // ボスは寄りのカメラが戻ってから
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
  // 姿（docs/123 §10）：刀ごとの反り・刃の長さ・身幅・切先の長さ・反りの中心。[反り, 長さ, 身幅, 切先, 反りの位置（大きいほど腰反り＝手元で反る）]。1 が基準
  //   段の基準：侍刀＝浅い反り・やや短い・細い／名刀＝基準／宝刀＝やや深く長い。国宝刀・神器刀は 1 振りずつ違う（下の表）。画面の絵（2D）だけに効く。手に持つ 3D の刀には効かせていない
  const SG_TIER = [[0.85, 0.95, 0.95, 0.09, 0.92], [1.0, 1.0, 1.0, 0.1, 0.92], [1.15, 1.03, 1.02, 0.11, 1.0], [1.2, 1.04, 1.05, 0.12, 0.92], [1.3, 1.06, 1.0, 0.12, 1.0]];
  const SG_ID = { suguha: [0.55, 0.95, 0.95, 0.09, 0.92], midareba: [1.1, 0.95, 1.0, 0.1, 0.85], nowaki: [0.9, 1.0, 0.9, 0.08, 0.92], hayate: [0.8, 1.04, 0.9, 0.08, 0.85], tsukikage: [1.35, 1.0, 0.95, 0.1, 1.1], karasuba: [0.7, 1.0, 1.08, 0.13, 0.92], nagi: [0.7, 1.03, 1.0, 0.1, 0.92], kagari: [1.4, 1.0, 1.08, 0.12, 0.85],
    kunikuzushi: [1.0, 1.1, 1.3, 0.15, 0.9], yamadachi: [0.8, 1.04, 1.28, 0.16, 0.92], uminari: [1.7, 1.06, 0.95, 0.1, 1.15], kikoku: [0.45, 0.96, 1.05, 0.2, 0.92], hoshiotoshi: [1.3, 1.08, 0.9, 0.08, 0.8],
    arashiyobi: [1.5, 1.0, 1.1, 0.13, 0.78], tsukihami: [2.0, 0.98, 0.9, 0.09, 1.0], hyakkigiri: [1.0, 0.9, 1.2, 0.14, 0.92], jinarashi: [0.7, 1.1, 1.35, 0.12, 0.92], yashamaru: [1.25, 1.02, 1.0, 0.18, 1.1],
    murakumo: [0.12, 1.1, 1.05, 0.14, 0.92], yata: [1.4, 1.06, 1.0, 0.1, 1.2], yasakani: [2.2, 1.0, 0.92, 0.1, 1.0] };
  // K1（docs/123 §11）：侍刀・名刀・宝刀の残りにも 1 振りずつ姿を持たせる（名から受ける感じで決めた値。実在の寸法ではない）。?k1=0 で前（段の値）
  const K1 = Q.get('k1') !== '0';
  if (K1) Object.assign(SG_ID, { mumei: [0.85, 0.94, 0.96, 0.09, 0.92], tetsugoshirae: [0.55, 0.97, 1.14, 0.1, 0.92], kurozaya: [1.0, 0.91, 0.9, 0.08, 0.95], shuzaya: [1.15, 0.98, 0.96, 0.1, 0.88], kogarashi: [1.3, 0.93, 0.88, 0.09, 1.12],
    shigure: [1.1, 1.0, 0.95, 0.1, 0.85], kagerou: [0.85, 1.04, 1.0, 0.11, 1.0], yuudachi: [1.25, 0.97, 1.02, 0.1, 0.92], yukiore: [0.7, 1.02, 1.18, 0.11, 0.92], momiji: [1.35, 0.95, 0.94, 0.12, 1.08],
    satsu: [0.9, 1.07, 0.92, 0.1, 0.85], oboro: [1.2, 1.0, 1.0, 0.1, 1.0], mio: [1.55, 1.04, 0.95, 0.1, 0.8], kasumi: [1.05, 0.98, 1.08, 0.13, 0.92] });
  //   amp＝小さい絵（一覧の行・十振り）で姿の差を読めるよう、1 からのずれを広げる：{ k：反り・身幅のずれの倍, kl：長さのずれの倍, b：反りの底上げ }
  const sugata = (s, amp) => { const a = SG_ID[s.id] || SG_TIER[s.tier] || SG_TIER[1], r = { sori: a[0], len: a[1], w: a[2], kis: a[3], pos: a[4] };
    if (amp && K1) { r.sori = Math.max(0.08, (1 + (r.sori - 1) * amp.k) * (amp.b || 1)); r.len = 1 + (r.len - 1) * (amp.kl || amp.k); r.w = 1 + (r.w - 1) * amp.k; } return r; };
  // 金具の陰影（docs/123 §9）：上から光が当たる丸い金物。上の縁が照り、下が陰り、底に返りの光
  const metalG = (ctx, col, y0, y1) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, mix(col, '#ffffff', 0.6)); g.addColorStop(0.2, mix(col, '#ffffff', 0.18)); g.addColorStop(0.5, col); g.addColorStop(0.84, mix(col, '#000000', 0.55)); g.addColorStop(1, mix(col, '#000000', 0.3)); return g; };
  function drawSword(ctx, s, x, y, len, o) {
    o = o || {}; const T = TIERS[s.tier], Lk = s.look, sil = !!o.sil, drawn = o.drawn == null ? 1 : o.drawn, seed = (s.i || 0) * 1.37;
    const sg = sugata(s, o.amp), bl = len * sg.len, sori = len * 0.035 * sg.sori, w0 = len * 0.046 * sg.w * (o.thick || 1), N = 64, k0 = 1 - sg.kis;   // thick＝小さい行で鞘と柄巻が読める太さ（docs/123 §9）
    const P0 = (u) => { const xx = x - u * bl, yb = y - sori * Math.sin(Math.PI * Math.min(1, 0.92 * Math.pow(u, 0.92 / sg.pos))) - sori * 0.6 * u; return [xx, yb]; };
    const W = (u) => w0 * (1 - 0.32 * u) * (u > k0 ? Math.sqrt(Math.max(0, 1 - Math.pow((u - k0) / sg.kis, 2))) * 0.85 + 0.15 * (1 - (u - k0) / sg.kis) : 1);
    ctx.save(); ctx.lineJoin = 'round';
    // 光（段）
    if (!sil && (o.glow || T.glow) > 0.05) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gk = o.glow != null ? o.glow : T.glow; const mid = P0(0.5), gr = ctx.createRadialGradient(mid[0], mid[1], 0, mid[0], mid[1], len * 0.62);
      gr.addColorStop(0, rgba(T.heat, 0.32 * gk)); gr.addColorStop(1, rgba(T.heat, 0)); ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(mid[0], mid[1], len * 0.62, len * 0.16, -0.05, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    // 刃
    const back = [], edge = [], ham = [], shin = []; for (let i = 0; i <= N; i++) { const u = i / N, p = P0(u), w = W(u); back.push(p); edge.push([p[0], p[1] + w]); shin.push([p[0], p[1] + w * 0.34]); ham.push([p[0], p[1] + w * (1 - clamp(hamonF(Lk.hamon, u, seed) * (u > 0.88 ? 0.75 : 1), 0.12, 0.7))]); }
    if (o.pts) { o.pts.back = back; o.pts.edge = edge; o.pts.ham = ham; o.pts.shin = shin; }   // 線の座標を呼ぶ側へ返す（鍛冶の演出で刃文に沿って光を走らせる。forge_show.js）
    const path = (A, B) => { ctx.beginPath(); ctx.moveTo(A[0][0], A[0][1]); for (const p of A) ctx.lineTo(p[0], p[1]); for (let i = B.length - 1; i >= 0; i--) ctx.lineTo(B[i][0], B[i][1]); ctx.closePath(); };
    const vis = clamp(drawn, 0, 1);   // 抜けている所：鎺から vis まで
    ctx.save(); if (vis < 1) { ctx.beginPath(); ctx.rect(x - bl * vis - 2, y - len, bl * vis + len * 2, len * 2); ctx.clip(); }
    if (sil) { path(back, edge); ctx.fillStyle = 'rgba(255,248,238,.10)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,248,238,.16)'; ctx.lineWidth = 1; ctx.stroke(); }
    else {
      const heat = clamp(o.heat || 0, 0, 1);
      path(back, edge); const g = ctx.createLinearGradient(0, y - sori - w0 * 0.1, 0, y + w0); g.addColorStop(0, mix(Lk.steel, '#1a1c24', 0.55)); g.addColorStop(0.3, mix(Lk.steel, '#2a2e38', 0.25)); g.addColorStop(0.36, Lk.steel); g.addColorStop(1, mix(Lk.steel, '#ffffff', 0.2)); ctx.fillStyle = g; ctx.fill();
      // 地鉄の肌（細い流れ）
      ctx.save(); path(back, edge); ctx.clip(); ctx.globalAlpha = 0.13; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.6; for (let k = 0; k < 9; k++) { ctx.beginPath(); for (let i = 0; i <= N; i += 2) { const u = i / N, p = P0(u), w = W(u), yy = p[1] + w * (0.38 + k * 0.035 + 0.012 * Math.sin(u * 40 + k * 2 + seed)); i ? ctx.lineTo(p[0], yy) : ctx.moveTo(p[0], yy); } ctx.stroke(); } ctx.restore();
      // 鎬地（棟と鎬筋の間）：磨いた黒い面。鎬筋の下に細い照り。長さ方向には光がたまる所と沈む所（docs/123 §9）
      path(back, shin); ctx.fillStyle = 'rgba(8,10,18,.34)'; ctx.fill();
      ctx.save(); path(back, edge); ctx.clip(); const lg = ctx.createLinearGradient(x - len, 0, x, 0); lg.addColorStop(0, 'rgba(255,255,255,.10)'); lg.addColorStop(0.22, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, 'rgba(255,255,255,.26)'); lg.addColorStop(0.72, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(0,0,0,.22)'); ctx.fillStyle = lg; ctx.fillRect(x - len - 2, y - len * 0.2, len + 4, len * 0.4); ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,.42)'; ctx.lineWidth = 0.7; ctx.beginPath(); shin.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1] + 0.9) : ctx.moveTo(p[0], p[1] + 0.9))); ctx.stroke();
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
    if (!sil) { ctx.fillStyle = metalG(ctx, tier >= 2 ? '#e6c36a' : '#c9a75a', y - 1, y + w0 * 1.02); ctx.fillRect(hx - len * 0.03, y - 1, len * 0.03, w0 * 1.02 + 1); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(hx - len * 0.03, y - 1, 0.8, w0 * 1.02 + 1); }
    ctx.fillStyle = sil ? 'rgba(255,248,238,.12)' : metalG(ctx, Lk.tsuba, y + w0 / 2 - th / 2, y + w0 / 2 + th / 2); ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(hx, y + w0 / 2 - th / 2, tw, th, 2); else ctx.rect(hx, y + w0 / 2 - th / 2, tw, th); ctx.fill();
    if (!sil) { ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(hx + 1, y + w0 / 2 - th / 2 + 2, 1.2, th - 4); if (tier >= 3) { ctx.strokeStyle = fit; ctx.lineWidth = 1; ctx.strokeRect(hx + 0.5, y + w0 / 2 - th / 2 + 0.5, tw - 1, th - 1); } }
    const tl = len * 0.3, ty = y + w0 * 0.04, tH = w0 * 1.0, tx = hx + tw;
    if (sil) { ctx.fillStyle = 'rgba(255,248,238,.10)'; ctx.fillRect(tx, ty, tl, tH); }
    else {
      ctx.save(); ctx.beginPath(); ctx.rect(tx, ty, tl, tH); ctx.clip();
      ctx.fillStyle = Lk.ito; ctx.fillRect(tx, ty, tl, tH);   // 柄巻（地の色）
      const step = tH * 1.1; ctx.fillStyle = '#efe9dc';   // 巻きの間から見える鮫皮（小さな菱）
      for (let k = 0; k < tl / step + 1; k++) { const cx = tx + k * step + step * 0.5, cy = ty + tH * 0.5, a = step * 0.2, b = tH * 0.22; ctx.beginPath(); ctx.moveTo(cx - a, cy); ctx.lineTo(cx, cy - b); ctx.lineTo(cx + a, cy); ctx.lineTo(cx, cy + b); ctx.closePath(); ctx.fill(); }
      ctx.strokeStyle = mix(Lk.ito, '#ffffff', 0.35); ctx.lineWidth = 0.7; for (let k = 0; k < tl / step + 1; k++) { const cx = tx + k * step; ctx.beginPath(); ctx.moveTo(cx, ty); ctx.lineTo(cx + step, ty + tH); ctx.moveTo(cx, ty + tH); ctx.lineTo(cx + step, ty); ctx.stroke(); }
      if (tier >= 2) { ctx.fillStyle = metalG(ctx, fit, ty + tH * 0.22, ty + tH * 0.78); ctx.beginPath(); ctx.ellipse(tx + tl * 0.46, ty + tH * 0.5, tH * 0.55, tH * 0.28, 0, 0, Math.PI * 2); ctx.fill(); }   // 目貫
      { const cg = ctx.createLinearGradient(0, ty, 0, ty + tH); cg.addColorStop(0, 'rgba(0,0,0,.42)'); cg.addColorStop(0.2, 'rgba(255,255,255,.16)'); cg.addColorStop(0.42, 'rgba(0,0,0,0)'); cg.addColorStop(0.7, 'rgba(0,0,0,.18)'); cg.addColorStop(1, 'rgba(0,0,0,.58)'); ctx.fillStyle = cg; ctx.fillRect(tx, ty, tl, tH); }   // 柄の丸み（上に照り、下に陰）
      ctx.restore();
      ctx.fillStyle = metalG(ctx, fit, ty - 1, ty + tH + 1); ctx.fillRect(tx, ty - 1, len * 0.022, tH + 2);   // 縁
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(tx + tl - len * 0.026, ty - 1.5, len * 0.03, tH + 3, 2); else ctx.rect(tx + tl - len * 0.026, ty - 1.5, len * 0.03, tH + 3); ctx.fill();   // 頭
      if (tier >= 3) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(tx + tl - len * 0.022, ty, 1, tH); } }
    }
    // 鞘：抜いている途中（drawn < 1）は、鯉口が鎺から切先の方へ滑って離れていく
    if (vis < 1) { ctx.globalAlpha *= vis > 0.9 ? (1 - vis) / 0.1 : 1; drawSaya(ctx, s, x - bl * vis, y, bl, sil, P0, W, w0, x, true); }
    ctx.restore();
  }
  // 鞘（koi＝鯉口の x。そこから左へ刃の長さ＋少し）。P0・W は刀の線（無ければ同じ式で作る）
  function drawSaya(ctx, s, koi, y, len, sil, P0, W, w0, x0, own) {
    const Lk = s.look; x0 = x0 == null ? koi : x0; w0 = w0 || len * 0.046;
    if (!P0) { const sg = sugata(s), sori = len * 0.035 * sg.sori; w0 *= sg.w; len *= sg.len; P0 = (u) => [x0 - u * len, y - sori * Math.sin(Math.PI * Math.min(1, 0.92 * Math.pow(u, 0.92 / sg.pos))) - sori * 0.6 * u]; W = (u) => w0 * (1 - 0.32 * u); } void own;
    const sh = clamp((x0 - koi) / len, 0, 1), dy = P0(sh)[1] - P0(0)[1], sp = [], sp2 = [], L1 = len * 1.04; for (let i = 0; i <= 40; i++) { const xx = koi - L1 * i / 40, us = clamp((koi - xx) / len, 0, 1), p = P0(us), w = W(Math.min(us, 0.85)) + w0 * 0.26; sp.push([xx, p[1] + dy - w0 * 0.16]); sp2.push([xx, p[1] + dy + w]); }   // 鞘は自分の反りを保ったまま滑る（抜けた分だけ刃の線に沿って下がる）
    ctx.beginPath(); ctx.moveTo(sp[0][0], sp[0][1]); for (const p of sp) ctx.lineTo(p[0], p[1]); const e = sp2[40], b = sp[40]; ctx.quadraticCurveTo(b[0] - w0 * 0.9, (b[1] + e[1]) / 2, e[0], e[1]); for (let i = 40; i >= 0; i--) ctx.lineTo(sp2[i][0], sp2[i][1]); ctx.closePath();
    ctx.fillStyle = sil ? 'rgba(255,248,238,.1)' : Lk.saya; ctx.fill();
    if (!sil) { const tier = s.tier, fit = fitOf(s);
      ctx.save(); ctx.strokeStyle = 'rgba(255,248,238,.28)'; ctx.lineWidth = 0.8; ctx.stroke(); ctx.clip();
      { const H = sp2[10][1] - sp[10][1], strip = (v, wd, col) => { ctx.strokeStyle = col; ctx.lineWidth = Math.max(0.5, H * wd); ctx.beginPath(); for (let i = 0; i <= 40; i++) { const yy = sp[i][1] + (sp2[i][1] - sp[i][1]) * v; i ? ctx.lineTo(sp[i][0], yy) : ctx.moveTo(sp[i][0], yy); } ctx.stroke(); };
        const along = (a) => { const g = ctx.createLinearGradient(koi, 0, koi - L1, 0); g.addColorStop(0, `rgba(255,255,255,${(a * 0.35).toFixed(3)})`); g.addColorStop(0.16, `rgba(255,255,255,${a.toFixed(3)})`); g.addColorStop(0.55, `rgba(255,255,255,${(a * 0.6).toFixed(3)})`); g.addColorStop(1, `rgba(255,255,255,${(a * 0.12).toFixed(3)})`); return g; };
        for (let k = 0; k < 5; k++) strip(0.62 + k * 0.09, 0.2, 'rgba(0,0,0,.14)');   // 下の陰（丸みに沿って深くなる）
        strip(0.03, 0.12, 'rgba(0,0,0,.3)');   // 上の縁の陰
        const gl = [0.1, 0.3, 0.36, 0.42, 0.46][tier];
        if (tier === 0) { strip(0.26, 0.3, along(gl)); ctx.fillStyle = 'rgba(0,0,0,.22)'; for (let k = 0; k < 90; k++) { const i0 = Math.floor(((k * 0.618) % 1) * 40), yy = sp[i0][1] + (sp2[i0][1] - sp[i0][1]) * ((k * 0.377) % 1); ctx.fillRect(sp[i0][0] - ((k * 3.7) % 6), yy, 0.9, 0.9); } }   // 侍刀：艶消し（石目）。照りは広く鈍い
        else { strip(0.25, 0.26, along(gl * 0.5)); strip(0.22, 0.09, along(gl + 0.3)); if (tier >= 2) strip(0.4, 0.04, along(0.16)); }   // 呂色：細く鋭い照り。上の段は二本目の映り
        strip(0.96, 0.07, rgba(mix(Lk.saya, '#ffffff', 0.5), 0.3)); }   // 底の返りの光
      const band = (i0, wd) => { const a = sp[i0], b = sp2[i0]; ctx.fillRect(a[0] - wd, a[1] - 1, wd, b[1] - a[1] + 2); };
      if (tier >= 2) { ctx.fillStyle = metalG(ctx, fit, sp[14][1], sp2[14][1]); band(14, 2.4); ctx.fillStyle = metalG(ctx, fit, sp[26][1], sp2[26][1]); band(26, 2.4); }   // 金の帯
      if (Lk.mon) drawMon(ctx, Lk, sp, sp2, w0, len, fit);
      else if (tier >= 3) { ctx.fillStyle = fit; for (let k = 0; k < 18 + 10 * (tier - 3); k++) { const i0 = 3 + Math.floor(((k * 0.618) % 1) * 34), a = sp[i0], b = sp2[i0], yy = a[1] + (b[1] - a[1]) * (0.25 + 0.5 * ((k * 0.37) % 1)); ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.arc(a[0] - ((k * 3.1) % 5), yy, 0.7 + (k % 3) * 0.35, 0, Math.PI * 2); ctx.fill(); } ctx.globalAlpha = 1; }   // 蒔絵の金の粒
      ctx.restore();
      const k0 = sp[0], k1 = sp2[0]; ctx.fillStyle = metalG(ctx, fit, k0[1], k1[1]); ctx.fillRect(k0[0] - Math.max(4, w0 * 0.5), k0[1], Math.max(4, w0 * 0.5), k1[1] - k0[1]);   // 鯉口
      if (tier >= 1) { const e0 = sp[40], e1 = sp2[40], c0 = sp[36]; ctx.save(); ctx.beginPath(); ctx.moveTo(c0[0], c0[1]); ctx.lineTo(e0[0], e0[1]); ctx.quadraticCurveTo(e0[0] - w0 * 0.9, (e0[1] + e1[1]) / 2, e1[0], e1[1]); ctx.lineTo(sp2[36][0], sp2[36][1]); ctx.closePath(); ctx.fillStyle = metalG(ctx, fit, e0[1], e1[1]); ctx.fill(); ctx.restore(); }   // 鐺
      const kr = sp[8], kr2 = sp2[8]; ctx.fillStyle = mix(Lk.ito, '#000000', 0.1); ctx.fillRect(kr[0] - 6, kr2[1] - 1, 6, 3);   // 栗形
      const so = Lk.sageo || Lk.ito; ctx.strokeStyle = so; ctx.lineWidth = Lk.sageo ? 1.7 : 1.3; ctx.beginPath(); ctx.moveTo(kr[0] - 3, kr2[1] + 1); ctx.bezierCurveTo(kr[0] - len * 0.04, kr2[1] + w0 * 1.6, kr[0] - len * 0.1, kr2[1] + w0 * 1.2, kr[0] - len * 0.16, kr2[1] + w0 * 0.5); ctx.stroke();   // 下緒
      if (tier >= 3) { ctx.fillStyle = so; ctx.beginPath(); ctx.ellipse(kr[0] - len * 0.16, kr2[1] + w0 * 0.5, Lk.sageo ? 2 : 1.6, Lk.sageo ? 3.2 : 2.6, 0.6, 0, Math.PI * 2); ctx.fill(); } }
  }
  // 国宝刀の蒔絵（鞘の上。sp＝上の縁、sp2＝下の縁。i＝0 が鯉口、40 が鐺）。小さな絵（高さ 6px ほど）でも読めるよう、太く大きく
  function drawMon(ctx, Lk, sp, sp2, w0, len, fit) {
    const at = (t, v) => { const f = t * 40, i = Math.max(0, Math.min(39, Math.floor(f))), r = f - i, a = sp[i], b = sp[i + 1], c = sp2[i], d = sp2[i + 1]; const tx = a[0] + (b[0] - a[0]) * r, ty = a[1] + (b[1] - a[1]) * r, bx = c[0] + (d[0] - c[0]) * r, by = c[1] + (d[1] - c[1]) * r; return [tx + (bx - tx) * v, ty + (by - ty) * v]; };
    const H = Math.max(2, sp2[20][1] - sp[20][1]), U = Math.abs(sp[0][0] - sp[40][0]) / 40;   // 鞘の高さ、1 刻みの幅
    const line = (pts, col, lw) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); };
    const star = (c, r, col) => { ctx.fillStyle = col; ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.42 : r; k ? ctx.lineTo(c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr) : ctx.moveTo(c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); };
    ctx.save();
    switch (Lk.mon) {
      case 'ware': {   // 國崩し：金の地に黒い割れ（城門の割れ）。太い幹と枝
        const P = []; for (let k = 0; k <= 9; k++) P.push(at(0.1 + k * 0.088, k % 2 ? 0.22 : 0.8)); line(P, '#1a1008', Math.max(1.1, H * 0.16));
        line([at(0.28, 0.5), at(0.33, 0.05)], '#1a1008', Math.max(0.8, H * 0.1)); line([at(0.55, 0.5), at(0.6, 0.98)], '#1a1008', Math.max(0.8, H * 0.1)); line([at(0.78, 0.4), at(0.84, 0.02)], '#1a1008', Math.max(0.8, H * 0.1)); break; }
      case 'yama': {   // 山断ち：銀の山並み（大小の三角が重なる）
        ctx.fillStyle = '#d4d8de'; ctx.beginPath(); const b0 = at(0.12, 1.02); ctx.moveTo(b0[0], b0[1]); for (let k = 0; k < 7; k++) { const t0 = 0.12 + k * 0.12, pk = at(t0 + 0.06, k % 2 ? 0.4 : 0.08), bt = at(t0 + 0.12, 1.02); ctx.lineTo(pk[0], pk[1]); ctx.lineTo(bt[0], bt[1]); } ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff'; for (let k = 0; k < 7; k += 2) { const t0 = 0.12 + k * 0.12, pk = at(t0 + 0.06, 0.08), l = at(t0 + 0.035, 0.32), r = at(t0 + 0.085, 0.32); ctx.beginPath(); ctx.moveTo(pk[0], pk[1]); ctx.lineTo(l[0], l[1]); ctx.lineTo(r[0], r[1]); ctx.closePath(); ctx.fill(); } break; }
      case 'nami': {   // 海鳴り：白い波が 2 本うねる
        for (const [v, ph, al] of [[0.36, 0, 0.95], [0.7, 1.6, 0.6]]) { const P = []; for (let k = 0; k <= 60; k++) { const t = 0.08 + k / 60 * 0.86; const q = at(t, v); P.push([q[0], q[1] + Math.sin(t * 40 + ph) * H * 0.17]); } ctx.globalAlpha = al; line(P, '#f2f8fa', Math.max(1, H * 0.13)); } ctx.globalAlpha = 1; break; }
      case 'oni': {   // 鬼哭：灰の地に朱の鬼の目（つり上がった二つ）と、黒い涙の筋
        for (const t of [0.2, 0.62]) { for (const dv of [-1, 1]) { const c = at(t + dv * 0.04, 0.45), rx = Math.max(2.2, H * 0.36), ry = Math.max(1.1, H * 0.17); ctx.fillStyle = '#1a0c0c'; ctx.beginPath(); ctx.ellipse(c[0], c[1], rx * 1.2, ry * 1.45, dv * 0.42, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ff4a1e'; ctx.beginPath(); ctx.ellipse(c[0], c[1], rx, ry, dv * 0.42, 0, Math.PI * 2); ctx.fill(); }
          line([at(t + 0.05, 0.62), at(t + 0.09, 0.95)], 'rgba(26,12,12,.85)', Math.max(0.7, H * 0.08)); } break; }
      case 'hoshi': {   // 星落とし：銀の星と流れ星
        for (const [t, v, r] of [[0.16, 0.35, 0.36], [0.3, 0.7, 0.26], [0.44, 0.3, 0.3], [0.7, 0.62, 0.34], [0.86, 0.32, 0.24]]) star(at(t, v), Math.max(1.6, H * r), '#e8ecff');
        const g0 = at(0.5, 0.25), g1 = at(0.64, 0.85); const gr = ctx.createLinearGradient(g0[0], g0[1], g1[0], g1[1]); gr.addColorStop(0, 'rgba(232,236,255,0)'); gr.addColorStop(1, 'rgba(232,236,255,1)'); line([g0, g1], gr, Math.max(0.9, H * 0.1)); star(g1, Math.max(1.4, H * 0.22), '#ffffff'); break; }
      case 'arashi': {   // 嵐呼び：金の稲妻が 3 本
        for (const t of [0.2, 0.48, 0.76]) line([at(t, 0.02), at(t + 0.05, 0.4), at(t - 0.01, 0.5), at(t + 0.06, 0.98)], fit, Math.max(1, H * 0.15)); break; }
      case 'tsuki': {   // 月喰み：黒の地に、大きな欠けた月を一つ
        const c = at(0.5, 0.5), r = H * 0.5; ctx.fillStyle = '#ece0a4'; ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = Lk.saya; ctx.beginPath(); ctx.arc(c[0] - r * 0.5, c[1] - r * 0.18, r * 0.86, 0, Math.PI * 2); ctx.fill(); break; }
      case 'hyakki': {   // 百鬼斬り：金の粒で埋め尽くす（百）
        ctx.fillStyle = fit; for (let k = 0; k < 100; k++) { const q = at(0.05 + ((k * 0.618) % 1) * 0.9, 0.12 + ((k * 0.377) % 1) * 0.76); ctx.globalAlpha = 0.6 + 0.4 * ((k * 0.29) % 1); ctx.beginPath(); ctx.arc(q[0], q[1], Math.max(0.5, H * (0.06 + 0.06 * ((k * 0.53) % 1))), 0, Math.PI * 2); ctx.fill(); } ctx.globalAlpha = 1; break; }
      case 'jinari': {   // 地鳴らし：赤土の地に、明るい地層の横線 2 本と、縦に走る黒い地割れ（國崩しのジグザグと形を分ける）
        ctx.globalAlpha = 0.75; for (const v of [0.3, 0.7]) line(Array.from({ length: 30 }, (_, k) => at(0.06 + k * 0.03, v + 0.03 * Math.sin(k * 1.1 + v * 9))), '#e0a070', Math.max(0.7, H * 0.08)); ctx.globalAlpha = 1;
        for (const t of [0.16, 0.3, 0.46, 0.6, 0.76, 0.9]) line([at(t, -0.02), at(t + 0.012, 0.35), at(t - 0.01, 0.62), at(t + 0.008, 1.02)], '#1e0e06', Math.max(1, H * 0.15)); break; }
      case 'yasha': {   // 夜叉丸：臙脂の地に金の炎（下から立ち上がる）
        ctx.fillStyle = fit; for (let k = 0; k < 6; k++) { const t = 0.14 + k * 0.14, b0 = at(t - 0.035, 1.02), b1 = at(t + 0.035, 1.02), tip = at(t + 0.03, 0.04 + 0.1 * (k % 2)), m0 = at(t - 0.04, 0.5), m1 = at(t + 0.05, 0.45);
          ctx.beginPath(); ctx.moveTo(b0[0], b0[1]); ctx.quadraticCurveTo(m0[0], m0[1], tip[0], tip[1]); ctx.quadraticCurveTo(m1[0], m1[1], b1[0], b1[1]); ctx.closePath(); ctx.fill(); } break; }
    }
    ctx.restore(); void U;
  }
  // 鍔の正面（詳細の小窓）
  function drawTsuba(ctx, s, cx, cy, r, o) {
    o = o || {}; const Lk = s.look, sh = Lk.tsubaS; ctx.save(); ctx.translate(cx, cy);
    const shape = () => { ctx.beginPath(); if (sh === 'kaku') { const k = r * 0.86; ctx.moveTo(-k, -k + 6); ctx.quadraticCurveTo(-k, -k, -k + 6, -k); ctx.lineTo(k - 6, -k); ctx.quadraticCurveTo(k, -k, k, -k + 6); ctx.lineTo(k, k - 6); ctx.quadraticCurveTo(k, k, k - 6, k); ctx.lineTo(-k + 6, k); ctx.quadraticCurveTo(-k, k, -k, k - 6); ctx.closePath(); }
      else if (sh === 'mokko' || sh === 'aoi') { const n = 4; for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2, rr = r * (sh === 'aoi' ? 0.84 + 0.16 * Math.abs(Math.cos(a * n / 2)) : 0.86 + 0.14 * Math.pow(Math.abs(Math.cos(a * n / 2)), 0.5)); i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.92) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.92); } ctx.closePath(); }
      else if (sh === 'hakkaku') { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8; i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); }
      else if (sh === 'nami') { for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2, rr = r * (0.9 + 0.08 * Math.sin(a * 9 + 0.6 * Math.sin(a * 9))); i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); }
      else if (sh === 'hoshi') { for (let i = 0; i <= 100; i++) { const a = i / 100 * Math.PI * 2 - Math.PI / 2, rr = r * (0.78 + 0.22 * Math.pow(Math.abs(Math.cos(a * 2.5)), 3)); i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); }
      else if (sh === 'tate') ctx.ellipse(0, 0, r * 0.78, r, 0, 0, Math.PI * 2);
      else if (sh === 'tsuki') { ctx.arc(0, 0, r, 0.9, Math.PI * 2 - 0.9); ctx.arc(r * 0.95, 0, r * 0.62, Math.PI + 1.2, Math.PI - 1.2, true); ctx.closePath(); }
      else if (sh === 'ware') { const k = r * 0.86; ctx.moveTo(-k, -k + 6); ctx.quadraticCurveTo(-k, -k, -k + 6, -k); ctx.lineTo(k * 0.1, -k); ctx.lineTo(k * 0.3, -k * 0.55); ctx.lineTo(k * 0.05, -k * 0.3); ctx.lineTo(k * 0.35, -k); ctx.lineTo(k - 6, -k); ctx.quadraticCurveTo(k, -k, k, -k + 6); ctx.lineTo(k, k - 6); ctx.quadraticCurveTo(k, k, k - 6, k); ctx.lineTo(-k + 6, k); ctx.quadraticCurveTo(-k, k, -k, k - 6); ctx.closePath(); }
      else if (sh === 'kiku') { for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2, rr = r * (0.9 + 0.1 * Math.abs(Math.sin(a * 8))); i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); }
      else ctx.arc(0, 0, r, 0, Math.PI * 2); };
    shape(); const g = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r * 1.1); g.addColorStop(0, mix(Lk.tsuba, '#ffffff', 0.35)); g.addColorStop(1, mix(Lk.tsuba, '#000000', 0.35)); ctx.fillStyle = o.sil ? 'rgba(255,248,238,.1)' : g; ctx.fill();
    ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.12, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();   // 中心の穴（茎の通る所）
    const n = Lk.sukashi || 0; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.4, d = r * 0.6; ctx.beginPath(); if (n >= 6) ctx.ellipse(Math.cos(a) * d, Math.sin(a) * d, r * 0.09, r * 0.17, a, 0, Math.PI * 2); else { ctx.moveTo(Math.cos(a - 0.35) * d * 0.75, Math.sin(a - 0.35) * d * 0.75); ctx.quadraticCurveTo(Math.cos(a) * d * 1.35, Math.sin(a) * d * 1.35, Math.cos(a + 0.35) * d * 0.75, Math.sin(a + 0.35) * d * 0.75); ctx.quadraticCurveTo(Math.cos(a) * d * 0.95, Math.sin(a) * d * 0.95, Math.cos(a - 0.35) * d * 0.75, Math.sin(a - 0.35) * d * 0.75); } ctx.fill(); }
    ctx.globalCompositeOperation = 'source-atop';
    if (!o.sil) { const sd = ctx.createLinearGradient(-r, -r, r, r); sd.addColorStop(0, 'rgba(255,255,255,.2)'); sd.addColorStop(0.45, 'rgba(255,255,255,0)'); sd.addColorStop(1, 'rgba(0,0,0,.5)'); ctx.fillStyle = sd; ctx.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);   // 面の陰（左上から光）
      ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = Math.max(1, r * 0.07); ctx.beginPath(); ctx.ellipse(0, 0, r * 0.25, r * 0.46, 0, 0, Math.PI * 2); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.25, r * 0.46, 0, Math.PI * 0.9, Math.PI * 1.7); ctx.stroke();   // 切羽台
      ctx.save(); shape(); ctx.clip(); ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = Math.max(2, r * 0.2); shape(); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = Math.max(1, r * 0.06); shape(); ctx.stroke(); ctx.restore(); }   // 耳（縁の盛り上がり）
    ctx.globalCompositeOperation = 'source-over'; shape(); ctx.strokeStyle = o.sil ? 'rgba(255,248,238,.2)' : 'rgba(255,248,238,.3)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
  }

  // ───────────────────────── 口 ─────────────────────────
  const W = R.swords = {
    TIERS, TABLE, AB, BY, KEY, CAP,
    get: (id) => BY[id] || null,
    eqId: () => P.eq,   // 今の装備の id（fx2 の神器刀の属性の層が読む）
    tierOf: (id) => (BY[id] ? TIERS[BY[id].tier] : null),
    owned: () => TABLE.filter((s) => P.own[s.id]).map((s) => ({ id: s.id, tier: s.tier, name: s.name, n: P.own[s.id].n, togi: P.own[s.id].togi, kasane: kasOf(P.own[s.id].n) })),
    LOOK, zanOn: () => ZC.k > 0 || ZC.live > 0, suji: (w) => sujiGo(w || 0), sujiState: () => ({ on: SUJI.on, t: +SUJI.t.toFixed(2), n: SUJI.n, zan: ZC.n, zanK: +ZC.k.toFixed(2), zanW: +(ZC.w || 0).toFixed(1), zanY: +(ZC.y || 0).toFixed(2), zanPos: ZC.pos ? [ZC.pos.x, ZC.pos.y, ZC.pos.z] : null }), zanP: ZP, hamHold: (k, u0) => { SUJI.hold = k || 0; SUJI.holdU = u0; if (!k) { const Lx = sliceL(); if (Lx && Lx.hero) hamSet(Lx.hero, 0); } },   // hamHold＝撮る用：刃文を出したままにする
    TOGI_MAX, togiPct: (n) => togiK(n || 0) * 100,   // 研ぎの威力の足し（%）
    // 威力の表示（オーナー 2026-12-10、docs/01）：倍率 × 500 の絶対値。足し算のずらしはしない（600 は本当に 500 の 1.2 倍）。遊びの値（倍率）は変えない。togi を省くと今の研ぎ
    POWK: 500, powNum: (id, togi, kas) => Math.round((BY[id] ? powOf(BY[id], togi == null ? W.togi(id) : togi, kas) : 1) * 500),
    KAS_MAX, KAS_K, kasKOf: (id) => kasK(BY[id] ? BY[id].tier : 0), togiTotOf: (id) => togiK(TOGI_MAX, BY[id] ? BY[id].tier : 0),   // 段ごとの伸び（重ね 1 段・研ぎ ＋100 の足し）
    kas: (id) => (P.own[id] ? kasOf(P.own[id].n) : 0),
    /* 重ねの段の灯り（4 つ）：刀の詳細・主人公の画面・鍛冶の結果で同じ形。灯った数＝重ね。文字だけにしない */
    kasHTML: (k, o = {}) => KAS_MAX ? `<span class="kas${o.cls ? ' ' + o.cls : ''}" role="img" aria-label="重ね ${k}／${KAS_MAX}">${Array.from({ length: KAS_MAX }, (_, i) => `<i class="${i < k ? 'on' : ''}"></i>`).join('')}</span>` : '',
    has: (id) => !!P.own[id], togi: (id) => (P.own[id] ? P.own[id].togi : 0), count: (id) => (P.own[id] ? P.own[id].n : 0),
    equipped: () => BY[P.eq] || BY.mumei,
    equip: (id) => { if (!BY[id] || !P.own[id]) return false; P.eq = id; makeMods(); save(); const Lx = sliceL(); if (Lx && Lx.hero) paint(Lx.hero, BY[id]); if (R.bus) R.bus.emit('sword:equip', { id }); return true; },
    forEnemy, mods: () => MODS || makeMods(),
    LIFE, LIFE_TIER, lifeOf: (id) => lifeOf(BY[id]), lifeInfo: (id) => { const n = lifeOf(BY[id]); return n ? LIFE_T(n) : null; },   // 段の特典「命 ＋N」の回数（0・1・2）と、その字（主人公の画面・刀の詳細が読む）
    power: (id) => (BY[id] ? powOf(BY[id], W.togi(id)) : 1), powAt: (id, togi) => (BY[id] ? powOf(BY[id], togi || 0) : 1), abValue: (id) => (BY[id] ? abVal(BY[id], W.togi(id)) : 0), abShort: (id) => { const s = BY[id]; return s ? SHORT[s.ab](abVal(s)) : ''; }, abText: (id, togi) => { const s = BY[id]; if (!s) return ''; return AB[s.ab].text(abVal(s, togi == null ? W.togi(id) : togi)); },
    // 鍛冶から：持ち物に足す。被り＝研ぎ +1（上限 +5）。上限を越えた分は玉鋼に戻す（量は forge.js の REFUND）
    add: (id, refund) => { const s = BY[id]; if (!s) return null; const o = P.own[id]; let r;
      if (!o) { P.own[id] = { n: 1, togi: 0, at: Date.now() / 1000 | 0 }; r = { id, isNew: true, togi: 0, refund: 0 }; }
      else { o.n++; const k = kasOf(o.n); if (o.n - 1 <= KAS_MAX) r = { id, isNew: false, up: 'kas', kasane: k, togi: o.togi, refund: 0 };   /* かぶりの 1〜4 回目：重ねが 1 段上がる */
        else if (o.togi < TOGI_MAX) { o.togi++; r = { id, isNew: false, up: 'togi', kasane: k, togi: o.togi, refund: 0 }; } else r = { id, isNew: false, up: 'cap', kasane: k, togi: TOGI_MAX, refund: refund ? refund(s) : 0 }; }
      P.log.push(id); if (P.log.length > 60) P.log.shift(); if (id === P.eq) makeMods(); if (!r.isNew && !r.refund && R.bus) R.bus.emit('sword:togi', { id, togi: r.togi, kasane: r.kasane }); return r; },   // 研ぎが上がった（主人公の画面の札が描き直す）
    state: () => P, save,
    reset: () => { const f = fresh(); for (const k of Object.keys(P)) delete P[k]; Object.assign(P, f); makeMods(); save(); },
    paint, drawSword, drawSaya, drawTsuba, sugata, hamonF, mix, rgba,
    eTrail: () => E_TR,
    stat: () => ({ eq: P.eq, own: Object.keys(P.own).length, hero: sliceL() && sliceL().hero ? sliceL().hero._sw : null, enemies: sliceL() && sliceL().enemies ? Object.fromEntries(Object.entries(sliceL().enemies).map(([k, c]) => [k, c && c._sw])) : null, mods: W.mods() }),
  };
  makeMods();
})();
