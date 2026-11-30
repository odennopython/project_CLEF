// world.js：「環」の街（3区画＝昼の住宅街／夕の高架下／夜の終点前）。担当A。道は -z へ延び、世界が +z へ流れる（主人公は原点に固定）。
// 1区画（40m）を「面・線・落ち影・光のにじみ」の数回の描画にまとめる。色・陰・発光は頂点に持ち、絵（標識・貼り紙・落書き・窓・ひび）は1枚の台帳テクスチャから引く。
(() => {
  const R = window.RIDE, T = THREE, G = R.gfx, W = R.world, U = R.util;
  const CH = 40, NB = 5, NCH = 7, SIDECAM = R.query.get('cam') === 'side', ZWRAP = (SIDECAM ? 5.5 : 2.5) * 40 /* v002：区画は前寄り（中心 z=-180…+100）。追走カメラは道の先（-z）を見る。?cam=side は後ろ（+z）を見るので v001 と同じ後ろ寄り（中心 z=-60…+220）へ戻す＝後方の街の端（240m）が霧（216m で最大）の向こうになる */, RW = 4.4, SW = 6.8, CURB = 0.14, HC = CH / 2;
  const FONT = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Yu Gothic","IPAGothic",sans-serif';
  const hc = {}; const rgb8 = (hex) => hc[hex] || (hc[hex] = (() => { const c = new T.Color(hex); return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)]; })());
  const mixHex = (a, b, t) => { const A = rgb8(a), B = rgb8(b); return '#' + [0, 1, 2].map((i) => Math.round(A[i] + (B[i] - A[i]) * t).toString(16).padStart(2, '0')).join(''); };
  const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];

  // ════ 絵の台帳（キャンバスに一度だけ描く） ════
  const AW = 2048, AH = 2592 /* 妥協返済 D2：夜のネオン看板9面のぶん 2304→2592。 v002：壁画3面とアーチの看板のぶん（使った高さは W.atlasEnd） */, AT = {};
  const OPQ_ITEMS = /^(white$|w_|store|door$|shutter$|s_|b_|konbini$|v_|n_|mural_|arch$|nv_|nb_)/;   // 全面が不透明な絵（窓・戸・看板・自販機）。これを貼った面は discard なしの材質で描く。ここに無い絵（標識・落書き・ひび・貼り紙…）は切り抜き扱い
  function buildAtlas() {
    const cv = document.createElement('canvas'); cv.width = AW; cv.height = AH; const c = cv.getContext('2d'); let sx = 0, sy = 0, sh = 0; const GUT = 8;
    const item = (name, w, h, fn) => {
      if (sx + w + GUT > AW) { sx = 0; sy += sh + GUT; sh = 0; } const x = sx + GUT / 2, y = sy + GUT / 2; sx += w + GUT; sh = Math.max(sh, h);
      c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); fn(c, w, h, U.rng(name.length * 131 + w)); c.restore();
      AT[name] = [x / AW, 1 - (y + h) / AH, (x + w) / AW, 1 - y / AH, w / h]; if (OPQ_ITEMS.test(name)) AT[name].opq = true;
    };
    const txt = (s, x, y, px, col, o) => { o = o || {}; c.font = `${o.w || 900} ${px}px ${FONT}`; c.textAlign = o.al || 'center'; c.textBaseline = 'middle'; if (o.stroke) { c.lineWidth = o.sw || px * 0.14; c.strokeStyle = o.stroke; c.lineJoin = 'round'; c.strokeText(s, x, y); } c.fillStyle = col; c.fillText(s, x, y); };
    const wear = (w, h, r, n, big) => { c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { c.beginPath(); c.ellipse(r() * w, r() * h, 1 + r() * big, 1 + r() * big * 0.6, r() * 3, 0, 7); c.fill(); } c.globalCompositeOperation = 'source-over'; };
    const blobPath = (cx, cy, rx, ry, r, n, jit) => { c.beginPath(); for (let i = 0; i <= n; i++) { const a = (i % n) / n * 6.2832, k = 1 + (hash(i % n + rx) - 0.5) * jit; const x = cx + Math.cos(a) * rx * k, y = cy + Math.sin(a) * ry * k; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); };
    const hash = (n) => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5; return s - Math.floor(s); };
    item('white', 24, 24, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); });
    // 標識『止まるな』：黄の逆三角（現実の「止まれ」の裏返し）
    item('tomaruna', 224, 200, (c, w, h) => { c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(4, 6); c.lineTo(w - 4, 6); c.lineTo(w / 2, h - 4); c.closePath(); c.fill(); c.fillStyle = '#2a3fb0'; c.beginPath(); c.moveTo(22, 17); c.lineTo(w - 22, 17); c.lineTo(w / 2, h - 26); c.closePath(); c.fill(); txt('止まるな', w / 2, 58, 40, '#ffffff'); txt('KEEP', w / 2, 100, 20, '#ffffff'); txt('MOVING', w / 2, 122, 15, '#ffffff'); });   // v002：信号黄は遊びの信号専用（標識は藍と白）
    item('jokou', 200, 200, (c, w, h) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(100, 100, 98, 0, 7); c.fill(); c.fillStyle = '#2a3fb0'; c.beginPath(); c.arc(100, 100, 86, 0, 7); c.fill(); txt('徐行', 100, 76, 54, '#fff'); txt('禁止', 100, 132, 54, '#ffffff'); });
    // 路面の文字（縦に長い。擦れている）
    const roadText = (name, s) => item(name, 200, 560, (c, w, h, r) => { c.save(); c.scale(1, 2.0); for (let i = 0; i < s.length; i++) txt(s[i], w / 2, 36 + i * 69, 62, '#fff'); c.restore(); wear(w, h, r, 520, 7); });
    roadText('rd_tomaruna', '止まるな'); roadText('rd_jokou', '徐行禁止');
    // 行方不明の運び屋の貼り紙
    [['p1', '#f4ecd8', 0], ['p2', '#e9eef4', 1], ['p3', '#f6e3d0', 2]].forEach(([n, bg, k]) => item('poster_' + n, 168, 232, (c, w, h, r) => {
      c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1c4a'; c.fillRect(0, 0, w, 40); txt('さがしています', w / 2, 21, 19, '#fff0c8');
      c.fillStyle = '#c9cfe0'; c.fillRect(34, 52, 100, 100); c.fillStyle = '#3a3f78'; c.beginPath(); c.arc(84, 94, 24, 0, 7); c.fill(); c.beginPath(); c.ellipse(84, 152, 40, 30, 0, 3.14, 6.29); c.fill();
      if (k === 0) { c.fillStyle = '#ffd21f'; c.fillRect(58, 118, 54, 10); } if (k === 1) { c.fillStyle = '#3a3f78'; c.beginPath(); c.moveTo(62, 78); c.lineTo(66, 58); c.lineTo(78, 74); c.fill(); c.beginPath(); c.moveTo(106, 78); c.lineTo(102, 58); c.lineTo(90, 74); c.fill(); } if (k === 2) { c.strokeStyle = '#f4ecd8'; c.lineWidth = 4; c.beginPath(); c.arc(74, 92, 8, 0, 7); c.stroke(); c.beginPath(); c.arc(95, 92, 8, 0, 7); c.stroke(); }
      txt(['運び屋　十七', '運び屋　無風', '運び屋　二十'][k], w / 2, 172, 17, '#1b1c4a'); txt('止まった日から', w / 2, 194, 13, '#1b1c4a', { w: 600 }); txt('帰っていません', w / 2, 212, 13, '#1b1c4a', { w: 600 });
      c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.moveTo(w, h); c.lineTo(w - 26 - r() * 20, h); c.lineTo(w, h - 30 - r() * 20); c.fill(); c.beginPath(); c.moveTo(0, 0); c.lineTo(14, 0); c.lineTo(0, 12); c.fill(); c.globalCompositeOperation = 'source-over';
    }));
    // クルーの落書き（スプレー）
    const spray = (col, r, w, h) => { c.fillStyle = col; for (let i = 0; i < 16; i++) { const x = 30 + r() * (w - 60); c.fillRect(x, h * 0.55 + r() * 30, 3 + r() * 3, 20 + r() * 60); } };
    item('g_teisoku', 256, 256, (c, w, h, r) => { c.strokeStyle = '#ff6f61'; c.lineWidth = 22; c.beginPath(); c.arc(128, 116, 82, 0.4, 6.6); c.stroke(); c.lineWidth = 12; c.beginPath(); c.moveTo(128, 116); c.lineTo(176, 76); c.stroke(); c.fillStyle = '#ff6f61'; c.beginPath(); c.arc(128, 116, 14, 0, 7); c.fill(); for (let i = 0; i < 7; i++) { const a = 3.4 + i * 0.42; c.fillRect(128 + Math.cos(a) * 58 - 4, 116 + Math.sin(a) * 58 - 4, 8, 8); } spray('#ff6f61', r, w, h); txt('定速', 128, 226, 34, '#ff6f61', { stroke: '#fff', sw: 3 }); });
    item('g_nekoashi', 256, 256, (c, w, h, r) => { c.fillStyle = '#19b5a5'; c.beginPath(); c.moveTo(48, 150); c.lineTo(52, 40); c.lineTo(104, 84); c.lineTo(152, 84); c.lineTo(204, 40); c.lineTo(208, 150); c.quadraticCurveTo(128, 232, 48, 150); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(96, 130, 17, 9, -0.3, 0, 7); c.fill(); c.beginPath(); c.ellipse(160, 130, 17, 9, 0.3, 0, 7); c.fill(); c.fillStyle = '#1b1c4a'; c.fillRect(93, 121, 6, 18); c.fillRect(157, 121, 6, 18); spray('#19b5a5', r, w, h); txt('猫足', 128, 226, 34, '#19b5a5', { stroke: '#fff', sw: 3 }); });
    item('g_renjaku', 256, 256, (c, w, h, r) => { c.strokeStyle = '#b6e62e'; c.lineWidth = 18; c.beginPath(); c.arc(84, 108, 44, 0, 7); c.stroke(); c.beginPath(); c.arc(172, 108, 44, 0, 7); c.stroke(); c.beginPath(); c.moveTo(10, 100); c.lineTo(40, 104); c.moveTo(216, 104); c.lineTo(250, 100); c.stroke(); c.fillStyle = '#b6e62e'; c.fillRect(72, 96, 30, 8); c.fillRect(160, 96, 30, 8); spray('#b6e62e', r, w, h); txt('連雀', 128, 226, 34, '#b6e62e', { stroke: '#fff', sw: 3 }); });
    item('g_tag', 320, 128, (c, w, h, r) => { c.strokeStyle = '#ff8fc0'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(14, 90); for (let i = 0; i < 9; i++) c.quadraticCurveTo(30 + i * 32, 10 + r() * 100, 46 + i * 32, 40 + r() * 60); c.stroke(); txt('止まるな', 170, 64, 46, '#fff', { stroke: '#1b1c4a', sw: 8 }); });
    // 止まった時計
    item('clock', 176, 176, (c, w, h) => { c.fillStyle = '#2c2f66'; c.beginPath(); c.arc(88, 88, 86, 0, 7); c.fill(); c.fillStyle = '#fbf7ea'; c.beginPath(); c.arc(88, 88, 74, 0, 7); c.fill(); c.fillStyle = '#1b1c4a'; for (let i = 0; i < 12; i++) { c.save(); c.translate(88, 88); c.rotate(i * 0.5236); c.fillRect(-3, -70, 6, i % 3 ? 10 : 18); c.restore(); } c.strokeStyle = '#1b1c4a'; c.lineCap = 'round'; c.lineWidth = 9; c.beginPath(); c.moveTo(88, 88); c.lineTo(88 + 34, 88 + 22); c.stroke(); c.lineWidth = 6; c.beginPath(); c.moveTo(88, 88); c.lineTo(88 - 12, 88 - 58); c.stroke(); c.fillStyle = '#2f6bff'; c.beginPath(); c.arc(88, 88, 8, 0, 7); c.fill(); });
    // 窓（灰の濃淡で描く。昼は頂点色で空色に、夜は発光色で暖かく染まる）
    const win = (name, fn) => item(name, 128, 160, (c, w, h, r) => { c.fillStyle = '#8d8d8d'; c.fillRect(0, 0, w, h); c.fillStyle = '#ececec'; c.fillRect(9, 9, w - 18, h - 18); let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(60,60,60,0.3)'); c.fillStyle = g; c.fillRect(9, 9, w - 18, h - 18); fn(c, w, h, r); c.fillStyle = '#8d8d8d'; c.fillRect(0, h - 12, w, 12); c.fillStyle = '#b5b5b5'; c.fillRect(0, h - 14, w, 4); });
    const refl = (w, h) => { c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.moveTo(20, h - 20); c.lineTo(62, 12); c.lineTo(80, 12); c.lineTo(38, h - 20); c.fill(); c.beginPath(); c.moveTo(52, h - 20); c.lineTo(92, 12); c.lineTo(98, 12); c.lineTo(58, h - 20); c.fill(); };
    const mull = (w, h, v) => { c.fillStyle = '#8d8d8d'; c.fillRect(w / 2 - 3, 9, 6, h - 18); if (v) c.fillRect(9, h * 0.42, w - 18, 5); };
    win('w_plain', (c, w, h) => { refl(w, h); mull(w, h); });
    win('w_grid', (c, w, h) => { refl(w, h); mull(w, h, 1); });
    win('w_curtain', (c, w, h) => { c.fillStyle = '#fafafa'; c.fillRect(9, 9, w * 0.5, h - 18); c.strokeStyle = '#c9c9c9'; c.lineWidth = 2; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(16 + i * 9, 9); c.lineTo(14 + i * 9, h - 12); c.stroke(); } mull(w, h); });
    win('w_blind', (c, w, h) => { c.fillStyle = '#d9d9d9'; c.fillRect(9, 9, w - 18, h * 0.7); c.fillStyle = '#a8a8a8'; for (let y = 14; y < h * 0.72; y += 9) c.fillRect(9, y, w - 18, 3); });
    win('w_dark', (c, w, h) => { c.fillStyle = '#5a5a5a'; c.fillRect(9, 9, w - 18, h - 18); c.fillStyle = '#3c3c3c'; c.fillRect(74, 100, 26, 34); c.beginPath(); c.arc(87, 86, 22, 0, 7); c.fill(); c.beginPath(); c.arc(74, 98, 12, 0, 7); c.fill(); mull(w, h); });
    win('w_cat', (c, w, h) => { refl(w, h); c.fillStyle = '#2e2e2e'; c.beginPath(); c.ellipse(64, 128, 26, 22, 0, 0, 7); c.fill(); c.beginPath(); c.arc(78, 100, 14, 0, 7); c.fill(); c.beginPath(); c.moveTo(66, 96); c.lineTo(68, 78); c.lineTo(78, 90); c.fill(); c.beginPath(); c.moveTo(90, 96); c.lineTo(89, 78); c.lineTo(80, 90); c.fill(); c.fillStyle = '#ffffff'; c.fillRect(72, 98, 4, 3); c.fillRect(81, 98, 4, 3); });
    win('w_frost', (c, w, h) => { c.fillStyle = '#dedede'; c.fillRect(9, 9, w - 18, h - 18); c.fillStyle = '#9a9a9a'; for (let x = 22; x < w - 12; x += 16) c.fillRect(x, 9, 4, h - 18); });
    win('w_shut', (c, w, h) => { c.fillStyle = '#b9b9b9'; c.fillRect(9, 9, w - 18, h - 18); c.fillStyle = '#9c9c9c'; for (let y = 12; y < h - 14; y += 8) c.fillRect(9, y, w - 18, 2); });
    item('w_wide', 256, 160, (c, w, h) => { c.fillStyle = '#8d8d8d'; c.fillRect(0, 0, w, h); c.fillStyle = '#ececec'; c.fillRect(8, 8, w - 16, h - 16); c.fillStyle = '#fafafa'; c.fillRect(8, 8, 70, h - 16); c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.moveTo(120, h - 10); c.lineTo(190, 8); c.lineTo(216, 8); c.lineTo(146, h - 10); c.fill(); c.fillStyle = '#8d8d8d'; c.fillRect(w / 2 - 3, 8, 6, h - 16); c.fillRect(w * 0.25, 8, 4, h - 16); c.fillRect(w * 0.75, 8, 4, h - 16); });
    // 店のガラス（中が見える：棚・人影・貼り紙）
    for (let k = 0; k < 2; k++) item('store' + k, 384, 192, (c, w, h, r) => { c.fillStyle = '#8d8d8d'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2f2f2'; c.fillRect(8, 8, w - 16, h - 16); c.fillStyle = '#dcdcdc'; c.fillRect(8, h * 0.55, w - 16, h * 0.45 - 8);
      for (let row = 0; row < (k ? 3 : 2); row++) { const y = 26 + row * 46; c.fillStyle = '#9a9a9a'; c.fillRect(20, y + 30, w - 40, 5); for (let x = 24; x < w - 30; x += 12 + r() * 10) { const hh = 14 + r() * 16; c.fillStyle = ['#b0b0b0', '#7c7c7c', '#c9c9c9', '#666', '#fff'][Math.floor(r() * 5)]; c.fillRect(x, y + 30 - hh, 8 + r() * 6, hh); } }
      c.fillStyle = '#4a4a4a'; const px = k ? 250 : 120; c.beginPath(); c.arc(px, 92, 15, 0, 7); c.fill(); c.fillRect(px - 17, 106, 34, 80); c.fillStyle = '#fff'; c.fillRect(30, 120, 44, 56); c.fillStyle = '#777'; c.fillRect(36, 128, 32, 6); c.fillRect(36, 140, 32, 6); c.fillStyle = '#8d8d8d'; c.fillRect(w / 2 - 4, 8, 8, h - 16); c.fillRect(8, h - 30, w - 16, 5); c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.moveTo(210, h - 10); c.lineTo(300, 8); c.lineTo(330, 8); c.lineTo(240, h - 10); c.fill(); });
    item('door', 128, 224, (c, w, h) => { c.fillStyle = '#7d7d7d'; c.fillRect(0, 0, w, h); c.fillStyle = '#c9c9c9'; c.fillRect(10, 10, w - 20, h - 10); c.fillStyle = '#efefef'; c.fillRect(24, 26, 30, 100); c.fillStyle = '#6a6a6a'; c.fillRect(92, 120, 14, 6); c.fillStyle = '#9f9f9f'; c.fillRect(22, 150, 84, 4); c.fillRect(22, 190, 84, 4); });
    item('shutter', 256, 208, (c, w, h, r) => { c.fillStyle = '#cfcfcf'; c.fillRect(0, 0, w, h); c.fillStyle = '#a9a9a9'; for (let y = 6; y < h; y += 13) c.fillRect(0, y, w, 3); c.fillStyle = '#8b8b8b'; c.fillRect(0, h - 12, w, 12); });
    // 店の看板
    [['s_sake', '酒', '#1b1c4a', '#fbf7ea'], ['s_yu', 'ゆ', '#2a6fb5', '#ffffff'], ['s_men', '麺', '#d0442e', '#fff4d6'], ['s_kusuri', '薬', '#19a56b', '#ffffff'], ['s_hon', '本', '#7a4fb0', '#fff4d6'], ['s_wa', '環', '#2f6bff', '#ffffff']].forEach(([n, s, bg, fg]) => item(n, 128, 128, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = fg; c.lineWidth = 5; c.strokeRect(9, 9, w - 18, h - 18); txt(s, w / 2, h / 2 + 4, 84, fg); }));
    [['b_tabako', 'たばこ・塩', '#fbf7ea', '#c8382c'], ['b_laundry', 'コインランドリー', '#2f7fd0', '#ffffff'], ['b_riyou', '理容　ひととき', '#ffffff', '#2a3fb0'], ['b_shuten', '終点　→', '#1b1c4a', '#fff0c8'], ['b_kanjou', '環状線　高架下', '#3c5a4e', '#f4ecd8'], ['b_yasai', '青果　まるわ', '#3fb866', '#ffffff']].forEach(([n, s, bg, fg]) => item(n, 384, 96, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.fillRect(0, h - 10, w, 10); txt(s, w / 2, h / 2 - 3, s.length > 6 ? 40 : 52, fg); }));
    item('konbini', 512, 80, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#19b5a5'; c.fillRect(0, 0, w, 20); c.fillStyle = '#ff8fc0'; c.fillRect(0, 20, w, 9); c.fillStyle = '#2a3fb0'; c.fillRect(0, h - 14, w, 14); txt('ワ・マート　24', w / 2, 49, 34, '#2a3fb0'); });
    // 自販機の正面
    [['v_white', '#f7f7f7', '#2f6bff'], ['v_red', '#f8eef2', '#ff5fa2'], ['v_blue', '#eaf0fa', '#19b5a5']].forEach(([n, body, acc]) => item(n, 144, 256, (c, w, h, r) => { c.fillStyle = body; c.fillRect(0, 0, w, h); c.fillStyle = '#eef6ff'; c.fillRect(10, 12, w - 20, 132); const cols = ['#e2483d', '#2f7fd0', '#3aa86b', '#ff8fc0', '#7a4fb0', '#f4f4f4', '#1b1c4a', '#ff8a3c']; for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) { c.fillStyle = cols[Math.floor(r() * 8)]; c.fillRect(15 + i * 20, 18 + row * 42, 14, 28); c.fillStyle = '#ffffff'; c.fillRect(15 + i * 20, 48 + row * 42, 14, 5); } c.fillStyle = acc; c.fillRect(10, 152, w - 20, 26); c.fillStyle = '#1b1c4a'; c.fillRect(22, 196, w - 44, 26); c.fillStyle = '#8f8f8f'; c.fillRect(w - 34, 156, 16, 18); c.fillStyle = acc; c.fillRect(0, h - 30, w, 30); }));
    // 路面の描き込み：ひび（墨線）、補修の跡、油じみ、水たまりの形、チョーク、マンホール
    for (let k = 0; k < 3; k++) item('crack' + k, 256, 256, (c, w, h, r) => { c.strokeStyle = '#fff'; c.lineCap = 'round'; const br = (x, y, a, len, wd, d) => { c.lineWidth = wd; c.beginPath(); c.moveTo(x, y); let n = 0; while (len > 0 && n++ < 40) { a += (r() - 0.5) * 0.9; const st = 8 + r() * 14; x += Math.cos(a) * st; y += Math.sin(a) * st; c.lineTo(x, y); len -= st; if (d < 3 && r() < 0.22) { c.stroke(); br(x, y, a + (r() < 0.5 ? 1 : -1) * (0.5 + r() * 0.7), len * 0.6, Math.max(1.2, wd * 0.7), d + 1); c.lineWidth = wd; c.beginPath(); c.moveTo(x, y); } } c.stroke(); }; br(20 + r() * 40, 30 + r() * 60, 0.3 + r() * 0.5, 250, 2.6, 0); br(128, 128, r() * 6, 120, 2, 1); });
    for (let k = 0; k < 2; k++) item('tar' + k, 160, 160, (c, w, h) => { c.fillStyle = '#fff'; if (k) { c.beginPath(); c.moveTo(12, 20); c.lineTo(140, 10); c.lineTo(150, 130); c.lineTo(96, 150); c.lineTo(16, 140); c.closePath(); c.fill(); } else { blobPath(80, 80, 66, 56, 0, 9, 0.35); c.fill(); } });
    item('oil', 160, 160, (c, w, h, r) => { c.fillStyle = '#fff'; blobPath(80, 80, 52, 40, 0, 11, 0.5); c.fill(); for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(20 + r() * 120, 20 + r() * 120, 3 + r() * 9, 0, 7); c.fill(); } });
    item('puddle', 256, 160, (c, w, h) => { c.fillStyle = '#fff'; blobPath(128, 80, 112, 62, 3, 13, 0.3); c.fill(); c.globalCompositeOperation = 'destination-out'; blobPath(180, 60, 22, 12, 5, 7, 0.4); c.fill(); c.globalCompositeOperation = 'source-over'; });
    item('chalk', 256, 256, (c, w, h, r) => { c.strokeStyle = '#fff'; c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < 4; i++) c.strokeRect(96, 14 + i * 44, 56, 44); c.strokeRect(40, 190, 56, 44); c.strokeRect(152, 190, 56, 44); c.beginPath(); c.moveTo(20, 60); c.lineTo(70, 30); c.lineTo(58, 56); c.moveTo(70, 30); c.lineTo(44, 28); c.stroke(); c.beginPath(); c.arc(206, 70, 26, 0, 7); c.stroke(); c.beginPath(); c.moveTo(196, 62); c.lineTo(198, 66); c.moveTo(214, 62); c.lineTo(216, 66); c.stroke(); c.beginPath(); c.arc(206, 72, 12, 0.3, 2.8); c.stroke(); wear(w, h, r, 260, 4); });
    item('manhole', 128, 128, (c, w, h) => { c.fillStyle = '#9a9a9a'; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.fillStyle = '#6f6f6f'; c.beginPath(); c.arc(64, 64, 54, 0, 7); c.fill(); c.strokeStyle = '#9a9a9a'; c.lineWidth = 5; for (let i = 1; i < 4; i++) { c.beginPath(); c.arc(64, 64, i * 14, 0, 7); c.stroke(); } for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(64, 64); c.lineTo(64 + Math.cos(i * 0.785) * 52, 64 + Math.sin(i * 0.785) * 52); c.stroke(); } });
    // 壁の汚れ（雨だれ）、日焼け、貼り札
    for (let k = 0; k < 2; k++) item('drip' + k, 160, 256, (c, w, h, r) => { c.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { const x = 10 + r() * 140, len = 60 + r() * 190, wd = 4 + r() * 12; c.beginPath(); c.moveTo(x - wd, 0); c.lineTo(x + wd, 0); c.lineTo(x + wd * 0.3, len); c.lineTo(x - wd * 0.2, len * 0.9); c.closePath(); c.fill(); } c.fillRect(0, 0, w, 10); });
    item('stickers', 160, 160, (c, w, h, r) => { const cols = ['#ff8fc0', '#ff6f61', '#19b5a5', '#b6e62e', '#ffffff', '#2a3fb0']; for (let i = 0; i < 9; i++) { c.save(); c.translate(26 + (i % 3) * 54, 26 + Math.floor(i / 3) * 54); c.rotate((r() - 0.5) * 0.8); c.fillStyle = cols[i % 6]; if (i % 2) { c.beginPath(); c.arc(0, 0, 20, 0, 7); c.fill(); } else c.fillRect(-22, -14, 44, 28); c.fillStyle = '#1b1c4a'; c.fillRect(-10, -3, 20, 6); c.restore(); } });
    item('fumikiri', 192, 192, (c, w, h) => { c.save(); c.translate(96, 96); for (const a of [0.6, -0.6]) { c.save(); c.rotate(a); c.fillStyle = '#fff0c8'; c.fillRect(-92, -15, 184, 30); c.fillStyle = '#1b1c4a'; for (let i = -3; i < 4; i++) { c.beginPath(); c.moveTo(i * 28 - 8, -15); c.lineTo(i * 28 + 8, -15); c.lineTo(i * 28 - 4, 15); c.lineTo(i * 28 - 20, 15); c.fill(); } c.restore(); } c.restore(); });
    item('blocks', 256, 128, (c, w, h) => { c.strokeStyle = '#fff'; c.lineWidth = 3; for (let y = 0; y <= h; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); for (let x = (y / 32) % 2 ? 32 : 0; x <= w; x += 64) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 32); c.stroke(); } } });
    [['n_koori', '氷', '#ffffff', '#2f7fd0'], ['n_uri', '大売出し', '#2f6bff', '#ffffff'], ['n_tomaruna', '止まるな', '#2a3fb0', '#ffffff']].forEach(([n, s, bg, fg]) => item(n, 80, 288, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.fillRect(0, 0, w, 14); c.fillRect(0, h - 14, w, 14); const px = s.length > 1 ? 54 : 70; for (let i = 0; i < s.length; i++) txt(s[i], w / 2, s.length > 1 ? 52 + i * 62 : h / 2, px, fg); }));
    item('leaves', 128, 128, (c, w, h, r) => { c.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { c.save(); c.translate(10 + r() * 108, 10 + r() * 108); c.rotate(r() * 6); c.beginPath(); c.ellipse(0, 0, 7, 3, 0, 0, 7); c.fill(); c.restore(); } });
    // v002（COL）：壁画（区画に1〜2面。信号黄と、その区画の敵の色は使わない）と、商店街のアーチの看板
    item('mural_day', 448, 256, (c, w, h, r) => { c.fillStyle = '#2f6bff'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff8fc0'; c.beginPath(); c.arc(338, 92, 64, 0, 7); c.fill(); c.fillStyle = '#fff0c8'; c.beginPath(); c.arc(338, 92, 40, 0, 7); c.fill();
      const wave = (y0, amp, col, ph) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 8) c.lineTo(x, y0 + Math.sin(x * 0.034 + ph) * amp + Math.sin(x * 0.011 + ph * 2) * amp * 0.6); c.lineTo(w, h); c.closePath(); c.fill(); }; wave(160, 20, '#19c9b4', 0.4); wave(196, 14, '#ffffff', 2.1); wave(224, 10, '#3fc46a', 4.0);
      c.strokeStyle = '#ffffff'; c.lineWidth = 6; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(30 + r() * 250, 110 + r() * 60 - i * 6, 8 + r() * 16, 0, 7); c.stroke(); } txt('ソーダ', 128, 62, 70, '#ffffff', { stroke: '#22235c', sw: 9 }); });
    item('mural_dusk', 448, 256, (c, w, h, r) => { c.fillStyle = '#6a5cff'; c.fillRect(0, 0, w, h); c.fillStyle = '#5b3d9c'; for (let i = -4; i < 12; i++) { c.beginPath(); c.moveTo(i * 60, h); c.lineTo(i * 60 + 26, h); c.lineTo(i * 60 + 150, 0); c.lineTo(i * 60 + 124, 0); c.fill(); }
      const kaki = (x, y, rr) => { c.fillStyle = '#22235c'; c.beginPath(); c.ellipse(x, y, rr + 5, rr * 0.9 + 5, 0, 0, 7); c.fill(); c.fillStyle = '#ff7a3a'; c.beginPath(); c.ellipse(x, y, rr, rr * 0.9, 0, 0, 7); c.fill(); c.fillStyle = '#ffb07a'; c.beginPath(); c.ellipse(x - rr * 0.35, y - rr * 0.3, rr * 0.3, rr * 0.2, -0.5, 0, 7); c.fill(); c.fillStyle = '#b6f03c'; for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(x + Math.cos(k * 1.57 + 0.4) * rr * 0.3, y - rr * 0.82 + Math.sin(k * 1.57 + 0.4) * rr * 0.12, rr * 0.3, rr * 0.13, k * 0.8, 0, 7); c.fill(); } };
      kaki(96, 150, 62); kaki(190, 178, 46); c.fillStyle = '#22235c'; for (let pass = 0; pass < 2; pass++) { let n = 0; for (let row = 0; row < 5; row++) for (let i = 0; i < 5 - row; i++) { const x = 300 + i * 30 + row * 15, y = 70 + row * 27; c.fillStyle = pass ? (n++ % 3 ? '#ff3d8a' : '#ff7ab0') : '#22235c'; c.beginPath(); c.arc(x, y, pass ? 14 : 18, 0, 7); c.fill(); } }
      c.fillStyle = '#b6f03c'; c.beginPath(); c.ellipse(356, 42, 34, 14, -0.3, 0, 7); c.fill(); txt('柿とぶどう', 150, 52, 44, '#ffffff', { stroke: '#22235c', sw: 8 }); });
    item('mural_night', 448, 256, (c, w, h, r) => { c.fillStyle = '#1b1d54'; c.fillRect(0, 0, w, h); c.lineCap = 'round'; c.lineJoin = 'round'; const neon = (col, fn) => { c.strokeStyle = col; c.globalAlpha = 0.35; c.lineWidth = 16; fn(); c.stroke(); c.globalAlpha = 1; c.lineWidth = 7; fn(); c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = 2; fn(); c.stroke(); };
      neon('#ff3fa4', () => { c.beginPath(); c.arc(110, 128, 78, 0.5, 6.0); }); neon('#2fe6ff', () => { c.beginPath(); c.moveTo(210, 210); for (let i = 0; i < 6; i++) c.lineTo(240 + i * 34, i % 2 ? 210 : 160); });
      neon('#8a5cff', () => { c.beginPath(); c.moveTo(300, 40); c.lineTo(420, 40); c.lineTo(360, 130); c.closePath(); }); neon('#3dff9a', () => { c.beginPath(); c.moveTo(70, 128); c.lineTo(150, 128); c.moveTo(126, 104); c.lineTo(150, 128); c.lineTo(126, 152); });
      txt('KEEP MOVING', 320, 232, 26, '#eaf6ff'); });
    item('arch', 512, 96, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#22235c'; c.fillRect(0, 0, w, 7); c.fillRect(0, h - 7, w, 7); txt('わっか通り商店街', w / 2, h / 2 + 2, 50, '#22235c'); for (const x of [26, w - 26]) { c.beginPath(); c.arc(x, h / 2, 13, 0, 7); c.fill(); } });
    // 妥協返済 D2（COL）：夜の看板（発光）。nv_＝縦の袖看板（道へ突き出す。80×288）、nb_＝屋上の大看板（384×288）。管のネオン（藍の地）と、内照式の箱（色の地）を半々。信号黄（色相 40〜56°）は使わない
    { const NV = '#0d0e30', nglow = (col, lw, fn) => { c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col; c.globalAlpha = 0.3; c.lineWidth = lw * 2.6; fn(); c.globalAlpha = 1; c.lineWidth = lw; fn(); c.strokeStyle = '#ffffff'; c.lineWidth = Math.max(1.2, lw * 0.3); fn(); c.globalAlpha = 1; };
      const ntxt = (ch, x, y, px, col, box) => { c.font = `900 ${px}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (box) { c.strokeStyle = box; c.lineWidth = px * 0.16; c.strokeText(ch, x, y); c.fillStyle = col; c.fillText(ch, x, y); return; } c.strokeStyle = col; c.globalAlpha = 0.32; c.lineWidth = px * 0.26; c.strokeText(ch, x, y); c.globalAlpha = 1; c.fillStyle = col; c.fillText(ch, x, y); c.strokeStyle = '#ffffff'; c.globalAlpha = 0.55; c.lineWidth = 1.2; c.strokeText(ch, x, y); c.globalAlpha = 1; };
      const rrect = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath(); };
      // 縦の袖看板：[名前, 字, 地, 字の色, 縁の色, 箱か]
      [['nv_karaoke', 'カラオケ', NV, '#2fe6ff', '#ff3fa4', 0], ['nv_izakaya', '居酒屋', '#ff4a36', '#fff4e0', '#3a0a1e', 1], ['nv_sauna', 'サウナ', '#06283a', '#3dff9a', '#3dff9a', 0], ['nv_snack', 'スナック', '#ff3fa4', '#ffffff', '#4a0a3a', 1], ['nv_jan', '麻雀', '#12d8c8', '#0d0e30', '#eafcff', 1], ['nv_hotel', 'ホテル', '#1c0e40', '#ff5fb8', '#8a5cff', 0]].forEach(([n, str, bg, fg, ed, box]) => item(n, 80, 288, (c, w, h) => {
        c.fillStyle = bg; c.fillRect(0, 0, w, h); if (box) { c.fillStyle = ed; c.fillRect(0, 0, w, 10); c.fillRect(0, h - 10, w, 10); c.fillStyle = 'rgba(255,255,255,0.16)'; c.fillRect(0, 10, w, 26); } else nglow(ed, 5, () => { rrect(7, 7, w - 14, h - 14, 12); c.stroke(); });
        const px = str.length > 3 ? 54 : 62, step = (h - 44) / str.length; for (let i = 0; i < str.length; i++) { const ch = str[i] === 'ー' ? '｜' : str[i]; ntxt(ch, w / 2, 24 + step * (i + 0.5), px, fg, box ? ed : null); } }));
      item('nb_yoko', 384, 288, (c, w, h) => { c.fillStyle = NV; c.fillRect(0, 0, w, h); nglow('#ff3fa4', 6, () => { rrect(10, 10, w - 20, h - 20, 22); c.stroke(); }); nglow('#ff7a2e', 7, () => { c.beginPath(); c.arc(70, 92, 38, 0, 6.2832); c.stroke(); }); nglow('#2fe6ff', 5, () => { c.beginPath(); c.arc(70, 92, 20, 0.6, 5.4); c.stroke(); });
        ntxt('わっか', 236, 86, 84, '#ff3fa4'); ntxt('横', 130, 198, 92, '#2fe6ff'); ntxt('丁', 236, 198, 92, '#2fe6ff'); nglow('#3dff9a', 5, () => { c.beginPath(); c.moveTo(292, 198); c.lineTo(348, 198); c.moveTo(328, 176); c.lineTo(350, 198); c.lineTo(328, 220); c.stroke(); }); });
      item('nb_men', 384, 288, (c, w, h) => { c.fillStyle = '#ff5a2a'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff2f6a'; c.fillRect(0, h - 84, w, 84); c.fillStyle = '#fff4e0'; c.fillRect(0, h - 90, w, 8); c.fillStyle = '#3a0a1e'; c.fillRect(0, 0, w, 12); c.fillRect(0, h - 12, w, 12);
        ntxt('麺', 104, 108, 168, '#fff4e0', '#3a0a1e'); ntxt('終', 248, 76, 84, '#fff4e0', '#3a0a1e'); ntxt('点', 324, 76, 84, '#fff4e0', '#3a0a1e'); ntxt('軒', 286, 150, 70, '#3a0a1e', '#ff5a2a'); ['ら', 'ー', 'め', 'ん'].forEach((ch, i) => ntxt(ch, 66 + i * 84, h - 46, 54, '#ffffff', '#3a0a1e')); });
      item('nb_go', 384, 288, (c, w, h) => { c.fillStyle = '#071c3c'; c.fillRect(0, 0, w, h); c.fillStyle = '#10e0c8'; c.fillRect(0, 0, w, 66); ['K', 'E', 'E', 'P', '', 'M', 'O', 'V', 'I', 'N', 'G'].forEach((ch, i) => { if (ch) ntxt(ch, 26 + i * 33, 34, 40, '#071c3c', '#eafcff'); });
        ntxt('止', 62, 168, 104, '#3dff9a'); ntxt('ま', 150, 168, 104, '#3dff9a'); ntxt('る', 238, 168, 104, '#3dff9a'); ntxt('な', 326, 168, 104, '#3dff9a'); nglow('#ff3fa4', 6, () => { c.beginPath(); for (let i = 0; i < 6; i++) { c.moveTo(34 + i * 60, 262); c.lineTo(58 + i * 60, 244); c.lineTo(34 + i * 60, 226); } c.stroke(); }); }); }
    W.atlasEnd = sy + sh;   // 台帳の使った高さ（AH を超えると絵が欠ける。試験で見る）
    const t = new T.CanvasTexture(cv); t.anisotropy = 4; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; W.atlas = t; W.atlasCanvas = cv; W.AT = AT; return t;
  }

  // ════ 幾何の組み立て（面） ════
  class Solid {
    constructor() { this.p = []; this.n = []; this.c = []; this.a = []; this.g = []; this.uv = []; this.o = []; this.i = []; this.ic = []; this.oc = []; this.cnt = 0; this.occ = 0; this.wuv = AT.white; this.i2 = []; this.sw = []; this.sway = ZERO4; this.swT = -1; }   // v002：i2＝墨線の無い面（輪郭の描画から外す）、sw＝aSway（揺れ・回転）、sway＝いまの値 [量,位相,種類]（0..255）、swT＝四角の上辺の量（-1＝下と同じ）
    vert(x, y, z, nx, ny, nz, col, par, glow, u, v, ox, oy, oz) { this.p.push(x, y, z); this.n.push(nx * 127, ny * 127, nz * 127); this.c.push(col[0], col[1], col[2]); this.a.push(par[0], par[1], par[2], par[3]); this.g.push(glow[0], glow[1], glow[2], glow[3]); this.uv.push(u, v); this.o.push(ox * 127, oy * 127, oz * 127); this.oc.push(this.occ); const sw = this.sway; this.sw.push(sw[0], sw[1], sw[2], sw[3] || 0); return this.cnt++; }
    par(o, inkDef, brushDef) { return [Math.round((o.mode || 0) * 255), Math.round(U.clamp(o.brush !== undefined ? o.brush : brushDef, 0, 1) * 255), Math.round((o.th || 0) * 255), Math.round((o.ink !== undefined ? o.ink : inkDef) * 255)]; }
    glow(o) { if (!o.glow) return ZERO4; const c = rgb8(o.glow[0]); return [c[0], c[1], c[2], Math.round(o.glow[1] * 255)]; }
    // 四角形。P0..P3 は表から見て反時計回り（P0=左下）。o.uv=[u0,v0,u1,v1]、o.double=裏も張る、o.grad=下辺の色の倍率
    quad(P0, P1, P2, P3, hex, o) {
      o = o || {}; const col = rgb8(hex), par = this.par(o, 0, 0.08), gl = this.glow(o), uv = o.uv || this.wuv;
      const ux = P1[0] - P0[0], uy = P1[1] - P0[1], uz = P1[2] - P0[2], vx = P3[0] - P0[0], vy = P3[1] - P0[1], vz = P3[2] - P0[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const cb = o.grad ? [col[0] * o.grad, col[1] * o.grad, col[2] * o.grad] : col, c2 = o.top ? rgb8(o.top) : col;
      const e = o.uv ? 0 : 0.25, um = (uv[0] + uv[2]) / 2, vm = (uv[1] + uv[3]) / 2, u0 = uv[0] + (um - uv[0]) * e * 2, u1 = uv[2] - (uv[2] - um) * e * 2, v0 = uv[1] + (vm - uv[1]) * e * 2, v1 = uv[3] - (uv[3] - vm) * e * 2;
      const a = this.vert(P0[0], P0[1], P0[2], nx, ny, nz, cb, par, gl, u0, v0, nx, ny, nz), b = this.vert(P1[0], P1[1], P1[2], nx, ny, nz, cb, par, gl, u1, v0, nx, ny, nz), cc = this.vert(P2[0], P2[1], P2[2], nx, ny, nz, c2, par, gl, u1, v1, nx, ny, nz), d = this.vert(P3[0], P3[1], P3[2], nx, ny, nz, c2, par, gl, u0, v1, nx, ny, nz);
      const il = o.uv && !o.uv.opq ? this.ic : (par[3] ? this.i : this.i2);   // 透ける絵を貼った面だけ、切り抜き用の索引へ（描画を分ける）
      il.push(a, b, cc, a, cc, d); if (this.swT >= 0) { this.sw[cc * 4] = this.sw[d * 4] = this.swT; if (o.double) this.sw[(a + 6) * 4] = this.sw[(a + 7) * 4] = this.swT; }
      if (o.double) { const a2 = this.vert(P0[0], P0[1], P0[2], -nx, -ny, -nz, cb, par, gl, u1, v0, -nx, -ny, -nz), b2 = this.vert(P1[0], P1[1], P1[2], -nx, -ny, -nz, cb, par, gl, u0, v0, -nx, -ny, -nz), c3 = this.vert(P2[0], P2[1], P2[2], -nx, -ny, -nz, c2, par, gl, u0, v1, -nx, -ny, -nz), d2 = this.vert(P3[0], P3[1], P3[2], -nx, -ny, -nz, c2, par, gl, u1, v1, -nx, -ny, -nz); il.push(a2, c3, b2, a2, d2, c3); }
    }
    tri(P0, P1, P2, hex, o) { o = o || {}; const col = rgb8(hex), par = this.par(o, 0, 0.08), gl = this.glow(o), uv = this.wuv, u = (uv[0] + uv[2]) / 2, v = (uv[1] + uv[3]) / 2; const ux = P1[0] - P0[0], uy = P1[1] - P0[1], uz = P1[2] - P0[2], vx = P2[0] - P0[0], vy = P2[1] - P0[1], vz = P2[2] - P0[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const a = this.vert(P0[0], P0[1], P0[2], nx, ny, nz, col, par, gl, u, v, nx, ny, nz), b = this.vert(P1[0], P1[1], P1[2], nx, ny, nz, col, par, gl, u, v, nx, ny, nz), c = this.vert(P2[0], P2[1], P2[2], nx, ny, nz, col, par, gl, u, v, nx, ny, nz); (par[3] ? this.i : this.i2).push(a, b, c); }
    // 道に面した壁の上の四角（s=道のどちら側か。法線は道の向き）。絵の左右は道から見たとおり
    faceX(s, x, z0, z1, y0, y1, hex, o) { if (s > 0) this.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], hex, o); else this.quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], hex, o); }
    faceZ(dir, z, x0, x1, y0, y1, hex, o) { if (dir > 0) this.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], hex, o); else this.quad([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], hex, o); }
    // 路面の上の四角（絵の上＝道の先）。o.rot で回す
    ground(cx, cz, w, d, y, hex, o) { o = o || {}; const r = o.rot || 0, cs = Math.cos(r), sn = Math.sin(r), P = (dx, dz) => [cx + dx * cs - dz * sn, y, cz + dx * sn + dz * cs]; this.quad(P(-w / 2, d / 2), P(w / 2, d / 2), P(w / 2, -d / 2), P(-w / 2, -d / 2), hex, o); }
    // 箱（cx, 底の y0, cz, 幅 w（x）, 高さ h, 奥行 d（z））。o.ry=回転、o.top=上面の色、o.grad=下の色の倍率、o.skip='b' 等
    box(cx, y0, cz, w, h, d, hex, o) {
      o = o || {}; const col = rgb8(hex), par = this.par(o, 0.45, 0.08), gl = this.glow(o), uv = this.wuv, u = (uv[0] + uv[2]) / 2, v = (uv[1] + uv[3]) / 2, cs = Math.cos(o.ry || 0), sn = Math.sin(o.ry || 0);
      const cb = o.grad ? [col[0] * o.grad, col[1] * o.grad, col[2] * o.grad] : col, ct = o.top ? rgb8(o.top) : col, hx = w / 2, hz = d / 2, K = 0.577;
      const face = (nx, ny, nz, pts, top) => { const rnx = nx * cs + nz * sn, rnz = -nx * sn + nz * cs; const id = pts.map((q) => { const x = q[0] * hx, z = q[2] * hz, ox = q[0] * K, oz = q[2] * K; return this.vert(cx + x * cs + z * sn, y0 + (q[1] > 0 ? h : 0), cz - x * sn + z * cs, rnx, ny, rnz, top ? ct : (q[1] > 0 ? col : cb), par, gl, u, v, ox * cs + oz * sn, q[1] * K, -ox * sn + oz * cs); }); (par[3] ? this.i : this.i2).push(id[0], id[1], id[2], id[0], id[2], id[3]); };
      const sk = o.skip || '';
      if (!sk.includes('x+')) face(1, 0, 0, [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]]);
      if (!sk.includes('x-')) face(-1, 0, 0, [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]);
      if (!sk.includes('z+')) face(0, 0, 1, [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]);
      if (!sk.includes('z-')) face(0, 0, -1, [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]);
      if (!sk.includes('t')) face(0, 1, 0, [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], true);
      if (o.bottom) face(0, -1, 0, [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]);
    }
    // 円柱（軸は y。o.axis='x'|'z' で寝かせる）。o.r2=上の半径、o.seg
    cyl(cx, y0, cz, r, h, hex, o) {
      o = o || {}; const col = rgb8(hex), par = this.par(o, 0.4, 0.06), gl = this.glow(o), uv = this.wuv, u = (uv[0] + uv[2]) / 2, v = (uv[1] + uv[3]) / 2, n = o.seg || 8, r2 = o.r2 !== undefined ? o.r2 : r, ax = o.axis || 'y';
      const M = (a, b, c) => ax === 'y' ? [cx + a, y0 + b, cz + c] : (ax === 'x' ? [cx + b, y0 + a, cz + c] : [cx + a, y0 + c, cz + b]), Nn = (a, b, c) => ax === 'y' ? [a, b, c] : (ax === 'x' ? [b, a, c] : [a, c, b]);
      const ring = [], IL = par[3] ? this.i : this.i2;
      for (let k = 0; k <= n; k++) { const t = (k / n) * 6.2832, c0 = Math.cos(t), s0 = Math.sin(t), nn = Nn(c0, 0, s0), A = M(c0 * r, 0, s0 * r), B = M(c0 * r2, h, s0 * r2); ring.push([this.vert(A[0], A[1], A[2], nn[0], nn[1], nn[2], col, par, gl, u, v, nn[0], nn[1], nn[2]), this.vert(B[0], B[1], B[2], nn[0], nn[1], nn[2], col, par, gl, u, v, nn[0], nn[1], nn[2])]); }
      const flip = ax === 'y' ? 0 : 1;
      for (let k = 0; k < n; k++) { const a = ring[k], b = ring[k + 1]; if (flip) IL.push(a[0], b[0], b[1], a[0], b[1], a[1]); else IL.push(a[0], b[1], b[0], a[0], a[1], b[1]); }
      if (o.cap !== false) for (const top of (o.cap2 ? [1, 0] : [1])) { const nn = Nn(0, top ? 1 : -1, 0), C0 = M(0, top ? h : 0, 0), ci = this.vert(C0[0], C0[1], C0[2], nn[0], nn[1], nn[2], o.top ? rgb8(o.top) : col, par, gl, u, v, nn[0], nn[1], nn[2]), ids = [];
        for (let k = 0; k <= n; k++) { const t = (k / n) * 6.2832, rr = top ? r2 : r, A = M(Math.cos(t) * rr, top ? h : 0, Math.sin(t) * rr); ids.push(this.vert(A[0], A[1], A[2], nn[0], nn[1], nn[2], o.top ? rgb8(o.top) : col, par, gl, u, v, nn[0], nn[1], nn[2])); }
        for (let k = 0; k < n; k++) { if ((top ? 1 : 0) ^ flip) IL.push(ci, ids[k + 1], ids[k]); else IL.push(ci, ids[k], ids[k + 1]); } }
    }
    // 葉・茂みの塊（歪めた多面体。法線は球＝光の境が滑らか。境は筆むらで崩す）
    blob(cx, cy, cz, rx, ry, rz, hex, o, rnd) {
      o = o || {}; const col = rgb8(hex), par = this.par(Object.assign({ th: 0.3 }, o), 0.4, 0.2), gl = this.glow(o), uv = this.wuv, u = (uv[0] + uv[2]) / 2, v = (uv[1] + uv[3]) / 2, src = o.lo ? ICO0 : (o.hi ? ICO2 : ICO1), base = this.cnt, pp = src.p, cd = o.dark ? rgb8(o.dark) : null, ph = rnd ? rnd() * 6.28 : 0, ja = o.jit !== undefined ? o.jit : 0.3;
      for (let k = 0; k < pp.length; k += 3) { const x = pp[k], y = pp[k + 1], z = pp[k + 2], j = 1 + ja * (0.55 * Math.sin(x * 3.1 + ph) * Math.sin(y * 3.7 + ph * 1.7) + 0.45 * Math.sin(z * 4.3 + ph * 2.3) * Math.sin(x * 2.3 - ph)) + (rnd && !o.hi ? (rnd() - 0.5) * ja * 0.3 : 0); this.vert(cx + x * rx * j, cy + y * ry * j, cz + z * rz * j, x, y, z, cd && y < -0.2 ? cd : col, par, gl, u, v, x, y, z); }
      { const IL = par[3] ? this.i : this.i2; for (let k = 0; k < src.i.length; k++) IL.push(base + src.i[k]); }
    }
    build() {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(this.n), 3, true)); g.setAttribute('color', new T.BufferAttribute(new Uint8Array(this.c), 3, true));
      g.setAttribute('aP', new T.BufferAttribute(new Uint8Array(this.a), 4, true)); g.setAttribute('aGlow', new T.BufferAttribute(new Uint8Array(this.g), 4, true)); g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2)); g.setAttribute('aOut', new T.BufferAttribute(new Int8Array(this.o), 3, true));
      g.setAttribute('aSway', new T.BufferAttribute(new Uint8Array(this.sw), 4, true)); g.userData.nInk = this.i.length;
      g.setAttribute('aOcc', new T.BufferAttribute(new Uint8Array(this.cnt), 1, true)); const no = this.i.length + this.i2.length, idx = this.i.concat(this.i2, this.ic); g.setIndex(this.cnt > 65535 ? new T.Uint32BufferAttribute(idx, 1) : new T.Uint16BufferAttribute(idx, 1));
      g.addGroup(0, no, 0); if (this.ic.length) g.addGroup(no, this.ic.length, 1);   // 0＝不透明（discard なし）、1＝切り抜き
      return g;
    }
  }
  const ZERO4 = [0, 0, 0, 0];
  // 輪郭（背面法）用の形：頂点は共有し、墨線のある面（索引の先頭 nInk 個）だけを描く。線の無い面（路面・窓・絵・布…）を輪郭の描画に通さない＝三角形が約半分になる
  const inkGeo = (g) => { const o = new T.BufferGeometry(); o.attributes = g.attributes; o.index = g.index; o.boundingBox = g.boundingBox; o.setDrawRange(0, g.userData.nInk || 0); return o; };
  const icoData = (d) => { const g = new T.IcosahedronGeometry(1, d), pa = g.attributes.position, map = {}, p = [], i = []; for (let k = 0; k < pa.count; k++) { const x = pa.getX(k), y = pa.getY(k), z = pa.getZ(k), key = x.toFixed(3) + ',' + y.toFixed(3) + ',' + z.toFixed(3); if (map[key] === undefined) { map[key] = p.length / 3; p.push(x, y, z); } i.push(map[key]); } return { p, i }; };
  let ICO0, ICO1, ICO2;
  // ════ 線の束 ════
  class Lines {
    constructor() { this.p = []; this.q = []; this.c = []; this.s = []; this.i = []; this.cnt = 0; }
    seg(ax, ay, az, bx, by, bz, hex, w) { const col = rgb8(hex), k = this.cnt; w = w || 0.02; this.p.push(ax, ay, az, ax, ay, az, bx, by, bz, bx, by, bz); this.q.push(bx, by, bz, bx, by, bz, ax, ay, az, ax, ay, az); for (let j = 0; j < 4; j++) this.c.push(col[0], col[1], col[2]); this.s.push(1, w, -1, w, 1, w, -1, w); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); this.cnt += 4; }
    path(pts, hex, w, close) { for (let k = 0; k < pts.length - 1; k++) this.seg(pts[k][0], pts[k][1], pts[k][2], pts[k + 1][0], pts[k + 1][1], pts[k + 1][2], hex, w); if (close) { const a = pts[pts.length - 1], b = pts[0]; this.seg(a[0], a[1], a[2], b[0], b[1], b[2], hex, w); } }
    build() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('aOther', new T.Float32BufferAttribute(this.q, 3)); g.setAttribute('color', new T.BufferAttribute(new Uint8Array(this.c), 3, true)); g.setAttribute('aSW', new T.Float32BufferAttribute(this.s, 2)); g.setIndex(this.cnt > 65535 ? new T.Uint32BufferAttribute(this.i, 1) : new T.Uint16BufferAttribute(this.i, 1)); return g; }
  }
  // ════ 光のにじみ ════
  class Glows {
    constructor() { this.p = []; this.c = []; this.a = []; this.i = []; this.cnt = 0; }
    sprite(x, y, z, size, hex, k) { const col = rgb8(hex), b = this.cnt; k = (k || 1) / 255; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach((q) => { this.p.push(x, y, z); this.c.push(col[0] * k, col[1] * k, col[2] * k); this.a.push(q[0], q[1], size); }); this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); this.cnt += 4; }
    pool(x, y, z, rx, rz, hex, k) { const col = rgb8(hex), b = this.cnt; k = (k || 1) / 255; [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach((q) => { this.p.push(x + q[0] * rx, y, z + q[1] * rz); this.c.push(col[0] * k, col[1] * k, col[2] * k); this.a.push(q[0], q[1], 0); }); this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); this.cnt += 4; }
    wall(s, x, y, z, ry, rz, hex, k) { const col = rgb8(hex), b = this.cnt; k = (k || 1) / 255; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach((q) => { this.p.push(x, y + q[1] * ry, z + q[0] * rz * s); this.c.push(col[0] * k, col[1] * k, col[2] * k); this.a.push(q[0], q[1], 0); }); this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); this.cnt += 4; }
    build() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('aC', new T.Float32BufferAttribute(this.a, 3)); g.setIndex(this.i); return g; }
  }

  // ════ 色 ════
  const PAL = {
    road: '#a9a7b6', road2: '#9c9aab', side: '#d9d3cf', curb: '#f0ece6', lot: '#cfc8bd', line: '#f7f5ee', lineY: '#f3c52a',
    walls: ['#f7ead2', '#f3d9bd', '#e3ecf4', '#fbf7ee', '#f1cdb0', '#dfe9d8', '#f4e2e0', '#e9dfc9'],
    roofs: ['#5767a8', '#c7694f', '#3f7f8a', '#7c7fa0', '#8a5a52', '#4a5a86'],
    glass: ['#86bfee', '#9acdf2', '#7fb2e2', '#a6d6ee'], warm: ['#ffd98a', '#ffc46a', '#ffe7b0', '#ffb86a', '#cfe6ff'],
    pole: '#6b625e', wire: '#2a2b5e', green: ['#4f9d55', '#3f8a4c', '#6bb05a', '#2f7a52'], greenD: '#2c6a55', trunk: '#7a5a48',
    concrete: '#c9c6c4', metal: '#b9bcc8', rail: '#f4f4f0', laundry: ['#ffffff', '#ffd9e0', '#cfe6ff', '#ffe9a8', '#ff8f8f', '#9ad6c8', '#3a4a9a'],
  };

  // ════ v002（COL）：区画ごとの色（docs/64 §5）。信号黄 #ffd21e は遊びの信号専用＝街には使わない。差し色は区画の敵の色から色相で 30° 以上離す（昼＝珊瑚赤の定速会／夕＝青緑の猫足／夜＝色の抜けた無風） ════
  // pal＝makeChunk が PAL の代わりに使う色。acc＝差し色 A1〜A3（建物1棟につき1つ：屋根・ひさし・扉・郵便受け）、prop＝小物の色、soft＝決闘の帯（高さ 1〜2.2m）にも置ける淡い色、
  // lamp＝提灯、road＝路面の色（[帯, 蓋…]）、flower＝花、bike＝自転車、vend＝自販機の胴（淡く）と足元の帯、neon＝ネオン管（夜だけ）、mural＝壁画の絵、dress＝区画ごとの飾りの組（かたまりで置く）
  const pick0 = pick;
  const COLS = {
    day: { pal: Object.assign({}, PAL, { walls: ['#f4ead2', '#f6d9d0', '#d6ecf4', '#dcefd8'], roofs: ['#19b8a6', '#2f6bff', '#3fb866', '#e86a9a', '#19b8a6', '#3fb866'], lot: '#d3dcd0', side: '#dedad8',
        laundry: ['#ffffff', '#ff6ab4', '#fff0c8', '#19c9b4', '#ffffff', '#ff8fc0', '#3fc46a', '#fff0c8', '#9a7cf0'], green: ['#4fae5a', '#3f9a52', '#6bbf62', '#2f8a5a'] }),
      acc: ['#19c9b4', '#2f6bff', '#3fc46a'], prop: ['#ff8fc0', '#fff0c8', '#ffffff', '#19c9b4', '#2f6bff'], soft: ['#fff0c8', '#ffffff', '#ffd3e4', '#cfeee8'], lamp: '#ff6ab4', flower: ['#ff5ab4', '#ffffff', '#9a6cff', '#ff5ab4'], hyd: ['#9a6cff', '#ff5ab4', '#7fa8ff'],
      bike: ['#19c9b4', '#2f6bff', '#ff8fc0', '#e9e6de', '#3fc46a'], crate: ['#2f6bff', '#19c9b4', '#fff0c8'], roadA: '#4fcf7a', roadB: '#22c4b0', lids: ['#19c9b4', '#2f6bff', '#ff8fc0'], chalk: ['#ff8fc0', '#bfe9ff', '#ffffff', '#c9f0c0'], pipe: '#8fb6d8', vendFoot: ['#2f6bff', '#19c9b4', '#ff8fc0'],
      kite: 1, koi: 1, neon: null, mural: 'mural_day', glowK: 0 },
    dusk: { pal: Object.assign({}, PAL, { walls: ['#e8c9a8', '#d9a9a0', '#b9a6d0'], roofs: ['#6a5cff', '#2a3fb0', '#c8407e', '#5a3a8c', '#7da832'], lot: '#cbb8b6', side: '#d8cdd0', road: '#a8a2b8',
        laundry: ['#fff0c8', '#ff3d8a', '#b6f03c', '#6a5cff', '#ffffff', '#ffd9c0', '#ff3d8a'], green: ['#9cc46a', '#8ab860', '#b4cc74', '#7fa860'], tree: ['#ff6a8e', '#a8d444', '#ff8a4a', '#c8e04a'], greenD: '#7a8a3a' }),   // 夕の木：桃・若草・柿色（敵の青緑から色相で 30° 以上離す。オリーブは橙の光で茶色に濁るのでやめた）
      acc: ['#ff3d8a', '#b6f03c', '#6a5cff'], prop: ['#ff4a3a', '#2a3fb0', '#ffd27a', '#ff3d8a', '#6a5cff'], soft: ['#ffe2c0', '#e9d6f0', '#fff0c8'], lamp: '#ff4a3a', flower: ['#ff3d8a', '#ffffff', '#b6f03c', '#ff7aa8'], hyd: ['#8a7cff', '#ff6aa8', '#c9a0ff'],
      bike: ['#ff3d8a', '#6a5cff', '#b6f03c', '#e9e6de', '#2a3fb0'], crate: ['#2a3fb0', '#ff3d8a', '#b6f03c'], roadA: '#c8643c', roadB: '#8a6ad8', lids: ['#ff3d8a', '#6a5cff', '#b6f03c'], chalk: ['#ff9ac0', '#d9c0ff', '#ffffff', '#d9f59a'], pipe: '#8a6ab8', vendFoot: ['#6a5cff', '#ff3d8a', '#2a3fb0'],
      kite: 0, koi: 0, neon: null, mural: 'mural_dusk', glowK: 0.75 },
    night: { pal: Object.assign({}, PAL, { walls: ['#7a79c2', '#a866c8', '#4aa6c8', '#8a70d0'], roofs: ['#4a4fb0', '#6a48b8', '#3a66b8'], lot: '#8f90b8', side: '#c9c6d8', road: '#77706c', road2: '#6c6562',   /* 妥協返済 D2：夜の路面は暗く（濡れたアスファルト。灯りの映り込みの色が白まず乗る） */
        laundry: ['#eaf6ff', '#ff3fa4', '#2fe6ff', '#8a5cff', '#cfd6ff'], green: ['#5aa88a', '#52a084', '#64b092', '#4a9480'] }),
      acc: ['#ff3fa4', '#2fe6ff', '#8a5cff'], prop: ['#3dff9a', '#eaf6ff', '#ff5a3c', '#ff3fa4', '#2fe6ff'], soft: ['#cfd6ff', '#eaf6ff', '#e0c8ff'], lamp: '#ff5a3c', flower: ['#ff3fa4', '#eaf6ff', '#8a5cff', '#2fe6ff'], hyd: ['#8a5cff', '#ff3fa4', '#2fe6ff'],
      bike: ['#ff3fa4', '#2fe6ff', '#8a5cff', '#eaf6ff', '#3dff9a'], crate: ['#8a5cff', '#2fe6ff', '#ff3fa4'], roadA: '#22c9a0', roadB: '#ff4fa8', laneGlow: 0.16, lids: ['#ff3fa4', '#2fe6ff', '#8a5cff'], chalk: ['#ff9ad0', '#9aeaff', '#ffffff', '#c9b0ff'], pipe: '#5a6ac8', vendFoot: ['#2fe6ff', '#ff3fa4', '#8a5cff'],
      kite: 0, koi: 0, neon: ['#ff3fa4', '#2fe6ff', '#8a5cff', '#3dff9a'], mural: 'mural_night', glowK: 1 },
  };
  Object.assign(COLS.day, { noren: '#a9c8ee', red: '#d8483e', chimneyAt: 3, span: ['bunting', 'lantern', 'arch', 'bunting', 'bunting', 'lantern', 'bunting'], clumps: ['bed', 'pots', 'hedge', 'pinwheels', 'bed', 'crates', 'umbrella', 'gacha'] });
  Object.assign(COLS.dusk, { noren: '#2a3fb0', red: '#ff4a3a', chimneyAt: 5, span: ['lantern', 'none', 'lantern', 'arch', 'none', 'bunting', 'lantern'], clumps: ['crates', 'bed', 'gacha', 'umbrella', 'pots', 'bed', 'hedge', 'pinwheels'] });
  Object.assign(COLS.night, { noren: '#2a3fb0', red: '#ff5a3c', chimneyAt: 1, span: ['lantern', 'bunting', 'arch', 'lantern', 'none', 'lantern', 'bunting'], clumps: ['gacha', 'crates', 'umbrella', 'bed', 'pots', 'pinwheels', 'hedge'] });
  COLS.night.pal.winSets = [['#ffc86a', '#ffb85a', '#ffd27a'], ['#ff5fb8', '#ff7ac8', '#ff5fb8', '#ffa8dc'], ['#ffb85a', '#ff9a5a', '#ffc86a'], ['#3fe0ff', '#7af0ff', '#3fe0ff', '#bff6ff'], ['#ff7a4a', '#ffb85a', '#ff5a3c'], ['#ff5fb8', '#b48cff', '#ff7ac8']];   // 妥協返済 D2：2階より上の窓の灯りは、建物ごとに1組の色（色はかたまりで置く。決闘の帯の高さの窓は暖色のまま）
  COLS.night.pal.warm = ['#ffc86a', '#ffb85a', '#ffd27a', '#ffc86a', '#8fe6ff']; COLS.dusk.pal.warm = ['#ffd27a', '#ffc46a', '#ffe0a0', '#ffb86a', '#ffd27a'];   // 窓の灯り（夜は暖色を濃く）
  W.COLS = COLS;

  // ════ 1区画を作る ════
  // 生成器：建物を1つ並べるごとに yield する（次の景色を戦闘の裏で少しずつ作るため。一度に作るなら最後まで回す）。side＝敵のいる側（光と街の左右）
  function* makeChunk(seed, th, ci, side) {
    const rnd = U.rng(seed), b = new Solid(), L = new Lines(), gl = new Glows(), casters = [], walls = []; let bid = 1;
    const TP = th.col || COLS.day, PAL = TP.pal; let lastWall = null;   // v002：区画の色。壁の地色は建物ごとに1色、隣と同じ色を避ける
    const pick = (r, arr) => { if (arr !== PAL.walls) return pick0(r, arr); let c = pick0(r, arr); if (c === lastWall) c = arr[(arr.indexOf(c) + 1 + Math.floor(r() * (arr.length - 1))) % arr.length]; lastWall = c; return c; };
    const cast = (x0, x1, z0, z1, y0, y1, o) => { o = o || {}; casters.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0, y1, id: o.id || 0, big: !!o.big, body: !!o.body, round: !!o.round, noWall: !!o.noWall }); };
    const lit = (hex, a) => [hex, a === undefined ? 1 : a];
    const sideKind = (s) => th.sides[s * side < 0 ? 0 : 1];   // sides=[遠い側, 敵のいる側]
    const A = (name) => AT[name];
    // ── 路面 ──
    b.quad([-RW, 0, HC], [RW, 0, HC], [RW, 0, -HC], [-RW, 0, -HC], PAL.road, { brush: 0.13, mode: 0.1 });
    [-1, 1].forEach((s) => {
      const x0 = s * RW, x1 = s * SW, xa = Math.min(x0, x1), xb = Math.max(x0, x1);
      b.quad([xa, CURB, HC], [xb, CURB, HC], [xb, CURB, -HC], [xa, CURB, -HC], PAL.side, { brush: 0.16 });
      b.faceX(s, x0, -HC, HC, 0, CURB, PAL.curb, { brush: 0.1 });
      const o0 = Math.min(s * SW, s * 70), o1 = Math.max(s * SW, s * 70); b.quad([o0, CURB, HC], [o1, CURB, HC], [o1, CURB, -HC], [o0, CURB, -HC], PAL.lot, { brush: 0.2 });
      // 縁石の継ぎ目、点字ブロック（黄）、側溝のふた
      b.ground(s * (RW + 0.09), 0, 0.18, CH, CURB + 0.004, PAL.curb, { brush: 0.05 });
      for (let z = -HC + 0.2; z < HC; z += 0.62) b.ground(s * 5.35, z + 0.28, 0.3, 0.56, CURB + 0.006, '#e9dcaa', { brush: 0.12 });
      for (let k = 0; k < 3; k++) b.ground(s * (RW - 0.22), -HC + 5 + k * 13 + rnd() * 3, 0.36, 0.9, 0.006, '#6f7186', { brush: 0.05 });
      // 外側線（白、擦れ）
      let z = -HC; while (z < HC) { const len = Math.min(HC - z, 3 + rnd() * 7); if (rnd() > 0.1) b.ground(s * (RW - 0.62), z + len / 2, 0.14, len - 0.06, 0.005, rnd() < 0.3 ? '#e2dfdc' : PAL.line, { brush: 0.18 }); z += len; }
      // 歩道の目地（墨線）
      for (let zz = -HC; zz < HC; zz += 2.5) L.seg(s * (RW + 0.18), CURB + 0.01, zz, s * SW, CURB + 0.01, zz, '#aaa3ad', 0.012);
    });
    // 舗装の継ぎはぎ（補修の四角。硬い縁）、轍の明るい帯、継ぎ目の線
    for (let k = 0; k < 4; k++) { const w = 1.6 + rnd() * 2.6, d = 2.5 + rnd() * 7, px = (rnd() < 0.5 ? -1 : 1) * (0.9 + rnd() * (RW - 1.2 - w / 2 > 0 ? RW - 1.2 - w / 2 : 0.5)), pz = -HC + d / 2 + rnd() * (CH - d); const col = pick(rnd, ['#9d9bab', '#b3b1bf', '#a29fae', '#959aad']); b.ground(px, pz, w, d, 0.0025, col, { brush: 0.16, mode: 0.1 }); L.path([[px - w / 2, 0.012, pz - d / 2], [px + w / 2, 0.012, pz - d / 2], [px + w / 2, 0.012, pz + d / 2], [px - w / 2, 0.012, pz + d / 2]], '#8a889c', 0.012, true); }
    for (const tx of [-2.6, -1.1, 1.1, 2.6]) { let z = -HC; while (z < HC) { const len = Math.min(HC - z, 5 + rnd() * 9); if (rnd() < 0.55) b.ground(tx + (rnd() - 0.5) * 0.2, z + len / 2, 0.5 + rnd() * 0.25, len, 0.0015, '#b1afbd', { brush: 0.2, mode: 0.1 }); z += len; } }
    L.seg(-0.02 + (rnd() - 0.5), 0.012, -HC, (rnd() - 0.5), 0.012, HC, '#8f8da0', 0.012);
    // 中央線（破線）と菱形
    for (let k = 0; k < 8; k++) b.ground(0, -HC + 1.5 + k * 5, 0.15, 2.6, 0.005, PAL.line, { brush: 0.2 });   // 中央の破線：5m 周期（速度感：段0で約2.8回/秒、段4で約4.9回/秒）
    // 描き込み：ひび・補修・油・チョーク・マンホール・水たまり
    const nCr = 4 + Math.floor(rnd() * 3); for (let k = 0; k < nCr; k++) { const sz = 1.8 + rnd() * 2.2; b.ground((rnd() - 0.5) * 7.4, -HC + rnd() * CH, sz, sz, 0.007, '#8b8aa0', { uv: A('crack' + Math.floor(rnd() * 3)), rot: rnd() * 6.28, brush: 0 }); }
    for (let k = 0; k < 3; k++) { const w = 1 + rnd() * 2.2; b.ground((rnd() - 0.5) * 7, -HC + rnd() * CH, w, w * (0.6 + rnd() * 0.8), 0.004, rnd() < 0.5 ? '#8f8ea3' : '#b6b3bf', { uv: A('tar' + Math.floor(rnd() * 2)), rot: rnd() * 6.28, brush: 0.25 }); }
    for (let k = 0; k < 2; k++) b.ground((rnd() - 0.5) * 6, -HC + rnd() * CH, 1 + rnd(), 1 + rnd(), 0.0045, '#85849c', { uv: A('oil'), rot: rnd() * 6.28, brush: 0.1 });
    if (rnd() < 0.8) b.ground((rnd() < 0.5 ? -1 : 1) * (1.5 + rnd() * 1.5), -HC + 4 + rnd() * (CH - 8), 0.72, 0.72, 0.008, pick(rnd, TP.lids), { uv: A('manhole'), rot: rnd() * 6.28, brush: 0.1 });
    if (rnd() < 0.5) b.ground((rnd() < 0.5 ? -1 : 1) * (RW + 1.3), -HC + rnd() * CH, 1.6, 1.6, CURB + 0.008, pick(rnd, TP.chalk), { uv: A('chalk'), rot: (rnd() - 0.5) * 0.6, brush: 0 });
    const nPd = th.puddles ? 4 + Math.floor(rnd() * 3) : (rnd() < 0.4 ? 1 : 0); for (let k = 0; k < nPd; k++) { const w = 1.4 + rnd() * 2.6, px = (rnd() < 0.5 ? -1 : 1) * (0.8 + rnd() * 3.0), pz = -HC + rnd() * CH; b.ground(px, pz, w * 1.08, w * 0.68, 0.0085, '#74758f', { uv: A('puddle'), rot: (rnd() - 0.5) * 0.5, brush: 0 }); b.ground(px, pz, w, w * 0.62, 0.0095, '#ffffff', { uv: A('puddle'), rot: (rnd() - 0.5) * 0.1, mode: 0.75, brush: 0 }); }
    // 横断歩道と路面の文字
    const feature = th.features[ci % th.features.length];
    if (feature === 'cross' || feature === 'fumikiri') { const z0 = -4; if (feature === 'cross') { for (let k = 0; k < 9; k++) b.ground(-RW + 0.75 + k * 0.92, z0, 0.46, 3.2, 0.006, PAL.line, { brush: 0.22 }); b.ground(0, z0 + 3.0, RW * 2 - 1.4, 0.36, 0.006, PAL.line, { brush: 0.2 }); } }
    if (feature === 'cross' || feature === 'text') { const nm = rnd() < 0.6 ? 'rd_tomaruna' : 'rd_jokou'; b.ground(-2.1, 7.5, 1.9, 6.6, 0.0062, '#f7f5ee', { uv: A(nm), brush: 0.15 }); b.ground(2.1, 7.5, 1.9, 6.6, 0.0062, '#f7f5ee', { uv: A(nm), brush: 0.15, rot: Math.PI }); }
    if (feature === 'diamond') { for (const z of [2, 9]) { const pts = [[0, z - 2.4], [0.75, z], [0, z + 2.4], [-0.75, z]]; for (let k = 0; k < 4; k++) { const p = pts[k], q = pts[(k + 1) % 4]; const cx = (p[0] + q[0]) / 2 + (rnd() < 0.5 ? 2.2 : 2.2), cz = (p[1] + q[1]) / 2, len = Math.hypot(q[0] - p[0], q[1] - p[1]); for (const sx of [-1, 1]) b.ground(sx * 2.2 + (p[0] + q[0]) / 2, cz, 0.13, len, 0.0055, PAL.line, { rot: Math.atan2(q[0] - p[0], q[1] - p[1]) * -1, brush: 0.2 }); } } }

    // 店先の光：歩道と車道の光だまり＋濡れた路面の縦の映り込み（夜・夕だけ見える）
    function shine(s, xf, zc, hw, hex, k) { hex = mixHex(hex, '#ff8a30', 0.45); gl.pool(xf - s * 1.6, CURB + 0.03, zc, 2.6, hw * 1.25, hex, 0.5 * k); gl.pool(s * (RW - 1.6), 0.03, zc, 3.0, hw * 1.15, hex, 0.34 * k); for (let j = 0; j < 3; j++) gl.pool(s * (RW - 0.9 - j * 1.1) + (rnd() - 0.5) * 0.4, 0.032, zc + (rnd() - 0.5) * hw * 1.2, 0.3 + rnd() * 0.25, 2.5 + rnd() * 3, hex, 0.3 * k); }
    // ── 小物の部品 ──
    b.occ = 1;
    const slots = { '-1': [], '1': [] }, grs = [];
    const free = (s, z, len) => { if (z - len / 2 < -HC + 0.3 || z + len / 2 > HC - 0.3) return false; const a = slots[s]; for (const q of a) if (Math.abs(q[0] - z) < (q[1] + len) / 2) return false; a.push([z, len]); return true; };
    function pole(s, z, o) {
      o = o || {}; const x = s * (RW + 0.42), h = 8.6; free(s, z, 0.9);
      b.cyl(x, CURB, z, 0.13, h, PAL.pole, { seg: 7, r2: 0.1, ink: 0.7, brush: 0.2 }); cast(x - 0.12, x + 0.12, z - 0.12, z + 0.12, 0, h);
      for (let k = 0; k < 4; k++) b.cyl(x, CURB + 0.25 + k * 0.22, z, 0.142, 0.22, k % 2 ? '#2a2b3e' : '#f1eee4', { seg: 7, cap: false, ink: 0 });
      b.box(x, 7.75, z, 2.0, 0.11, 0.11, PAL.pole, { ink: 0.4 }); b.box(x, 7.1, z, 1.5, 0.1, 0.1, PAL.pole, { ink: 0.4 }); cast(x - 1, x + 1, z - 0.06, z + 0.06, 7.7, 7.86, { noWall: true });
      for (const dx of [-0.85, 0, 0.85]) b.cyl(x + dx, 7.86, z, 0.045, 0.16, '#e9e6de', { seg: 5, ink: 0 });
      if (o.trans) { b.cyl(x - s * 0.34, 6.0, z, 0.26, 0.8, '#b7b9c4', { seg: 8, ink: 0.5 }); b.box(x - s * 0.34, 5.9, z, 0.16, 0.1, 0.5, PAL.pole, { ink: 0 }); L.seg(x - s * 0.34, 6.8, z, x - s * 0.7, 7.75, z, PAL.wire, 0.02); cast(x - s * 0.34 - 0.26, x - s * 0.34 + 0.26, z - 0.26, z + 0.26, 6, 6.8, { round: true }); }
      if (o.lamp !== false) { const lx = x - s * 1.5; L.seg(x, 6.3, z, lx, 6.6, z, PAL.pole, 0.05); b.box(lx, 6.5, z, 0.55, 0.12, 0.26, '#e6e6ea', { ink: 0.4, glow: lit('#fff3c4') }); gl.sprite(lx, 6.44, z, 1.7, '#ffe9b0', 1.0); gl.sprite(lx, 6.44, z, 0.5, '#fff6dc', 1.0); gl.pool(lx - s * 0.2, 0.03, z, 4.6, 4.6, '#ff9c40', 0.42); gl.pool(lx - s * 0.6, 0.034, z + 1, 0.4, 5, '#ff9c40', 0.2); }
      // 貼り紙・札・ステッカー
      if (o.poster) { const pn = A('poster_' + o.poster), w = 0.5, hh = 0.69, y = 1.25; b.faceZ(1, z + 0.14, x - w / 2, x + w / 2, y, y + hh, '#ffffff', { uv: pn, brush: 0.1 }); b.faceX(s, x - s * 0.14, z - w / 2, z + w / 2, y + 0.1, y + 0.1 + hh, '#ffffff', { uv: pn, brush: 0.1 }); }
      if (rnd() < 0.6) { b.faceZ(1, z + 0.136, x - 0.13, x + 0.13, 2.1, 2.36, '#ffffff', { uv: A('stickers'), brush: 0 }); }
      b.faceX(s, x - s * 0.135, z - 0.09, z + 0.09, 2.5, 3.1, '#2f6a4a', { brush: 0.1 });
      if (o.sign) { const nm = o.sign, w = nm === 'tomaruna' ? 0.95 : 0.8, hh = nm === 'tomaruna' ? 0.85 : 0.8, y = 3.0; b.faceZ(1, z + 0.15, x - s * 0.7 - w / 2, x - s * 0.7 + w / 2, y, y + hh, '#ffffff', { uv: A(nm), brush: 0.06, double: true }); L.seg(x, y + hh * 0.5, z + 0.14, x - s * 0.7, y + hh * 0.5, z + 0.14, '#d8d8de', 0.04); cast(x - s * 0.7 - w / 2, x - s * 0.7 + w / 2, z + 0.13, z + 0.17, y, y + hh, { noWall: true }); }
      return x;
    }
    function wires(s, zs) {   // 電線（たるむ）と、その影
      const x = s * (RW + 0.42), hs = [[-0.85, 7.98], [0, 7.98], [0.85, 7.98], [-0.6, 7.2], [0.6, 7.2], [0, 6.2]];
      for (let k = 0; k < zs.length - 1; k++) { const za = zs[k], zb = zs[k + 1]; hs.forEach(([dx, y], wi) => { const n = 5, sag = 0.28 + wi * 0.05, pts = []; for (let j = 0; j <= n; j++) { const t = j / n; pts.push([x + dx, y - sag * 4 * t * (1 - t), za + (zb - za) * t]); } L.path(pts, PAL.wire, wi === 5 ? 0.035 : 0.02); if (wi < 3 || wi === 5) cast(x + dx - 0.025, x + dx + 0.025, za, zb, y - sag * 0.7, y - sag * 0.7 + 0.03, { noWall: true }); }); }
    }
    function vending(s, z, kind) {
      if (!free(s, z, 1.3)) return; const x = s * (SW - 0.42), w = 0.72, hh = 1.86, nm = kind || pick(rnd, ['v_white', 'v_red', 'v_blue']), body = { v_white: '#f1f1f4', v_red: '#f6eaf0', v_blue: '#e8eef8' }[nm];
      b.box(x, CURB, z, w, hh, 1.02, body, { ink: 0.7 }); b.box(x, CURB, z, w + 0.03, 0.3, 1.05, pick(rnd, TP.vendFoot), { ink: 0, skip: 't' });   // v002：胴は淡く（決闘の帯に濃い色を置かない）、差し色は足元の帯 b.faceX(s, x - s * (w / 2 + 0.012), z - 0.48, z + 0.48, CURB + 0.04, CURB + hh - 0.03, '#ffffff', { uv: A(nm), glow: lit('#f4fbff', 0.95), brush: 0.03 });
      cast(x - w / 2, x + w / 2, z - 0.5, z + 0.5, 0, hh + CURB); gl.sprite(x - s * 0.5, 1.2, z, 2.3, '#bfe4ff', 0.55); gl.pool(x - s * 1.5, CURB + 0.03, z, 1.8, 1.6, '#cfeaff', 0.55); gl.pool(s * (RW - 1.2), 0.032, z, 0.35, 3.5, '#cfeaff', 0.3);
      if (rnd() < 0.6) { b.box(x, CURB, z + 0.82, 0.4, 0.8, 0.4, '#3f6fb0', { ink: 0.5 }); cast(x - 0.2, x + 0.2, z + 0.62, z + 1.02, 0, 0.94); }
    }
    function bicycle(s, z, ang) {
      if (!free(s, z, 1.9)) return; const x = s * (SW - 0.55 - rnd() * 0.5), col = pick(rnd, TP.bike), cs = Math.cos(ang), sn = Math.sin(ang), y0 = CURB, lean = 0.12 * s;
      const Pp = (u, y) => [x + sn * u + lean * y, y0 + y, z + cs * u];
      for (const u of [-0.52, 0.52]) { const pts = []; for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.2832; pts.push(Pp(u + Math.cos(a) * 0.33, 0.33 + Math.sin(a) * 0.33)); } L.path(pts, '#2a2b3e', 0.035, true); L.seg(...Pp(u, 0.33), ...Pp(u + 0.3, 0.47), '#b9bcc8', 0.012); L.seg(...Pp(u, 0.33), ...Pp(u - 0.2, 0.06), '#b9bcc8', 0.012); }
      L.path([Pp(-0.52, 0.33), Pp(-0.15, 0.78), Pp(0.38, 0.8), Pp(0.05, 0.33), Pp(-0.52, 0.33)], col, 0.04); L.seg(...Pp(-0.15, 0.78), ...Pp(0.05, 0.33), col, 0.04); L.seg(...Pp(0.52, 0.33), ...Pp(0.36, 0.98), col, 0.035); L.seg(...Pp(-0.15, 0.78), ...Pp(-0.2, 0.93), col, 0.03);
      const sd = Pp(-0.22, 0.93); b.box(sd[0], sd[1], sd[2], 0.14, 0.06, 0.26, '#2a2b3e', { ry: ang, ink: 0.3 }); const hb = Pp(0.36, 0.98); L.seg(hb[0] - cs * 0.25, hb[1], hb[2] + sn * 0.25, hb[0] + cs * 0.25, hb[1], hb[2] - sn * 0.25, '#2a2b3e', 0.03);
      if (rnd() < 0.6) { const bk = Pp(0.62, 0.72); b.box(bk[0], bk[1], bk[2], 0.3, 0.22, 0.26, '#8a8d9c', { ry: ang, ink: 0.3 }); if (rnd() < 0.7) b.box(bk[0], bk[1] + 0.2, bk[2], 0.22, 0.15, 0.2, pick(rnd, TP.prop), { ry: ang, ink: 0, skip: 'b' }); }
      cast(x - 0.25, x + 0.35, z - 0.8, z + 0.8, 0, 0.5, { noWall: true });
    }
    function plant(s, z, big) {
      const x = s * (SW - 0.3 - rnd() * 0.25), pc = pick(rnd, ['#c9795a', '#e6e2da', '#6f7aa8', '#b55a48']), r = big ? 0.24 : 0.15 + rnd() * 0.06, h = big ? 0.45 : 0.24 + rnd() * 0.1;
      b.cyl(x, CURB, z, r * 0.75, h, pc, { seg: 6, r2: r, ink: 0.4, top: '#5a4038' }); const gc = pick(rnd, PAL.green); b.blob(x, CURB + h + r * 1.3, z, r * 1.6, r * (1.5 + rnd()), r * 1.6, gc, { ink: 0.35, jit: 0.2 }, rnd);
      if (rnd() < 0.5) { const fc = pick(rnd, TP.flower); for (let k = 0; k < 4; k++) b.box(x + (rnd() - 0.5) * r * 2.4, CURB + h + r * (1.2 + rnd() * 1.6), z + (rnd() - 0.5) * r * 2.4, 0.07, 0.07, 0.07, fc, { ink: 0, mode: 1 }); }
      cast(x - r * 1.4, x + r * 1.4, z - r * 1.4, z + r * 1.4, 0, h + r * 2.4, { round: true, noWall: true });
    }
    function tree(x, z, h, sc, o) {
      o = o || {}; b.cyl(x, CURB, z, 0.16 * sc, h, PAL.trunk, { seg: 6, r2: 0.09 * sc, ink: 0.5, brush: 0.25 }); const gc = o.col || pick(rnd, PAL.tree || PAL.green), n = 3 + Math.floor(rnd() * 3);
      for (let k = 0; k < n; k++) { const a = rnd() * 6.28, d = k ? (0.6 + rnd() * 0.7) * sc : 0, r = (k ? 0.8 + rnd() * 0.5 : 1.5) * sc, bx = x + Math.cos(a) * d, by = CURB + h + (k ? (rnd() - 0.3) * sc : 0.5 * sc), bz = z + Math.sin(a) * d; b.blob(bx, by, bz, r, r * 0.8, r, k % 2 ? mixHex(gc, '#ffffff', 0.1) : gc, { ink: 0.5, hi: k === 0, jit: 0.34 }, rnd);
        // 縁の葉（切り抜きの板）：輪郭を葉の形に崩す
        for (let j = 0; j < (k ? 4 : 9); j++) { const t = rnd() * 6.28, e = (rnd() - 0.35) * 1.3, ce = Math.cos(e), lx = bx + Math.cos(t) * ce * r * 0.98, ly = by + Math.sin(e) * r * 0.8, lz = bz + Math.sin(t) * ce * r * 0.98, q = (0.5 + rnd() * 0.4) * sc, t2 = t + 1.57 + (rnd() - 0.5); b.quad([lx - Math.cos(t2) * q, ly - q, lz - Math.sin(t2) * q], [lx + Math.cos(t2) * q, ly - q, lz + Math.sin(t2) * q], [lx + Math.cos(t2) * q, ly + q, lz + Math.sin(t2) * q], [lx - Math.cos(t2) * q, ly + q, lz - Math.sin(t2) * q], rnd() < 0.5 ? gc : mixHex(gc, '#fff7b0', 0.18), { uv: A('leaves'), double: true, brush: 0.1, th: 0.3 }); } }
      cast(x - 1.6 * sc, x + 1.6 * sc, z - 1.6 * sc, z + 1.6 * sc, h - 0.6 * sc, h + 1.6 * sc, { round: true }); cast(x - 0.12, x + 0.12, z - 0.12, z + 0.12, 0, h, { noWall: true });
    }
    function guardrail(s, z0, z1) {
      const x = s * (RW + 0.14); if (!free(s, (z0 + z1) / 2, 0.01)) { /* 位置だけ使う */ } grs.push([s, z0, z1]);
      for (let z = z0; z <= z1 + 0.01; z += 2) b.box(x, CURB, z, 0.07, 0.86, 0.07, PAL.rail, { ink: 0.35 });
      for (const y of [0.52, 0.86]) b.box(x, CURB + y - 0.035, (z0 + z1) / 2, 0.06, 0.09, z1 - z0 + 0.1, PAL.rail, { ink: 0.35 });
      cast(x - 0.04, x + 0.04, z0, z1, 0.6, 1.0, { noWall: true }); cast(x - 0.04, x + 0.04, z0, z1, 0.3, 0.42, { noWall: true });
    }
    function signPost(s, z, nm, o) {
      o = o || {}; const x = s * (RW + 0.35), w = nm === 'tomaruna' ? 0.98 : 0.84, hh = nm === 'tomaruna' ? 0.88 : 0.84, y = 2.45; if (!free(s, z, 0.7)) return;
      b.cyl(x, CURB, z, 0.04, y + hh, '#e3e3e8', { seg: 5, ink: 0.4 }); b.faceZ(1, z + 0.06, x - w / 2, x + w / 2, y, y + hh, '#ffffff', { uv: A(nm), brush: 0.08, double: true }); cast(x - w / 2, x + w / 2, z, z + 0.04, y, y + hh, { noWall: true }); cast(x - 0.04, x + 0.04, z - 0.04, z + 0.04, 0, y, { noWall: true });
    }
    function mirror(s, z) {
      const x = s * (RW + 0.3); if (!free(s, z, 0.7)) return; b.cyl(x, CURB, z, 0.045, 3.3, '#ee7a2a', { seg: 5, ink: 0.4 });
      for (const k of [0, 1]) { const mx = x - s * 0.05, mz = z + (k ? 0.36 : -0.36) * 0, my = 2.9 - k * 0.0; if (k) continue; b.cyl(mx, my, mz + 0.05, 0.4, 0.06, '#ee7a2a', { seg: 12, axis: 'z', cap2: true, ink: 0.5, top: '#ee7a2a' }); b.cyl(mx, my, mz + 0.115, 0.33, 0.01, '#cfe9fb', { seg: 12, axis: 'z', ink: 0, mode: 0.75 }); }
      cast(x - 0.4, x + 0.4, z, z + 0.1, 2.5, 3.3, { round: true, noWall: true }); cast(x - 0.04, x + 0.04, z - 0.04, z + 0.04, 0, 2.6, { noWall: true });
    }
    function postbox(s, z) { if (!free(s, z, 0.9)) return; const x = s * (SW - 0.45); b.cyl(x, CURB, z, 0.1, 0.7, '#b8322c', { seg: 6, ink: 0.4 }); b.box(x, CURB + 0.7, z, 0.5, 0.62, 0.46, '#d53a3a', { ink: 0.7 }); b.faceX(s, x - s * 0.26, z - 0.16, z + 0.16, CURB + 1.05, CURB + 1.11, '#2a2b3e', {}); b.faceX(s, x - s * 0.26, z - 0.12, z + 0.12, CURB + 0.8, CURB + 0.95, '#ffffff', {}); cast(x - 0.25, x + 0.25, z - 0.23, z + 0.23, 0, 1.46); }
    function cone(s, z) { const x = s * (RW + 0.35 + rnd() * 1.6); b.cyl(x, CURB, z, 0.17, 0.06, '#2a2b3e', { seg: 6, ink: 0.3 }); b.cyl(x, CURB + 0.06, z, 0.13, 0.5, '#ff7a2a', { seg: 6, r2: 0.03, ink: 0.5 }); b.cyl(x, CURB + 0.26, z, 0.09, 0.1, '#ffffff', { seg: 6, r2: 0.07, cap: false, ink: 0 }); }
    function nobori(s, z, nm) { if (!free(s, z, 0.5)) return; const x = s * (SW - 0.25); b.cyl(x, CURB, z, 0.12, 0.12, '#8a8d9c', { seg: 6, ink: 0.3 }); L.seg(x, CURB, z, x, 4.5, z, '#e9e6de', 0.03); L.seg(x, 4.45, z, x, 4.45, z + 0.55, '#e9e6de', 0.025); b.quad([x, 2.45, z + 0.04], [x, 2.45, z + 0.56], [x - s * 0.06, 4.42, z + 0.56], [x, 4.42, z + 0.04], '#ffffff', { uv: A(nm), double: true, brush: 0.05 }); cast(x - 0.02, x + 0.02, z, z + 0.56, 1.25, 3.25, { noWall: true }); }
    function clockPost(s, z) { if (!free(s, z, 1)) return; const x = s * (RW + 0.9); b.cyl(x, CURB, z, 0.07, 3.4, '#2c2f66', { seg: 6, ink: 0.5 }); b.cyl(x, 3.5, z - 0.09, 0.52, 0.18, '#2c2f66', { seg: 14, axis: 'z', cap2: true, ink: 0.6 }); b.faceZ(1, z + 0.1, x - 0.5, x + 0.5, 3.0, 4.0, '#ffffff', { uv: A('clock'), brush: 0.04, glow: lit('#fff6d8', 0.9) }); b.faceZ(-1, z - 0.1, x - 0.5, x + 0.5, 3.0, 4.0, '#ffffff', { uv: A('clock'), brush: 0.04, glow: lit('#fff6d8', 0.9) }); cast(x - 0.5, x + 0.5, z - 0.09, z + 0.09, 3, 4, { round: true, noWall: true }); cast(x - 0.06, x + 0.06, z - 0.06, z + 0.06, 0, 3, { noWall: true }); gl.sprite(x, 3.5, z + 0.3, 1.3, '#fff0c0', 0.35); }
    function acUnit(x, y, z, s) { b.box(x, y, z, 0.34, 0.56, 0.82, pick(rnd, TP.soft), { ink: 0.5 }); b.faceX(s, x - s * 0.175, z - 0.3, z + 0.12, y + 0.08, y + 0.48, '#8c8f9c', {}); L.seg(x, y + 0.3, z + 0.41, x, y + 0.3 - 1.2, z + 0.5, '#d8d8dc', 0.03); }
    function laundry(s, x, y, z0, z1) {   // 物干し竿と洗濯物
      L.seg(x, y, z0, x, y, z1, '#d9d9de', 0.03); let z = z0 + 0.15; b.sway = [34, Math.floor(rnd() * 255), 0]; b.swT = 0;   // v002：下の辺だけ揺れる（aSway）
      while (z < z1 - 0.5) { const w = 0.34 + rnd() * 0.4, hh = 0.45 + rnd() * 0.45, col = pick(rnd, PAL.laundry); if (rnd() < 0.8) b.quad([x, y - hh, z], [x, y - hh, z + w], [x + (rnd() - 0.5) * 0.06, y - 0.02, z + w], [x, y - 0.02, z], col, { double: true, brush: 0.1, grad: 0.94 }); z += w + 0.08 + rnd() * 0.25; } b.sway = ZERO4; b.swT = -1;
    }
    // 窓の列：道に面した面（x）に、階ごとに並べる
    const WT = ['w_plain', 'w_plain', 'w_grid', 'w_curtain', 'w_curtain', 'w_blind', 'w_dark', 'w_frost', 'w_shut', 'w_cat'];
    function windowsX(s, x, z0, z1, y, wh, o) {
      o = o || {}; const pitch = o.pitch || 2.4, n = Math.max(1, Math.floor((z1 - z0) / pitch)), pad = ((z1 - z0) - n * pitch) / 2, gc = o.glass || pick(rnd, PAL.glass), wset = y > 2.4 && PAL.winSets ? PAL.winSets[(bid * 3 + ci) % PAL.winSets.length] : null;
      for (let k = 0; k < n; k++) { if (rnd() < (o.skip || 0.12)) continue; let nm = o.tile || pick(rnd, WT); if (nm === 'w_cat' && rnd() < 0.7) nm = 'w_plain'; const w = o.w || (nm === 'w_frost' ? 0.7 : 1.15), zc = z0 + pad + (k + 0.5) * pitch, hh = nm === 'w_frost' ? wh * 0.55 : wh, yy = nm === 'w_frost' ? y + wh * 0.4 : y;
        const on = nm === 'w_shut' || nm === 'w_dark' ? 0 : (rnd() < 0.62 ? 0.35 + rnd() * 0.65 : 0); b.faceX(s, x - s * 0.03, zc - w / 2, zc + w / 2, yy, yy + hh, gc, { uv: A(nm), brush: 0.05, glow: on ? lit(wset ? (pick(rnd, PAL.warm), wset[k % wset.length]) : pick(rnd, PAL.warm), on) : null });
        if (on > 0.5 && rnd() < 0.5) gl.wall(s, x - s * 0.06, yy + hh / 2, zc, hh * 0.95, w * 0.95, wset ? wset[0] : '#ffcf80', 0.22);
        if (o.sill && rnd() < 0.6) { b.box(x - s * 0.1, yy - 0.09, zc, 0.2, 0.07, w + 0.16, '#f4f0e6', { ink: 0.3 }); if (rnd() < 0.3) { b.box(x - s * 0.16, yy - 0.02, zc, 0.2, 0.16, w * 0.8, '#b0694f', { ink: 0.3 }); b.blob(x - s * 0.16, yy + 0.22, zc, 0.16, 0.14, w * 0.42, pick(rnd, PAL.green), { lo: true, ink: 0.25 }, rnd); } }
      }
    }
    function windowsZ(dir, z, x0, x1, y, wh) { const n = Math.max(1, Math.floor((x1 - x0) / 3.2)), gc = pick(rnd, PAL.glass); for (let k = 0; k < n; k++) { if (rnd() < 0.35) continue; const xc = x0 + (k + 0.5) * (x1 - x0) / n, on = rnd() < 0.5 ? 0.4 + rnd() * 0.6 : 0; b.faceZ(dir, z + dir * 0.03, xc - 0.5, xc + 0.5, y, y + wh, gc, { uv: A(pick(rnd, WT.slice(0, 8))), brush: 0.05, glow: on ? lit(pick(rnd, PAL.warm), on) : null }); } }
    function stain(s, x, z0, z1, ytop, wall) { const w = 0.9 + rnd() * 1.2, zc = z0 + w / 2 + rnd() * Math.max(0.1, z1 - z0 - w), hh = 0.8 + rnd() * 1.4; b.faceX(s, x - s * 0.02, zc - w / 2, zc + w / 2, ytop - hh, ytop, mixHex(wall, '#7d7fa6', 0.08 + rnd() * 0.07), { uv: A('drip' + Math.floor(rnd() * 2)), brush: 0.1 }); }
    function graffiti(s, x, z, y, sz, nm) { b.faceX(s, x - s * 0.025, z - sz / 2, z + sz / 2, y, y + sz / AT[nm][4], '#ffffff', { uv: A(nm), brush: 0.12 }); }
    function body(s, u0, w, z0, z1, h, wall, o) {   // 建物の本体。戻り値＝道側の面の x
      o = o || {}; const id = bid++, xf = s * (SW + u0), xc = s * (SW + u0 + w / 2); b.occ = 0;
      b.box(xc, CURB, (z0 + z1) / 2, w, h, z1 - z0, wall, { grad: 0.86, brush: 0.2, ink: 0.75, top: o.roof || '#b9b6c2' }); b.occ = 1;
      // 腰壁（色違いの帯）と雨だれ
      if (o.base !== false) b.box(xc, CURB, (z0 + z1) / 2, w + 0.06, 0.55 + rnd() * 0.3, z1 - z0 + 0.06, mixHex(wall, '#8a86a0', 0.35), { brush: 0.2, ink: 0.3 });
      cast(xf, s * (SW + u0 + w), z0, z1, 0, h + CURB, { id, big: true, body: true }); walls.push({ s, x: xf, z0, z1, y0: CURB, y1: h + CURB, id, w, col: wall, kind: o.roof ? 'apt' : (o.base === false ? 'shop' : 'house') });
      const ns = Math.floor(rnd() * 3); for (let k = 0; k < ns; k++) stain(s, xf, z0, z1, h + CURB - 0.02, wall);
      L.seg(xf - s * 0.05, CURB, z1 - 0.15, xf - s * 0.05, h + CURB, z1 - 0.15, TP.pipe, 0.05);   // 雨どい（v002：区画の色）
      return { xf, xc, id };
    }
    function parapet(xc, zc, w, d, h, col) { b.box(xc, h, zc, w + 0.3, 0.26, d + 0.3, col || '#fbf7ee', { ink: 0.55, brush: 0.1 }); }
    function gable(s, xc, zc, w, d, y, rise, col, id) {   // 切妻屋根（棟は道と平行）。軒が出る
      const ov = 0.45, x0 = xc - w / 2 - ov, x1 = xc + w / 2 + ov, z0 = zc - d / 2 - ov * 0.6, z1 = zc + d / 2 + ov * 0.6, th = 0.14;
      b.quad([x0, y, z1], [xc, y + rise, z1], [xc, y + rise, z0], [x0, y, z0], col, { brush: 0.22, ink: 0.6, double: true }); b.quad([xc, y + rise, z1], [x1, y, z1], [x1, y, z0], [xc, y + rise, z0], col, { brush: 0.22, ink: 0.6, double: true });
      const wc = '#f6f0e4'; b.tri([xc - w / 2, y, zc + d / 2], [xc + w / 2, y, zc + d / 2], [xc, y + rise * (w / (w + ov * 2)), zc + d / 2], wc, { brush: 0.15 }); b.tri([xc + w / 2, y, zc - d / 2], [xc - w / 2, y, zc - d / 2], [xc, y + rise * (w / (w + ov * 2)), zc - d / 2], wc, { brush: 0.15 });
      b.box(xc, y + rise - 0.02, zc, 0.3, 0.14, z1 - z0, mixHex(col, '#1b1c4a', 0.3), { ink: 0.4 });
      cast(x0, x1, z0, z1, y - 0.1, y + 0.05, { id }); cast(xc - 0.2, xc + 0.2, z0, z1, y, y + rise, { id, noWall: true });
    }
    // ── 敷地の種類 ──
    function house(s, z0, z1) {
      const set = 1.3 + rnd() * 1.2, h = 5.5 + rnd() * 1.0, w = 7 + rnd() * 2, wall = pick(rnd, PAL.walls), roof = pick(rnd, PAL.roofs), za = z0 + 0.5, zb = z1 - 0.5, B = body(s, set, w, za, zb, h, wall), xf = B.xf;
      gable(s, B.xc, (za + zb) / 2, w, zb - za, h + CURB, 1.5 + rnd() * 0.8, roof, B.id);
      windowsX(s, xf, za + 0.4, zb - 0.4, CURB + 3.5, 1.3, { sill: true, pitch: 2.2 });
      // 1階：戸・窓・庇
      const dz = za + 1.2 + rnd() * (zb - za - 2.4); b.faceX(s, xf - s * 0.03, dz - 0.5, dz + 0.5, CURB + 0.05, CURB + 2.15, roof, { uv: A('door'), brush: 0.05 }); b.box(xf - s * 0.45, CURB + 2.3, dz, 0.9, 0.1, 1.5, '#f4f0e6', { ink: 0.45 }); cast(xf - s * 0.9, xf, dz - 0.75, dz + 0.75, CURB + 2.3, CURB + 2.4, { id: B.id });
      b.box(xf - s * 0.4, CURB, dz, 0.8, 0.14, 1.2, PAL.concrete, { ink: 0.3 });
      if (dz - za > 3) windowsX(s, xf, za + 0.3, dz - 0.9, CURB + 0.95, 1.25, { sill: true, pitch: 2.1, skip: 0.05 }); if (zb - dz > 3) windowsX(s, xf, dz + 0.9, zb - 0.3, CURB + 0.95, 1.25, { sill: true, pitch: 2.1, skip: 0.05 });
      // 2階のベランダと洗濯物
      if (rnd() < 0.65) { const bz0 = za + 0.3 + rnd() * 1.2, bz1 = Math.min(zb - 0.3, bz0 + 2.6 + rnd() * 2.5), by = CURB + 2.9; b.box(xf - s * 0.5, by, (bz0 + bz1) / 2, 1.0, 0.12, bz1 - bz0, '#eeeae2', { ink: 0.5 }); b.box(xf - s * 0.97, by + 0.12, (bz0 + bz1) / 2, 0.06, 0.95, bz1 - bz0, pick(rnd, ['#fbf7ee', '#dfe6ee', wall]), { ink: 0.55, brush: 0.12 }); cast(xf - s * 1.0, xf, bz0, bz1, by, by + 1.05, { id: B.id }); if (rnd() < 0.75) laundry(s, xf - s * 0.75, by + 1.75, bz0 + 0.15, bz1 - 0.15); L.seg(xf - s * 0.75, by + 1.0, bz0 + 0.1, xf - s * 0.75, by + 1.8, bz0 + 0.1, '#d9d9de', 0.03); L.seg(xf - s * 0.75, by + 1.0, bz1 - 0.1, xf - s * 0.75, by + 1.8, bz1 - 0.1, '#d9d9de', 0.03); }
      if (rnd() < 0.7) acUnit(xf - s * 0.2, CURB, zb - 0.7, s);
      windowsZ(1, zb, Math.min(xf, xf + s * w) + 0.8, Math.max(xf, xf + s * w) - 0.8, CURB + 3.5, 1.2);
      // 塀・門・郵便受け・鉢
      const wx = s * (SW + 0.12), wh = 1.05 + rnd() * 0.4, wc = pick(rnd, ['#d6d2cc', '#e9e2d4', '#c9c6c4']), gz = dz + (rnd() - 0.5) * 0.6;
      [[z0 + 0.1, gz - 0.65], [gz + 0.65, z1 - 0.1]].forEach(([a, c]) => { if (c - a < 0.4) return; b.box(wx, CURB, (a + c) / 2, 0.16, wh, c - a, wc, { brush: 0.25, ink: 0.6, grad: 0.9 }); b.box(wx, CURB + wh, (a + c) / 2, 0.24, 0.07, c - a + 0.06, '#f1ede4', { ink: 0.3 }); cast(wx - 0.1, wx + 0.1, a, c, 0, wh + CURB + 0.07);
        const n = Math.floor((c - a) / 1.3); for (let k = 0; k < n; k++) { const zc = a + (k + 0.5) * (c - a) / n; b.faceX(s, wx - s * 0.085, zc - 0.6, zc + 0.6, CURB + 0.1, CURB + 0.7, mixHex(wc, '#7a78a0', 0.4), { uv: A('blocks'), brush: 0 }); }
        if (rnd() < 0.35) b.faceX(s, wx - s * 0.09, a + 0.2, Math.min(c - 0.1, a + 1.3), CURB + 0.2, CURB + 0.2 + 1.1 * 0.4, '#ffffff', { uv: A('g_tag'), brush: 0.1 }); });
      b.box(wx, CURB + wh - 0.42, gz + 0.9, 0.2, 0.26, 0.36, roof, { ink: 0.4 });
      if (rnd() < 0.6) tree(s * (SW + 0.75 + rnd() * 0.3), rnd() < 0.5 ? za + 0.9 : zb - 0.9, 2.2 + rnd() * 1.2, 0.62 + rnd() * 0.25);
      const np = Math.floor(rnd() * 4); for (let k = 0; k < np; k++) { const pz = z0 + 0.5 + rnd() * (z1 - z0 - 1); if (Math.abs(pz - gz) > 0.9 && free(s, pz, 0.5)) plant(s, pz, rnd() < 0.3); }
      if (rnd() < 0.3) bicycle(s, (z0 + z1) / 2 + (rnd() - 0.5) * 3, (rnd() - 0.5) * 0.4);
    }
    function apartment(s, z0, z1, o) {
      o = o || {}; const fl = o.floors || 3 + Math.floor(rnd() * 3), fh = 2.9, h = fl * fh + 0.5, w = 9 + rnd() * 3, wall = pick(rnd, PAL.walls), za = z0 + 0.35, zb = z1 - 0.35, B = body(s, 0.5, w, za, zb, h, wall, { roof: '#aeb0c0' }), xf = B.xf, zc = (za + zb) / 2;
      parapet(B.xc, zc, w, zb - za, h + CURB); cast(xf - s * 0.15, xf, za, zb, h + CURB, h + CURB + 0.26, { id: B.id });
      const rc = pick(rnd, ['#fbf7ee', '#dfe6ee', '#cfd6e6', mixHex(wall, '#ffffff', 0.4)]), bars = rnd() < 0.45, units = Math.max(2, Math.round((zb - za) / 3.3)), uw = (zb - za) / units;
      const wset = PAL.winSets ? PAL.winSets[(B.id + ci) % PAL.winSets.length] : null;
      for (let f = 1; f < fl; f++) { const by = CURB + f * fh;
        b.box(xf - s * 0.55, by - 0.14, zc, 1.1, 0.14, zb - za, '#eeeae2', { ink: 0.5 }); cast(xf - s * 1.1, xf, za, zb, by - 0.14, by + (bars ? 0 : 1.0), { id: B.id });
        if (bars) { L.seg(xf - s * 1.06, by + 1.0, za, xf - s * 1.06, by + 1.0, zb, '#e9e9ee', 0.045); L.seg(xf - s * 1.06, by + 0.5, za, xf - s * 1.06, by + 0.5, zb, '#e9e9ee', 0.02); for (let z = za; z <= zb + 0.01; z += 0.42) L.seg(xf - s * 1.06, by, z, xf - s * 1.06, by + 1.0, z, '#e9e9ee', 0.02); }
        else b.box(xf - s * 1.07, by, zc, 0.06, 1.0, zb - za, rc, { ink: 0.55, brush: 0.14, grad: 0.92 });
        for (let u = 0; u < units; u++) { const ua = za + u * uw, uc = ua + uw / 2; if (u) b.box(xf - s * 0.55, by, ua, 1.0, fh - 0.2, 0.06, '#e6e2da', { ink: 0.3 });
          const on = rnd() < 0.6 ? 0.3 + rnd() * 0.7 : 0; b.faceX(s, xf - s * 0.03, uc - uw * 0.36, uc + uw * 0.36, by + 0.05, by + 2.05, pick(rnd, PAL.glass), { uv: A('w_wide'), brush: 0.05, glow: on ? lit(wset ? (pick(rnd, PAL.warm), wset[(u + f) % wset.length]) : pick(rnd, PAL.warm), on) : null }); if (on > 0.55) gl.wall(s, xf - s * 0.08, by + 1.05, uc, 1.3, uw * 0.42, wset ? wset[0] : '#ffcf80', wset ? 0.3 : 0.2);
          const q = rnd(); if (q < 0.4) laundry(s, xf - s * 0.82, by + 1.95, ua + 0.25, ua + uw - 0.25); else if (q < 0.55) b.box(xf - s * 1.07, by + 0.62, uc, 0.2, 0.5, 1.3 + rnd() * 0.6, pick(rnd, TP.prop), { ink: 0.45, brush: 0.1 });
          if (rnd() < 0.45) acUnit(xf - s * 0.3, by, ua + uw - 0.6, s); if (rnd() < 0.25) { b.cyl(xf - s * 0.85, by, ua + 0.4, 0.12, 0.2, '#c9795a', { seg: 5, ink: 0.3 }); b.blob(xf - s * 0.85, by + 0.42, ua + 0.4, 0.22, 0.26, 0.22, pick(rnd, PAL.green), { lo: true, ink: 0.3 }, rnd); } }
      }
      // 1階：入口の庇、窓、自転車、自販機
      const ez = za + 1.4 + rnd() * (zb - za - 2.8); b.box(xf - s * 0.7, CURB + 2.5, ez, 1.4, 0.16, 2.4, mixHex(wall, '#5a5f8a', 0.5), { ink: 0.5 }); cast(xf - s * 1.4, xf, ez - 1.2, ez + 1.2, CURB + 2.5, CURB + 2.66, { id: B.id }); b.faceX(s, xf - s * 0.03, ez - 0.75, ez + 0.75, CURB + 0.02, CURB + 2.3, '#9fb6d6', { uv: A('w_wide'), glow: lit('#ffe9b0', 0.8) }); gl.pool(xf - s * 1.3, CURB + 0.03, ez, 1.8, 1.8, '#ffe2a0', 0.25);
      if (ez - za > 3.2) windowsX(s, xf, za + 0.3, ez - 1.0, CURB + 1.0, 1.2, { pitch: 2.3 }); if (zb - ez > 3.2) windowsX(s, xf, ez + 1.0, zb - 0.3, CURB + 1.0, 1.2, { pitch: 2.3 });
      for (let f = 0; f < fl; f++) windowsZ(1, zb, Math.min(xf, xf + s * w) + 1, Math.max(xf, xf + s * w) - 1, CURB + f * fh + 1.0, 1.2);
      // 屋上：貯水槽・アンテナ・手すり
      const ry = h + CURB + 0.26; if (rnd() < 0.7) { const tx = B.xc + (rnd() - 0.5) * 3, tz = zc + (rnd() - 0.5) * (zb - za - 3); b.box(tx, ry, tz, 1.6, 0.5, 1.6, '#8a8d9c', { ink: 0.3 }); b.cyl(tx, ry + 0.5, tz, 0.8, 1.3, '#dfe2ea', { seg: 9, ink: 0.6 }); b.cyl(tx, ry + 1.3, tz, 0.82, 0.24, TP.acc[bid % 3], { seg: 9, cap: false, ink: 0 }); cast(tx - 0.8, tx + 0.8, tz - 0.8, tz + 0.8, ry, ry + 1.8, { round: true, noWall: true }); }
      if (rnd() < 0.8) { const ax = xf + s * (0.8 + rnd() * 2), az = za + 1 + rnd() * (zb - za - 2); L.seg(ax, ry, az, ax, ry + 2.6, az, '#5a5f7a', 0.03); for (let k = 0; k < 4; k++) L.seg(ax, ry + 1.5 + k * 0.3, az - 0.5 + k * 0.08, ax, ry + 1.5 + k * 0.3, az + 0.5 - k * 0.08, '#5a5f7a', 0.02); }
      L.seg(xf - s * 0.1, ry + 0.7, za, xf - s * 0.1, ry + 0.7, zb, '#d8d8de', 0.03); for (let z = za; z <= zb; z += 1.6) L.seg(xf - s * 0.1, ry, z, xf - s * 0.1, ry + 0.7, z, '#d8d8de', 0.025);
      if (rnd() < 0.5) bicycle(s, za + 1 + rnd() * 2, (rnd() - 0.5) * 0.5); if (rnd() < 0.5) bicycle(s, zb - 1 - rnd() * 2, (rnd() - 0.5) * 0.5); if (rnd() < 0.4) vending(s, ez + (rnd() < 0.5 ? -2.2 : 2.2));
      if (rnd() < 0.5) graffiti(s, xf, za + 1.1 + rnd(), CURB + 0.5, 1.2, pick(rnd, th.crews));
      const np = Math.floor(rnd() * 3); for (let k = 0; k < np; k++) { const pz = z0 + 0.5 + rnd() * (z1 - z0 - 1); if (Math.abs(pz - ez) > 1.2 && free(s, pz, 0.5)) plant(s, pz, rnd() < 0.4); }
    }
    function shop(s, z0, z1) {
      const h = 6.2 + rnd() * 1.8, w = 8 + rnd() * 2, wall = pick(rnd, PAL.walls), za = z0 + 0.25, zb = z1 - 0.25, B = body(s, 0.25, w, za, zb, h, wall, { base: false }), xf = B.xf, zc = (za + zb) / 2;
      parapet(B.xc, zc, w, zb - za, h + CURB);
      const closed = rnd() < 0.3, ac = pick(rnd, TP.acc); shopDress(s, xf, za, zb, closed);
      // 店先：ガラス／シャッター、庇（縞）、看板
      if (closed) { b.faceX(s, xf - s * 0.03, za + 0.5, zb - 0.5, CURB + 0.05, CURB + 2.7, '#dcdce2', { uv: A('shutter'), brush: 0.12 }); graffiti(s, xf - s * 0.02, zc + (rnd() - 0.5) * 2, CURB + 0.5, 1.9, pick(rnd, th.crews)); if (rnd() < 0.6) b.faceX(s, xf - s * 0.05, za + 0.8, za + 0.8 + 2.0, CURB + 1.7, CURB + 2.5, '#ffffff', { uv: A('g_tag') }); }
      else { { const nst = Math.max(1, Math.round((zb - za - 1) / 4.6)), stw = (zb - za - 1) / nst; for (let k = 0; k < nst; k++) b.faceX(s, xf - s * 0.03, za + 0.5 + k * stw, za + 0.5 + (k + 1) * stw, CURB + 0.05, CURB + 2.7, '#b4d4ec', { uv: A('store' + Math.floor(rnd() * 2)), glow: lit(pick(rnd, ['#fff0c4', '#ffe2a0', '#f4fbff']), 1), brush: 0.05 }); } gl.wall(s, xf - s * 0.1, CURB + 1.4, zc, 2.3, (zb - za) * 0.6, '#ffd890', 0.4); shine(s, xf, zc, (zb - za) * 0.5, '#ffd48a', 1); }
      const n = Math.max(4, Math.round((zb - za) / 0.85)), sw = (zb - za) / n, ay = CURB + 2.95;
      for (let k = 0; k < n; k++) { const a = za + k * sw, col = k % 2 ? '#fbf7ee' : ac, ao = TP.glowK >= 1 && !closed ? { double: true, brush: 0.1, glow: [k % 2 ? '#cfc6e8' : ac, k % 2 ? 0.1 : 0.17] } : { double: true, brush: 0.1 };   // 夜：開いている店の庇は店の灯りで色が出る
        b.quad(s > 0 ? [xf - 1.3, ay - 0.45, a] : [xf + 1.3, ay - 0.45, a + sw], s > 0 ? [xf - 1.3, ay - 0.45, a + sw] : [xf + 1.3, ay - 0.45, a], s > 0 ? [xf, ay + 0.2, a + sw] : [xf, ay + 0.2, a], s > 0 ? [xf, ay + 0.2, a] : [xf, ay + 0.2, a + sw], col, ao); b.faceX(s, xf - s * 1.3, a, a + sw, ay - 0.72, ay - 0.45, col, ao); }
      cast(xf - s * 1.3, xf, za, zb, ay - 0.6, ay + 0.2, { id: B.id });
      const bn = pick(rnd, th.banners), bw = Math.min(zb - za - 0.6, 4.4); b.box(xf - s * 0.1, CURB + 3.45, zc, 0.16, bw / 4 + 0.16, bw + 0.16, '#3a3d5e', { ink: 0.5 }); b.faceX(s, xf - s * 0.19, zc - bw / 2, zc + bw / 2, CURB + 3.53, CURB + 3.53 + bw / 4, '#ffffff', { uv: A(bn), brush: 0.06, glow: lit('#fff6dc', 0.9) });
      // 袖看板（縦）
      const vs = pick(rnd, th.signs), vz = rnd() < 0.5 ? za + 0.5 : zb - 0.5; b.box(xf - s * 0.6, CURB + 4.3, vz, 0.9, 0.9, 0.16, '#3a3d5e', { ink: 0.55 }); b.faceZ(1, vz + 0.085, xf - s * 0.6 - 0.42, xf - s * 0.6 + 0.42, CURB + 4.34, CURB + 5.16, '#ffffff', { uv: A(vs), glow: lit('#fff6dc', 1) }); b.faceZ(-1, vz - 0.085, xf - s * 0.6 - 0.42, xf - s * 0.6 + 0.42, CURB + 4.34, CURB + 5.16, '#ffffff', { uv: A(vs), glow: lit('#fff6dc', 1) }); cast(xf - s * 1.05, xf - s * 0.15, vz - 0.08, vz + 0.08, CURB + 4.3, CURB + 5.2, { id: B.id }); gl.sprite(xf - s * 0.6, CURB + 4.75, vz + 0.3, 1.5, '#ffe0a0', 0.4);
      windowsX(s, xf, za + 0.5, zb - 0.5, CURB + 4.3 + (h > 7 ? 0.4 : 0), 1.25, { sill: true, pitch: 2.3 });
      windowsZ(1, zb, Math.min(xf, xf + s * w) + 1, Math.max(xf, xf + s * w) - 1, CURB + 4.2, 1.2);
      if (rnd() < 0.7) vending(s, rnd() < 0.5 ? za + 0.9 : zb - 0.9); if (rnd() < 0.5) nobori(s, zc + (rnd() - 0.5) * 3, pick(rnd, ['n_koori', 'n_uri', 'n_tomaruna'])); if (rnd() < 0.5) bicycle(s, zc + (rnd() - 0.5) * 4, 0.3);
      if (!closed && rnd() < 0.6) { const kz = zc + (rnd() - 0.5) * 2; if (free(s, kz, 1.6)) { for (let k = 0; k < 3; k++) { b.box(s * (SW - 0.35), CURB, kz - 0.5 + k * 0.5, 0.5, 0.3, 0.44, pick(rnd, TP.crate), { ink: 0.4 }); for (let j = 0; j < 3; j++) b.blob(s * (SW - 0.35) + (rnd() - 0.5) * 0.3, CURB + 0.36, kz - 0.5 + k * 0.5 + (rnd() - 0.5) * 0.3, 0.09, 0.08, 0.09, pick(rnd, ['#ff8a3c', '#e2483d', '#b6e62e', '#ff8fc0']), { lo: true, ink: 0.2, th: 0 }, rnd); } } }
      if (rnd() < 0.5) { const cz = rnd() < 0.5 ? za + 2 : zb - 2; b.cyl(xf - s * 0.14, CURB + 5.4, cz, 0.36, 0.1, '#2c2f66', { seg: 12, axis: 'x', ink: 0.5, cap2: true }); b.faceX(s, xf - s * (s > 0 ? 0.15 : 0.15) - s * 0.0, cz - 0.34, cz + 0.34, CURB + 5.06, CURB + 5.74, '#ffffff', { uv: A('clock'), brush: 0.03 }); }
    }
    function konbini(s, z0, z1) {
      let bw0;
      const h = 3.7, w = 10, za = z0 + 0.2, zb = z1 - 0.2, B = body(s, 0.6, w, za, zb, h, '#f4f4f2', { base: false, roof: '#c9c9d2' }), xf = B.xf, zc = (za + zb) / 2;
      { const nst = Math.max(1, Math.round((bw0 = zb - za - 0.6) / 4.6)), stw = bw0 / nst; for (let k = 0; k < nst; k++) b.faceX(s, xf - s * 0.03, za + 0.3 + k * stw, za + 0.3 + (k + 1) * stw, CURB + 0.35, CURB + 2.75, '#b9dcf2', { uv: A('store1'), glow: lit('#f6fbff', 1), brush: 0.04 }); } const bw = zb - za; b.box(xf - s * 0.12, CURB + 2.85, zc, 0.24, 0.82, bw + 0.1, '#ffffff', { ink: 0.55 });
      for (let k = 0; k < Math.ceil(bw / 5.2); k++) { const a = za + k * 5.2, c2 = Math.min(zb, a + 5.2); b.faceX(s, xf - s * 0.25, a, c2, CURB + 2.87, CURB + 2.87 + 0.8, '#ffffff', { uv: A('konbini'), glow: lit('#ffffff', 1), brush: 0.03 }); }
      gl.wall(s, xf - s * 0.2, CURB + 1.7, zc, 2.8, bw * 0.6, '#dff2ff', 0.5); shine(s, xf, zc, bw * 0.5, '#d8eeff', 1.3); gl.sprite(xf - s * 0.4, CURB + 3.2, zc, 5, '#cfeaff', 0.3);
      cast(xf - s * 0.24, xf, za, zb, CURB + 2.85, CURB + 3.67, { id: B.id });
      for (let k = 0; k < 2; k++) { const tz = za + 1 + k * 0.6; if (free(s, tz, 0.5)) b.box(s * (SW + 0.3), CURB, tz, 0.44, 0.85, 0.5, k ? '#3aa86b' : '#8a8d9c', { ink: 0.5 }); }
      bicycle(s, zb - 1.6, 0.25); if (rnd() < 0.7) bicycle(s, zb - 2.6, 0.2); nobori(s, za + 2.4, 'n_uri'); vending(s, zb - 4.4);
      // 奥に高い建物（夜空の下の黒い塊）
      b.occ = 0; { const bh2 = 14 + rnd() * 6; b.box(s * (SW + 16), CURB, zc, 9, bh2, bw - 2, pick(rnd, PAL.walls), { grad: 0.85, brush: 0.2, ink: 0.6 }); backWin(s, s * (SW + 11.5), zc - bw / 2 + 1.4, zc + bw / 2 - 1.4, bh2); } b.occ = 1;
    }
    function backWin(s, xf, za, zb, bh) { const st = PAL.winSets; if (!st) return; const ws2 = st[(bid * 5 + ci) % st.length]; let f = 0;   // 妥協返済 D2：夜、奥の建物の窓の灯り（建物ごとに1組の色。乱数は使わない＝既存の並びを変えない）
      for (let y = CURB + 3.4; y < bh - 1.2; y += 3, f++) { let k = 0; for (let z = za + 1.2; z < zb - 1.2; z += 2.7, k++) { if ((k * 7 + f * 3 + ci + bid) % 5 > 2) continue; const c = ws2[(k + f) % ws2.length]; b.faceX(s, xf - s * 0.04, z - 0.85, z + 0.85, y, y + 1.6, '#9fb8dc', { uv: A((k + f) % 3 ? 'w_plain' : 'w_grid'), brush: 0.03, glow: [c, 1] }); } } }
    function gapLot(s, z0, z1) {   // 空き地・駐輪場・小さな公園：フェンス、木、時計
      const x = s * (SW + 0.2), kind = rnd(); for (let z = z0 + 0.2; z <= z1 - 0.1; z += 1.8) { L.seg(x, CURB, z, x, CURB + 1.5, z, '#8f93a8', 0.04); } L.seg(x, CURB + 1.5, z0 + 0.2, x, CURB + 1.5, z1 - 0.2, '#8f93a8', 0.04); L.seg(x, CURB + 0.75, z0 + 0.2, x, CURB + 0.75, z1 - 0.2, '#a9adc0', 0.02); L.seg(x, CURB + 0.15, z0 + 0.2, x, CURB + 0.15, z1 - 0.2, '#a9adc0', 0.02);
      for (let z = z0 + 0.2; z < z1 - 0.5; z += 0.45) { L.seg(x, CURB + 0.15, z, x, CURB + 1.5, z + 0.45, '#b3b7c8', 0.008); L.seg(x, CURB + 0.15, z + 0.45, x, CURB + 1.5, z, '#b3b7c8', 0.008); }
      const nt = 1 + Math.floor(rnd() * 3); for (let k = 0; k < nt; k++) tree(s * (SW + 2 + rnd() * 5), z0 + 1.5 + rnd() * (z1 - z0 - 3), 2.8 + rnd() * 2.2, 0.9 + rnd() * 0.6);
      for (let k = 0; k < 3; k++) { const hz = z0 + 1 + rnd() * (z1 - z0 - 2); b.blob(s * (SW + 1 + rnd() * 2), CURB + 0.45, hz, 0.9, 0.6, 1.2 + rnd(), pick(rnd, PAL.green), { ink: 0.4, jit: 0.25 }, rnd); }
      if (kind < 0.5) b.faceX(s, x - s * 0.03, (z0 + z1) / 2 - 0.42, (z0 + z1) / 2 + 0.42, CURB + 0.5, CURB + 1.34, '#ffffff', { uv: A(rnd() < 0.5 ? 'jokou' : 'tomaruna'), double: true });
      b.occ = 0; const bh = 9 + rnd() * 9; b.box(s * (SW + 17), CURB, (z0 + z1) / 2, 10, bh, z1 - z0 + 3, pick(rnd, PAL.walls), { grad: 0.85, brush: 0.2, ink: 0.6 }); backWin(s, s * (SW + 12), z0 - 1, z1 + 1, bh); b.occ = 1; cast(s * (SW + 12), s * (SW + 22), z0 - 1.5, z1 + 1.5, 0, bh, { big: true, body: true, id: bid++ });
      if (rnd() < 0.7) bicycle(s, z0 + 1.2 + rnd() * 2, 0.2); if (rnd() < 0.5) vending(s, z1 - 1.2); if (rnd() < 0.5) cone(s, (z0 + z1) / 2);
    }
    function viaduct(s, z0, z1, first) {   // 環状線の高架（夕の区画）。橋脚・桁・防音壁・架線柱。下はフェンスと落書き
      const xa = s * (SW - 0.6), xb = s * (SW + 8.6), xc = (xa + xb) / 2, dy = 6.4, dt = 1.3, zc = (z0 + z1) / 2, cc = '#c9c4c0'; b.occ = 0;
      b.box(xc, dy, zc, Math.abs(xb - xa), dt, z1 - z0, cc, { brush: 0.25, ink: 0.7, grad: 0.9, bottom: true }); b.box(xa + s * 0.1, dy + dt, zc, 0.2, 1.1, z1 - z0, '#dcd8d2', { brush: 0.2, ink: 0.5 }); b.box(xb - s * 0.1, dy + dt, zc, 0.2, 1.1, z1 - z0, '#dcd8d2', { brush: 0.2, ink: 0.4 });
      cast(xa, xb, z0, z1, dy, dy + dt + 1.1, { big: true, id: bid++ });
      for (let z = z0 + 5; z < z1; z += 10) { for (const px of [xa + s * 1.0, xb - s * 1.0]) { b.box(px, CURB, z, 1.3, dy - CURB, 1.5, cc, { brush: 0.3, ink: 0.75, grad: 0.85 }); cast(px - 0.65, px + 0.65, z - 0.75, z + 0.75, 0, dy, { big: true, id: bid++ }); } b.box(xc, dy - 0.9, z, Math.abs(xb - xa) - 0.4, 0.9, 1.3, cc, { brush: 0.25, ink: 0.5 });
        const px = xa + s * 1.0; b.occ = 1; if (rnd() < 0.8) graffiti(s, px - s * 0.65, z, CURB + 0.5 + rnd() * 0.6, 1.25, pick(rnd, th.crews)); if (rnd() < 0.7) b.faceZ(1, z + 0.76, px - 0.25, px + 0.25, CURB + 1.2, CURB + 1.89, '#ffffff', { uv: A('poster_' + pick(rnd, ['p1', 'p2', 'p3'])), brush: 0.1 }); stain(s, px - s * 0.65, z - 0.7, z + 0.7, dy - 0.9, cc); b.occ = 0;
        // 架線柱
        L.seg(xa + s * 0.3, dy + dt, z, xa + s * 0.3, dy + dt + 5, z, '#5a5870', 0.09); L.seg(xb - s * 0.3, dy + dt, z, xb - s * 0.3, dy + dt + 5, z, '#5a5870', 0.09); L.seg(xa + s * 0.3, dy + dt + 4.6, z, xb - s * 0.3, dy + dt + 4.6, z, '#5a5870', 0.07); }
      for (const dx of [2.6, 6.0]) { L.seg(xa + s * dx, dy + dt + 4.1, z0, xa + s * dx, dy + dt + 4.1, z1, PAL.wire, 0.025); L.seg(xa + s * dx, dy + dt + 4.5, z0, xa + s * dx, dy + dt + 4.5, z1, PAL.wire, 0.02); }
      b.occ = 1;
      // 高架下：フェンス、駐輪、倉庫のシャッター
      const fx = s * (SW + 0.15); for (let z = z0; z < z1 - 0.1; z += 2) L.seg(fx, CURB, z, fx, CURB + 1.7, z, '#8f93a8', 0.04); L.seg(fx, CURB + 1.7, z0, fx, CURB + 1.7, z1, '#8f93a8', 0.04); L.seg(fx, CURB + 0.2, z0, fx, CURB + 0.2, z1, '#a9adc0', 0.02); for (let z = z0; z < z1 - 0.3; z += 0.5) { L.seg(fx, CURB + 0.2, z, fx, CURB + 1.7, z + 0.5, '#b3b7c8', 0.008); L.seg(fx, CURB + 0.2, z + 0.5, fx, CURB + 1.7, z, '#b3b7c8', 0.008); }
      for (let z = z0 + 10; z < z1 - 4; z += 10) if (rnd() < 0.6) { const sw2 = 5.5; b.box(s * (SW + 3.4), CURB, z, 5, 3.2, sw2, pick(rnd, ['#d9d2c4', '#c4cbd6', '#e6d6c0']), { brush: 0.2, ink: 0.6, grad: 0.9 }); b.faceX(s, s * (SW + 0.88), z - 2.2, z + 2.2, CURB + 0.05, CURB + 2.7, '#dcdce2', { uv: A('shutter'), brush: 0.1 }); graffiti(s, s * (SW + 0.87), z + (rnd() - 0.5), CURB + 0.4, 2.0, pick(rnd, th.crews)); b.faceX(s, s * (SW + 0.86), z - 2.2, z + 2.2, CURB + 2.75, CURB + 2.75 + 1.1, '#ffffff', { uv: A('b_kanjou'), brush: 0.1, glow: lit('#fff0d0', 0.7) }); }
      // 向こう側の建物（高架の下から夕日が抜ける隙間を残す）
      b.occ = 0; let z = z0; while (z < z1 - 2) { const d = 6 + rnd() * 8, hh = 7 + rnd() * 12; if (rnd() < 0.7) { b.box(s * (SW + 16 + rnd() * 3), CURB, z + d / 2, 9, hh, d - 0.8, pick(rnd, PAL.walls), { grad: 0.85, brush: 0.2, ink: 0.6 }); } z += d; } b.occ = 1;
      for (let k = 0; k < 3; k++) bicycle(s, z0 + 2 + rnd() * (z1 - z0 - 4), (rnd() - 0.5) * 0.5); if (rnd() < 0.8) vending(s, z0 + 3 + rnd() * (z1 - z0 - 6)); if (rnd() < 0.6) cone(s, z0 + rnd() * (z1 - z0));
    }
    function fumikiri(z) {   // 踏切：線路、遮断機（上がったまま）、警報機
      for (const dz of [-0.72, 0.72]) { b.ground(0, z + dz, RW * 2 + 5, 0.1, 0.03, '#6a6c80', { brush: 0.1 }); b.ground(0, z + dz, RW * 2 + 5, 0.34, 0.012, '#8f8ea3', { brush: 0.2 }); } b.ground(0, z, RW * 2, 2.6, 0.009, '#b9b3ae', { brush: 0.25 });
      for (let k = 0; k < 9; k++) b.ground(-RW + 0.5 + k * 1.05, z, 0.9, 1.2, 0.011, '#9a8f86', { brush: 0.3 });
      [-1, 1].forEach((s) => { const x = s * (RW + 0.5), zz = z + s * 1.9; b.cyl(x, CURB, zz, 0.09, 4.3, '#f1eee4', { seg: 6, ink: 0.5 }); for (let k = 0; k < 5; k++) b.cyl(x, CURB + 0.4 + k * 0.8, zz, 0.095, 0.4, '#2a2b3e', { seg: 6, cap: false, ink: 0 });
        b.faceZ(1, zz + 0.1, x - 0.6, x + 0.6, 3.3, 4.5, '#ffffff', { uv: A('fumikiri'), double: true }); b.box(x, 2.75, zz + 0.1, 0.95, 0.3, 0.1, '#2a2b3e', { ink: 0.4 });
        for (const dx of [-0.3, 0.3]) { b.cyl(x + dx, 2.9, zz - 0.02, 0.13, 0.05, '#ff4a3a', { seg: 8, axis: 'z', ink: 0, glow: lit('#ff5a3a', 1), mode: 1, cap2: true }); gl.sprite(x + dx, 2.9, zz - 0.2, 0.9, '#ff5030', 0.8); }
        // 遮断桿（黄黒の縞、斜めに上がっている）
        const bx = x + s * 0.5, n = 7, len = 4.6, ang = 1.15; b.box(bx, CURB, zz, 0.36, 1.1, 0.36, '#e9e6de', { ink: 0.5 });
        for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, c0 = Math.cos(ang), s0 = Math.sin(ang); const P = (t) => [bx - s * c0 * len * t, CURB + 1.0 + s0 * len * t, zz]; const a = P(t0), c = P(t1); L.seg(a[0], a[1], a[2], c[0], c[1], c[2], k % 2 ? '#2a2b3e' : '#f1eee4', 0.09); }
        cast(x - 0.1, x + 0.1, zz - 0.1, zz + 0.1, 0, 4.4, { noWall: true }); });
    }

    // ── v002（COL）：色の小物（docs/64 §5 の24種）。箱・板・円柱だけで、区画の solid／線の束に合成（描画は増えない）。揺れる物・回る物は aSway（墨線なし）。差し色はかたまりで、足元（〜0.8m）か頭上（2.5m〜）へ ──
    const R2 = U.rng(seed * 13 + 71), GK = TP.glowK, gA = (hex, a) => (GK ? { glow: [hex, a === undefined ? 0.2 : a] } : null), QO = (o, hex, a) => Object.assign(o, gA(hex, a));
    const SWY = (amp, kind, xdir) => { b.sway = [Math.round(amp / 0.6 * 255), Math.floor(R2() * 255), kind || 0, xdir ? 255 : 0]; }, SW0 = () => { b.sway = ZERO4; b.swT = -1; };
    const flag3 = (a, c, tip, hex) => { const o = QO({ brush: 0.05 }, hex); b.tri(a, c, tip, hex, o); b.sw[(b.cnt - 3) * 4] = b.sw[(b.cnt - 2) * 4] = 0; b.tri(c, a, tip, hex, o); b.sw[(b.cnt - 3) * 4] = b.sw[(b.cnt - 2) * 4] = 0; };   // 三角の旗（先だけ揺れる）
    function bunting(z, y) { const x0 = -(SW + 0.5), x1 = SW + 0.5, n = 15, P = (t) => [x0 + (x1 - x0) * t, y - 2.6 * t * (1 - t), z], pts = []; for (let k = 0; k <= n; k++) pts.push(P(k / n)); L.path(pts, '#e9e6de', 0.016);   // 万国旗（道をまたぐ）
      const cols = TP.acc.concat(TP.flower[0], '#ffffff'); SWY(0.1); for (let k = 0; k < n; k++) { const a = P((k + 0.14) / n), c = P((k + 0.86) / n), m = P((k + 0.5) / n); flag3(a, c, [m[0], m[1] - 0.86, m[2]], cols[k % cols.length]); } SW0(); }
    function lantern(x, y, z, r) { b.cyl(x, y, z, r * 0.82, r * 2.1, TP.lamp, { seg: 5, r2: r * 0.82, ink: 0, mode: 1, glow: GK ? [TP.lamp, 1] : null, cap2: true, top: '#2a2b3e' }); }   // 提灯（夕・夜は発光）
    function lanternsX(z, y) { const x0 = -(SW + 0.5), x1 = SW + 0.5, n = 6, pts = []; for (let k = 0; k <= n; k++) { const t = k / n; pts.push([x0 + (x1 - x0) * t, y - 2.2 * t * (1 - t), z]); } L.path(pts, '#3a3d5e', 0.02); for (let k = 1; k < n; k++) { const p = pts[k]; lantern(p[0], p[1] - 0.5, p[2], 0.21); if (GK && k % 2) gl.sprite(p[0], p[1] - 0.3, p[2], 1.4, TP.lamp, 0.5 * GK); } }
    function lanternsZ(x, y, z0, z1, pitch) { const n = Math.max(2, Math.floor((z1 - z0) / (pitch || 1.6))); L.seg(x, y, z0, x, y, z1, '#3a3d5e', 0.018); for (let k = 0; k < n; k++) { const z = z0 + (k + 0.5) * (z1 - z0) / n; lantern(x, y - 0.48, z, 0.17); if (GK && k % 2 === 0) gl.sprite(x, y - 0.3, z, 1.2, TP.lamp, 0.45 * GK); } }
    function noboriRow(s, z, n) { if (!free(s, z + (n - 1) * 0.6, n * 1.2 + 0.2)) return false; const x = s * (SW - 0.25);   // のぼり旗の列（旗は道の先から見える向き、2.5m より上）
      for (let k = 0; k < n; k++) { const zz = z + k * 1.2, hex = TP.acc[(k + ci) % 3], xe = x - s * 0.62; b.cyl(x, CURB, zz, 0.1, 0.1, '#8a8d9c', { seg: 5, ink: 0 }); L.seg(x, CURB, zz, x, 4.62, zz, '#e9e6de', 0.03); L.seg(x, 4.54, zz, xe, 4.54, zz, '#e9e6de', 0.022);
        SWY(0.07); b.swT = 0; b.quad([xe, 2.55, zz], [xe, 3.95, zz], [x, 3.95, zz], [x, 2.55, zz], hex, QO({ double: true, brush: 0.06 }, hex)); b.quad([xe, 3.95, zz], [xe, 4.5, zz], [x, 4.5, zz], [x, 3.95, zz], '#ffffff', { double: true, brush: 0.06 }); SW0(); }
      cast(x - 0.6, x, z, z + n * 1.2, 2.5, 4.5, { noWall: true }); return true; }
    function koinobori(x, z, top) { L.seg(x, CURB, z, x, top, z, '#e9e6de', 0.045); b.cyl(x, top, z, 0.09, 0.14, '#ffffff', { seg: 5, ink: 0 }); const cols = ['#2a3fb0', TP.prop[0], TP.acc[0]];   // 鯉のぼり（昼）
      for (let k = 0; k < 3; k++) { const y = top - 0.5 - k * 0.85, len = 1.9 - k * 0.3, r = 0.26 - k * 0.03; b.cyl(x, y, z + 0.1, r * 1.03, 0.24, '#ffffff', { seg: 5, axis: 'z', cap: false, ink: 0 }); SWY(0.1, 0, 1); b.cyl(x, y, z + 0.3, r, len, cols[k], { seg: 5, r2: r * 0.42, axis: 'z', cap: false, ink: 0, brush: 0.05 }); SW0(); } }
    function kite(x, y, z, sz, hex) { b.quad([x, y - sz * 1.2, z], [x + sz * 0.7, y, z], [x, y + sz * 0.8, z], [x - sz * 0.7, y, z], hex, { double: true, brush: 0.05, mode: 1 }); b.quad([x, y - sz * 0.3, z + 0.02], [x + sz * 0.22, y + 0.1 * sz, z + 0.02], [x, y + sz * 0.5, z + 0.02], [x - sz * 0.22, y + 0.1 * sz, z + 0.02], '#ffffff', { mode: 1 });   // 凧（昼）
      const tl = []; for (let k = 0; k <= 5; k++) tl.push([x + Math.sin(k * 1.3) * 0.5, y - sz * 1.2 - k * 0.8, z]); L.path(tl, hex, 0.05); L.seg(x, y - sz * 0.2, z, x * 0.4, 9, z + 12, '#f4f4f0', 0.012); }
    function arch(z) { const xp = RW + 0.32, hex = TP.acc[ci % 3], y0 = 5.3;   // 商店街のアーチ
      for (const s of [-1, 1]) { free(s, z, 0.9); b.box(s * xp, CURB, z, 0.34, y0 + 1.1 - CURB, 0.34, '#f4f1ea', { ink: 0.6, brush: 0.1 }); b.box(s * xp, CURB + 0.02, z, 0.42, 0.7, 0.42, hex, { ink: 0, skip: 't' }); cast(s * xp - 0.17, s * xp + 0.17, z - 0.17, z + 0.17, 0, y0 + 1.1, { noWall: true }); lantern(s * (xp - 0.8), y0 - 0.66, z, 0.2); L.seg(s * (xp - 0.8), y0, z, s * (xp - 0.8), y0 - 0.2, z, '#3a3d5e', 0.02); }
      b.box(0, y0, z, xp * 2 + 0.7, 1.15, 0.26, hex, QO({ ink: 0.6, brush: 0.1 }, hex)); b.box(0, y0 + 1.15, z, xp * 2 + 1.1, 0.16, 0.36, '#ffffff', { ink: 0.4 });
      for (const d of [1, -1]) b.faceZ(d, z + d * 0.135, -2.6, 2.6, y0 + 0.1, y0 + 1.05, '#ffffff', { uv: A('arch'), brush: 0.04, glow: GK ? ['#fff6dc', 0.9] : null }); cast(-xp, xp, z - 0.13, z + 0.13, y0, y0 + 1.3, { noWall: true }); }
    function noren(s, x, zc, wd, y) { const n = Math.max(3, Math.round(wd / 0.5)), pw = wd / n; L.seg(x, y, zc - wd / 2 - 0.1, x, y, zc + wd / 2 + 0.1, '#5a4038', 0.03); SWY(0.05); b.swT = 0;   // 暖簾（揺れる）
      for (let k = 0; k < n; k++) { const z0 = zc - wd / 2 + k * pw + 0.02, z1 = z0 + pw - 0.04; b.quad([x, y - 0.62, z0], [x, y - 0.62, z1], [x, y, z1], [x, y, z0], TP.noren, { double: true, brush: 0.1 }); } SW0(); }
    function chimes(x, y, z0, z1) { for (let k = 0; k < 3; k++) { const z = z0 + (k + 0.5) * (z1 - z0) / 3, hex = TP.flower[k % TP.flower.length]; L.seg(x, y + 0.25, z, x, y + 0.08, z, '#d8d8de', 0.01); b.cyl(x, y, z, 0.07, 0.09, '#dff2ff', { seg: 5, r2: 0.045, ink: 0, mode: 0.75 }); SWY(0.05); b.swT = 0; b.quad([x, y - 0.3, z - 0.035], [x, y - 0.3, z + 0.035], [x, y - 0.02, z + 0.035], [x, y - 0.02, z - 0.035], hex, { double: true, mode: 1 }); SW0(); } }   // 風鈴（短冊が揺れる）
    function pots(s, z) { if (!free(s, z, 1.7)) return false; const x0 = s * (SW - 0.32);   // 植木鉢の群れ
      for (let k = 0; k < 5; k++) { const x = x0 - s * (k % 2) * 0.3, zz = z - 0.7 + k * 0.34 + (R2() - 0.5) * 0.08, r = 0.11 + R2() * 0.05, h = 0.2 + R2() * 0.12; b.cyl(x, CURB, zz, r * 0.75, h, pick(R2, ['#c9795a', '#e6e2da', TP.acc[k % 3]]), { seg: 5, r2: r, ink: 0.35, cap: false });
        b.blob(x, CURB + h + r * 1.1, zz, r * 1.5, r * 1.5, r * 1.5, pick(R2, PAL.green), { lo: true, ink: 0.3, jit: 0.15 }, R2); const fc = TP.flower[(k + ci) % TP.flower.length];
        for (let j = 0; j < 2; j++) { const a = R2() * 6.28, fx = x + Math.cos(a) * r * 1.2, fz = zz + Math.sin(a) * r * 1.2, fy = CURB + h + r * (1.4 + R2() * 1.2), q = 0.06; b.quad([fx - q, fy - q, fz], [fx + q, fy - q, fz], [fx + q, fy + q, fz], [fx - q, fy + q, fz], fc, { double: true, mode: 1 }); } } return true; }
    function hedge(s, z0, len) { if (!free(s, z0 + len / 2, len)) return false; const x = s * (SW - 0.38), n = Math.max(2, Math.round(len / 1.1)); b.box(x, CURB, z0 + len / 2, 0.5, 0.2, len, '#b9a79a', { ink: 0.3, brush: 0.2 });   // 紫陽花の垣
      for (let k = 0; k < n; k++) { const zz = z0 + (k + 0.5) * len / n; b.blob(x, CURB + 0.5, zz, 0.36, 0.34, 0.6, pick(R2, PAL.green), { lo: true, ink: 0.35, jit: 0.2 }, R2); const hc2 = TP.hyd[(k + ci) % TP.hyd.length];
        for (let j = 0; j < 2; j++) b.blob(x - s * (0.2 + R2() * 0.1), CURB + 0.46 + R2() * 0.3, zz + (j ? 0.26 : -0.24), 0.16, 0.14, 0.16, hc2, { lo: true, ink: 0, th: 0, jit: 0.1 }, R2); } return true; }
    function asagao(s, z0, z1) { const x = s * (SW + 0.17);   // 朝顔の垣（空き地のフェンス）
      for (let k = 0; k < 14; k++) { const z = z0 + R2() * (z1 - z0), y = CURB + 0.25 + R2() * 1.2, fl = k % 3 !== 0, q = fl ? 0.085 : 0.12; b.faceX(s, x - s * (fl ? 0.02 : 0.01), z - q, z + q, y - q, y + q, fl ? TP.hyd[k % TP.hyd.length] : pick(R2, PAL.green), { double: true, mode: fl ? 1 : 0 }); } }
    function bed(s, z) { const len = 3.4; if (!free(s, z, len + 0.2)) return false; const x = s * (SW - 0.36); b.box(x, CURB, z, 0.46, 0.24, len, '#c98a6a', { ink: 0.4, brush: 0.2, top: '#6a4a40' });   // 妥協返済 D2：縁石ぎわの花壇（足元の帯 0〜0.8m。花は区画の花の色をかたまりで）
      for (let k = 0; k < 9; k++) { const zz = z - len / 2 + 0.2 + k * (len - 0.4) / 8, fl = k % 3 !== 1, hex = fl ? TP.flower[((k / 3 | 0) + ci) % TP.flower.length] : pick(R2, PAL.green), r = fl ? 0.17 + R2() * 0.05 : 0.2; b.blob(x + (R2() - 0.5) * 0.12, CURB + 0.24 + r * (fl ? 1.25 : 0.8), zz, r, r * (fl ? 0.95 : 0.8), r * 1.15, hex, { lo: true, ink: fl ? 0 : 0.3, th: fl ? 0 : 0.3, jit: 0.14 }, R2); } return true; }
    function crates(s, z) { if (!free(s, z, 1.3)) return false; const x = s * (SW - 0.4); for (let k = 0; k < 5; k++) { const lv = k < 2 ? 0 : (k < 4 ? 1 : 2), zz = z + (k % 2 ? 0.26 : -0.26) * (lv === 2 ? 0 : 1); b.box(x + (R2() - 0.5) * 0.05, CURB + lv * 0.3, zz, 0.42, 0.28, 0.48, TP.crate[(k + ci) % TP.crate.length], { ink: 0.4, ry: (R2() - 0.5) * 0.2 }); } return true; }   // ビールケースの山
    function gacha(s, z) { if (!free(s, z, 1.6)) return false; const x = s * (SW - 0.34);   // ガチャガチャの台
      for (let k = 0; k < 3; k++) { const zz = z - 0.5 + k * 0.5, hex = TP.acc[(k + ci) % 3]; b.box(x, CURB, zz, 0.4, 0.92, 0.42, '#f4f4f6', { ink: 0.45, top: hex }); b.faceX(s, x - s * 0.205, zz - 0.15, zz + 0.15, CURB + 0.5, CURB + 0.85, '#bfe4ff', { mode: 0.75, glow: GK ? ['#f4fbff', 0.9] : null }); b.faceX(s, x - s * 0.205, zz - 0.17, zz + 0.17, CURB + 0.06, CURB + 0.3, hex, { mode: 1 }); }
      if (GK) gl.sprite(x - s * 0.5, 0.8, z, 1.6, '#cfeaff', 0.4); return true; }
    function umbrellas(s, z) { if (!free(s, z, 1.3)) return false; const x = s * (SW - 0.32); b.cyl(x, CURB, z, 0.16, 0.5, '#8a8d9c', { seg: 6, ink: 0.4, cap: false });   // 傘立てと開いた傘
      for (let k = 0; k < 3; k++) { const a = k * 2.1, hex = TP.prop[(k + ci) % TP.prop.length]; L.seg(x + Math.cos(a) * 0.07, CURB + 0.1, z + Math.sin(a) * 0.07, x + Math.cos(a) * 0.16, CURB + 0.98, z + Math.sin(a) * 0.16, hex, 0.035); }
      b.cyl(x - 0.25, CURB + 0.36, z + 0.6, 0.5, 0.4, TP.acc[ci % 3], { seg: 8, r2: 0.03, axis: 'x', ink: 0.35, cap: false, brush: 0.05 }); return true; }
    function pinwheel(x, y, z, r, nx, nz, c1, c2) { const par = b.par({ mode: 1, ink: 0 }, 0, 0), uv = b.wuv, u = (uv[0] + uv[2]) / 2, v = (uv[1] + uv[3]) / 2, ux = -nz, uz = nx; b.sway = [Math.round(r / 0.6 * 255), Math.floor(R2() * 255), 128, 0];   // 風車：position＝中心、aOut＝腕（頂点シェーダーが回す。段位で速くなる）
      for (let k = 0; k < 4; k++) { const a0 = k * 1.5708, a1 = a0 + 1.0, col = rgb8(k % 2 ? c2 : c1), off = [[0, 0], [Math.cos(a0), Math.sin(a0)], [Math.cos(a1) * 0.6, Math.sin(a1) * 0.6]];
        for (const sg of [1, -1]) { const id = off.map((q) => b.vert(x, y, z, nx * sg, 0, nz * sg, col, par, ZERO4, u, v, ux * q[0], q[1], uz * q[0])); if (sg > 0) b.i2.push(id[0], id[1], id[2]); else b.i2.push(id[0], id[2], id[1]); } }
      b.sway = ZERO4; }
    function pinwheels(s, z) { if (!free(s, z, 1.7)) return false; const x = s * (SW - 0.3); b.box(x, CURB, z, 0.34, 0.26, 1.5, '#e6e2da', { ink: 0.4 }); for (let k = 0; k < 5; k++) { const zz = z - 0.6 + k * 0.3, y = CURB + 0.56 + (k % 2) * 0.24; L.seg(x, CURB + 0.26, zz, x, y, zz, '#d8d8de', 0.012); pinwheel(x - s * 0.03, y, zz, 0.16, 0, 1, TP.flower[(k + ci) % TP.flower.length], '#ffffff'); } return true; }
    function barber(s, x, y, z) { const r = 0.1, seg = 8, rows = 5, hh = 0.85, cols = [rgb8(TP.red), rgb8('#ffffff'), rgb8(TP.acc[1]), rgb8('#ffffff')], par = b.par({ ink: 0, brush: 0 }, 0, 0), uv = b.wuv, u = (uv[0] + uv[2]) / 2, v = (uv[1] + uv[3]) / 2;   // 床屋のサインポール（斜めの縞の円柱を頂点シェーダーが回す＝縞が流れる）
      b.box(x, y - 0.09, z, 0.26, 0.09, 0.26, '#e6e6ea', { ink: 0.4 }); b.box(x, y + hh, z, 0.26, 0.1, 0.26, '#e6e6ea', { ink: 0.4 }); L.seg(x, y + hh + 0.05, z, x + s * 0.34, y + hh + 0.05, z, '#8a8d9c', 0.03); b.sway = [Math.round(r / 0.6 * 255), 0, 255, 0];
      for (let j = 0; j < rows; j++) for (let k = 0; k < seg; k++) { const a0 = k / seg * 6.2832, a1 = (k + 1) / seg * 6.2832, col = cols[(k + j) % 4], y0 = y + j * hh / rows, y1 = y + (j + 1) * hh / rows, V = (a, yy) => b.vert(x, yy, z, Math.cos(a), 0, Math.sin(a), col, par, ZERO4, u, v, Math.cos(a), 0, Math.sin(a)), A0 = V(a0, y0), B0 = V(a1, y0), C0 = V(a1, y1), D0 = V(a0, y1); b.i2.push(A0, C0, B0, A0, D0, C0); }
      b.sway = ZERO4; }
    function chimney(s, z) { const x = s * (SW + 13.5), h = 24; b.occ = 0; b.cyl(x, CURB, z, 1.25, h, '#efe6da', { seg: 8, r2: 0.85, ink: 0.6, brush: 0.2 }); b.cyl(x, CURB + h - 4.2, z, 0.96, 1.6, TP.acc[0], QO({ seg: 8, r2: 0.91, ink: 0, cap: false }, TP.acc[0], 0.12)); b.cyl(x, CURB + h - 6, z, 1.0, 0.5, TP.acc[1], { seg: 8, r2: 0.985, ink: 0, cap: false });   // 銭湯の煙突
      b.faceZ(1, z + 1.12, x - 0.9, x + 0.9, CURB + h - 8.6, CURB + h - 6.8, '#ffffff', { uv: A('s_yu'), glow: GK ? ['#fff6dc', 0.8] : null }); b.occ = 1; }
    function mural(w) { const xa = Math.min(w.x, w.x + w.s * w.w) + 0.5, xb = Math.max(w.x, w.x + w.s * w.w) - 0.5, y0 = CURB + 2.5, y1 = w.y1 - 0.5; if (xb - xa < 4 || y1 - y0 < 2.2) return false; let mw = xb - xa, mh = y1 - y0; if (mw > mh * 2.2) mw = mh * 2.2; if (mh > mw / 1.3) mh = mw / 1.3;   // 壁画（道の先から見える妻側の壁。決闘の帯より上）
      const xc = (xa + xb) / 2; b.faceZ(1, w.z1 + 0.07, xc - mw / 2, xc + mw / 2, y1 - mh, y1, '#ffffff', QO({ uv: A(TP.mural), brush: 0.1 }, '#ffffff', 0.1)); return true; }
    function neon(s, x, z, y, k) { const c1 = TP.neon[k % TP.neon.length], c2 = TP.neon[(k + 1) % TP.neon.length], xc = x - s * 0.62, hw = 0.42, hh = 1.2, yc = y + hh; b.box(xc, y - 0.06, z, hw * 2 + 0.12, hh * 2 + 0.12, 0.08, '#14153c', { ink: 0.4 });   // ネオン管の袖看板（夜だけ。2色）
      for (const d of [1, -1]) { const zz = z + d * 0.05, bar = (x0, y0, x1, y1, hex) => b.faceZ(d, zz, xc + x0, xc + x1, yc + y0, yc + y1, hex, { mode: 1, glow: [hex, 1] });
        bar(-hw, -hh, -hw + 0.07, hh, c1); bar(hw - 0.07, -hh, hw, hh, c1); bar(-hw, hh - 0.07, hw, hh, c1); bar(-hw, -hh, hw, -hh + 0.07, c1); bar(-0.24, 0.5, 0.24, 0.6, c2); bar(-0.24, -0.05, 0.24, 0.05, c2); bar(-0.05, -0.8, 0.05, -0.2, c2); bar(-0.24, -0.8, 0.24, -0.7, c2); }
      gl.sprite(xc, yc, z + 0.25, 2.4, c1, 0.5); gl.sprite(xc, yc - 0.4, z - 0.25, 1.6, c2, 0.4); }
    function pennant(x, y, z, hex) { L.seg(x, y, z, x, y + 2.2, z, '#5a5f7a', 0.03); SWY(0.12); flag3([x, y + 2.2, z], [x, y + 1.7, z], [x + (x > 0 ? -0.95 : 0.95), y + 1.95, z], hex); SW0(); }   // 屋上のアンテナ旗
    // 妥協返済 D2：夜の灯り。縦の袖看板（道へ突き出す両面。道の先から正面に見える）と、屋上の大看板。どちらも発光の面＋壁への色の照り＋濡れた路面の色の映り込み（光のにじみの束へ合成＝描画は増えない）。高さは 3.2m より上
    const NEV = [['nv_karaoke', '#ff2a50'], ['nv_izakaya', '#ff4a26'], ['nv_sauna', '#3dff7a'], ['nv_snack', '#ff2a50'], ['nv_jan', '#18dcd0'], ['nv_hotel', '#ff2a6a']], NEB = [['nb_yoko', '#ff2a50'], ['nb_men', '#ff5a1e'], ['nb_go', '#18dcd0']];   // [絵, にじみと映り込みの色]。加算の光は藍の地に足すと青へ寄る（紅→紫、水→青）。足した結果が区画の差し色（ネオン桃 328°・水 187°）に見えるよう、足す色は赤寄り・緑寄りにしてある
    function reflect(s, z, hex, k) { gl.pool(s * (RW - 1.5), 0.032, z, 0.55, 5.6, hex, 0.8 * k); gl.pool(s * (RW - 2.9) + (R2() - 0.5) * 0.5, 0.032, z + (R2() - 0.5) * 2, 0.36, 3.8, hex, 0.52 * k); gl.pool(s * (RW - 0.4), 0.03, z, 3.4, 3.8, hex, 0.44 * k); gl.pool(s * (SW - 1.3), CURB + 0.03, z, 1.5, 2.6, hex, 0.42 * k); }
    function neonV(s, x, z, y0, k, wd) { const q = NEV[k % NEV.length], w = wd || 1.0, h = w * 3.6, xc = x - s * (w / 2 + 0.28); b.box(xc, y0 - 0.05, z, w + 0.1, h + 0.1, 0.14, '#14153c', { ink: 0.4 }); L.seg(x, y0 + h * 0.85, z, xc, y0 + h * 0.85, z, '#3a3d5e', 0.04); L.seg(x, y0 + h * 0.15, z, xc, y0 + h * 0.15, z, '#3a3d5e', 0.04);
      for (const d of [1, -1]) b.faceZ(d, z + d * 0.075, xc - w / 2, xc + w / 2, y0, y0 + h, '#ffffff', { uv: A(q[0]), glow: ['#ffffff', 1], brush: 0.02 });
      gl.sprite(xc, y0 + h / 2, z + 0.3, 3.4 * w, q[1], 0.5); gl.sprite(xc, y0 + h / 2, z - 0.3, 3.4 * w, q[1], 0.5); gl.wall(s, x - s * 0.06, y0 + h / 2 + 0.7, z, 2.3, 2.8, q[1], 0.34); reflect(s, z, q[1], 1); }   // 壁への照りは 2.5m より上（決闘の帯に色を乗せない）
    function billboard(w, k) { const s = w.s, q = NEB[k % NEB.length], zc = (w.z0 + w.z1) / 2, bw = Math.min(w.z1 - w.z0 - 1.2, 5.6), bh = bw * 0.75, x = w.x + s * 0.55, y = w.y1 + 1.0; if (bw < 3.4) return false;
      for (const d of [-1, 1]) { if (w.free) { b.cyl(x + s * 0.2, CURB, zc + d * bw * 0.36, 0.09, y + bh * 0.7 - CURB, '#3a3d5e', { seg: 5, ink: 0.4 }); continue; } L.seg(x + s * 0.12, w.y1 + 0.2, zc + d * bw * 0.34, x + s * 0.12, y + bh * 0.6, zc + d * bw * 0.34, '#3a3d5e', 0.07); L.seg(x + s * 1.3, w.y1 + 0.2, zc + d * bw * 0.34, x + s * 0.12, y + bh * 0.5, zc + d * bw * 0.34, '#3a3d5e', 0.04); }
      b.box(x, y - 0.07, zc, 0.2, bh + 0.14, bw + 0.14, '#14153c', { ink: 0.5 }); b.faceX(s, x - s * 0.11, zc - bw / 2, zc + bw / 2, y, y + bh, '#ffffff', { uv: A(q[0]), glow: ['#ffffff', 1], brush: 0.02 });
      gl.sprite(x - s * 0.6, y + bh / 2, zc, bw * 1.5, q[1], 0.34); if (!w.free) gl.wall(s, w.x - s * 0.06, w.y1 - 1.2, zc, 2.2, bw * 0.6, q[1], 0.22); reflect(s, zc, q[1], w.free ? 1 : 0.75); return true; }
    function roofDeck(w) { const x = w.x + w.s * 1.2, za = w.z0 + 1, zb = Math.min(w.z1 - 1, za + 4.5), y = w.y1 + 0.26; if (zb - za < 2) return; for (const z of [za, zb]) L.seg(x, y, z, x, y + 1.9, z, '#d9d9de', 0.035); laundry(w.s, x, y + 1.85, za + 0.1, zb - 0.1); }   // 屋上の物干し台
    function shopDress(s, xf, za, zb, closed) { const zc = (za + zb) / 2;   // 店先：暖簾・提灯の列・風鈴・サインポール
      if (!closed) noren(s, xf - s * 0.07, zc + (R2() - 0.5) * 2, 1.7, CURB + 2.3); if (R2() < (GK ? 0.75 : 0.3)) lanternsZ(xf - s * 0.45, CURB + 3.42, za + 0.6, zb - 0.6);
      if (R2() < 0.5) chimes(xf - s * 1.3, CURB + 2.16, za + 1, zb - 1); if (R2() < 0.3) barber(s, xf - s * 0.36, CURB + 2.35, za + 0.25); }
    function viaDress(s) { const xa = s * (SW - 0.6), dy = 6.4; const VG = GK && GK < 1 ? 0.56 : 0.1;   // 夕：布と塗りは逆光で色が出る（橙の光で黄へ転ばせない）
      b.faceX(s, xa - s * 0.012, -HC, HC, dy + 0.3, dy + 0.95, TP.acc[1], QO({ brush: 0.12 }, TP.acc[1], VG)); b.faceX(s, xa - s * 0.013, -HC, HC, dy + 0.08, dy + 0.22, TP.acc[0], QO({ brush: 0.1 }, TP.acc[0], VG));
      for (let k = 0, z = -HC + 5; z < HC; z += 10, k++) { const px = xa + s * 0.35 - s * 0.05, hex = TP.acc[(k + ci) % 2], y1 = dy - 0.5, y0 = 2.75, hw = 0.6; SWY(0.04); b.swT = 0; b.quad(s > 0 ? [px, y0, z - hw] : [px, y0, z + hw], s > 0 ? [px, y0, z + hw] : [px, y0, z - hw], s > 0 ? [px, y1, z + hw] : [px, y1, z - hw], s > 0 ? [px, y1, z - hw] : [px, y1, z + hw], hex, QO({ brush: 0.08 }, hex, VG)); SW0(); b.faceX(s, px - s * 0.004, z - hw, z + hw, y1 - 0.34, y1, '#ffffff', { brush: 0.05 }); b.faceX(s, px - s * 0.004, z - hw, z + hw, y0 + 0.3, y0 + 0.4, '#ffffff', { brush: 0.05 }); b.faceX(s, px - s * 0.004, z - hw, z + hw, y0 + 0.5, y0 + 0.55, '#ffffff', { brush: 0.05 }); L.seg(px, y1, z - hw - 0.08, px, y1, z + hw + 0.08, '#5a4038', 0.035); } /* 妥協返済 D2：橋脚の垂れ幕（紅と黄緑を交互に。決闘の帯より上） */ lanternsZ(xa - s * 0.3, dy - 0.04, -HC + 1, HC - 1, 3.3); }   // 高架：桁に塗りの帯、桁の縁に提灯の列
    function dress() {
      const lg = (hex) => (TP.laneGlow ? { brush: 0.2, mode: 0.1, glow: [hex, TP.laneGlow] } : { brush: 0.2, mode: 0.1 });   // 夜は塗りが灯りを拾う（青い月明かりに沈めない）
      b.ground(-(RW - 1.2), 0, 1.0, CH, 0.0034, TP.roadA, lg(TP.roadA)); for (let z = -HC + 2; z < HC - 3; z += 8) b.ground(RW - 1.2, z + 2, 1.0, ci % 2 ? 6 : 4, 0.0034, TP.roadB, lg(TP.roadB));   // 路面の色（スクールゾーンの帯・自転車レーン）
      const span = TP.span[ci % TP.span.length], zs = -HC + 9 + R2() * 6; if (span === 'bunting') { bunting(zs, 6.3); bunting(zs + 9, 6.1); bunting(zs + 18, 6.4); } else if (span === 'lantern') { lanternsX(zs, 6.0); lanternsX(zs + 7, 5.9); } else if (span === 'arch') arch(feature === 'cross' || feature === 'fumikiri' ? 9 : zs);
      [-1, 1].forEach((s) => {
        if (sideKind(s) === 'viaduct') { viaDress(s); return; } const ws = walls.filter((w) => w.s === s).sort((p, q) => p.z0 - q.z0); let nm = 0, nn = 0, nbd = 0;
        ws.forEach((w, k) => {
          if (w.kind !== 'house' && w.y1 < 16 && R2() < 0.5) roofDeck(w); if (w.kind !== 'house' && R2() < 0.6) pennant(w.x + s * (1 + R2() * 2), w.y1 + 0.26, w.z0 + 1 + R2() * (w.z1 - w.z0 - 2), TP.acc[(k + ci) % 3]);
          if (w.kind === 'house' && TP.koi && (k + ci) % 3 === 0) koinobori(s * (SW + 0.7), w.z0 + 1.2, w.y1 + 2.8);
          if (TP.mural && !nm && ci % 3 === 1 && w.z1 < HC - 4 && !ws.some((q) => q !== w && q.z0 > w.z1 - 0.6 && q.z0 < w.z1 + 3.5) && mural(w)) nm = 1;
          if (TP.neon && w.kind === 'shop' && nn < 2) { neon(s, w.x, (w.z0 + w.z1) / 2 + (R2() - 0.5) * 2, CURB + 3.5, k + ci + nn); nn++; }
          if (TP.neon) { const kk = k * 2 + ci * 3 + (s > 0 ? 1 : 0); if (w.z1 - w.z0 > 4) { neonV(s, w.x, w.z1 - 0.7, CURB + 3.3 + (kk % 3) * 0.5, kk, w.kind === 'shop' ? 0.9 : 1.1); if (w.kind !== 'shop' && w.y1 > 9 && w.z1 - w.z0 > 8) neonV(s, w.x, w.z0 + 0.9, CURB + 5.2, kk + 3, 0.8); }
            if (w.y1 < 11 && nbd < 2 && (k + ci) % 2 === 0 && billboard(w, kk + nbd)) nbd++; }
          const nx = ws[k + 1]; if (TP.neon && nx && nx.z0 - w.z1 > 6) billboard({ s, x: s * (SW + 0.5), z0: w.z1 + 0.3, z1: Math.min(nx.z0 - 0.3, w.z1 + 7.2), y1: 2.4, free: true }, k + ci + 1);   // 夜：空き地の柵ぎわに立て看板（建物の無い区間が暗い藍だけにならない）
          if (nx && nx.z0 - w.z1 > 5 && R2() < 0.8) asagao(s, w.z1 + 0.8, Math.min(nx.z0 - 0.8, w.z1 + 5)); });
        let tries = 0, done = 0; while (done < 3 && tries++ < 12) { const z = -HC + 2 + R2() * (CH - 4), kd = done >= 2 ? (tries % 2 ? 'bed' : 'pots') : TP.clumps[(ci * 2 + done + (s > 0 ? 1 : 0) + tries) % TP.clumps.length];   /* 3つめは背の低い物だけ（花壇・鉢。決闘の帯 1〜2.2m に色を足さない） */ if (kd === 'bed' ? bed(s, z) : kd === 'pots' ? pots(s, z) : kd === 'hedge' ? hedge(s, z, 3.3) : kd === 'crates' ? crates(s, z) : kd === 'gacha' ? gacha(s, z) : kd === 'umbrella' ? umbrellas(s, z) : pinwheels(s, z)) done++; }
        if ((ci + (s > 0 ? 1 : 0)) % 2 === 0) for (let t = 0; t < 5; t++) if (noboriRow(s, -HC + 3 + R2() * (CH - 9), 3)) break; });
      if (TP.kite && ci % 2 === 1) { const s = ci % 4 === 1 ? 1 : -1; kite(s * 26, 27, -6, 1.5, TP.acc[0]); kite(s * 34, 22, 6, 1.2, TP.prop[0]); }
      if (ci === TP.chimneyAt) { const s = sideKind(1) === 'viaduct' ? -1 : (sideKind(-1) === 'viaduct' ? 1 : (ci % 2 ? 1 : -1)); chimney(s, 4); }
    }
    // ── 並べる ──
    yield;
    for (const s of [-1, 1]) {
      const kind = sideKind(s);
      if (kind === 'viaduct') { viaduct(s, -HC, HC); yield; continue; }
      let z = -HC; const mix = th.mix;
      while (z < HC - 0.01) {
        let len = 7 + rnd() * 6; if (HC - z - len < 5) len = HC - z; const q = rnd(); let acc = 0, type = 'house'; for (const k in mix) { acc += mix[k]; if (q < acc) { type = k; break; } }
        if (type === 'konbini' && len < 9) type = 'shop';
        ({ house, apartment, shop, konbini, gap: gapLot })[type](s, z, z + len); z += len; yield;
      }
    }
    dress(); yield;   // v002：色の小物（かたまり）
    // 電柱と電線（片側に2本。反対側にも1本）、渡り線
    const ps = (th.poleSide || 1) * side, pz = [-HC, -HC + 13 + rnd() * 2, HC - 13 - rnd() * 2, HC];
    if (sideKind(ps) !== 'viaduct') { const posters = ['p1', 'p2', 'p3']; pole(ps, pz[1], { trans: rnd() < 0.6, poster: rnd() < 0.75 ? pick(rnd, posters) : null, sign: feature === 'sign' ? 'tomaruna' : null }); pole(ps, pz[2], { trans: rnd() < 0.3, poster: rnd() < 0.5 ? pick(rnd, posters) : null }); pole(ps, -HC, { lamp: false }); wires(ps, pz);
      for (let k = 0; k < 4; k++) { const z0 = pz[1 + (k % 2)], x = ps * (RW + 0.42); L.seg(x, 6.2, z0, ps * (SW + 0.8 + rnd() * 1.5), 4 + rnd() * 2.5, z0 + (rnd() - 0.5) * 9, PAL.wire, 0.018); } }
    if (sideKind(-ps) !== 'viaduct') { const z = (rnd() - 0.5) * 8, x = pole(-ps, z, { trans: rnd() < 0.3, poster: rnd() < 0.5 ? 'p' + (1 + Math.floor(rnd() * 3)) : null, lamp: true }); for (let k = 0; k < 3; k++) L.seg(x, 7.9 - k * 0.5, z, ps * (RW + 0.42), 7.9 - k * 0.35, pz[1 + (k % 2)], PAL.wire, 0.018); L.seg(x, 7.2, z, x, 7.0, -HC, PAL.wire, 0.02); L.seg(x, 7.2, z, x, 7.0, HC, PAL.wire, 0.02); cast(x - 0.02, x + 0.02, -HC, HC, 7, 7.03, { noWall: true }); }
    // 区画ごとの見どころ
    if (feature === 'fumikiri') fumikiri(-4);
    if (feature === 'cross') { signPost(1, -1.2, 'tomaruna'); signPost(-1, -6.8, 'jokou'); mirror(-1, 1.5); }
    if (feature === 'text') { signPost(-1, 3, 'jokou'); }
    if (feature === 'clock') { clockPost(-ps, 2 + rnd() * 6); signPost(ps, -9, 'tomaruna'); }
    if (feature === 'diamond') { mirror(ps, -12); postbox(-ps, 6); }
    if (feature === 'sign') { postbox(ps, 8); signPost(-ps, -3, 'tomaruna'); }
    [-1, 1].forEach((s) => { if (sideKind(s) === 'viaduct') return; if (rnd() < 0.7) { const z0 = -HC + 2 + rnd() * 18, len = 6 + Math.floor(rnd() * 3) * 2; guardrail(s, z0, Math.min(HC - 1, z0 + len)); } if (rnd() < 0.4) cone(s, (rnd() - 0.5) * CH * 0.8); });
    // ── 速度感の近景（docs/63 §5。担当 CAM）：街灯を約13mおき（左右交互）、縁石の視線誘導標を4mおき。位置は乱数を使わない（既存の並びを変えない） ──
    for (let k = 0; k < 3; k++) { const s = (k + ci) % 2 ? 1 : -1; if (sideKind(s) === 'viaduct') continue; let z = -HC + 6.67 + k * 13.33; if (!free(s, z, 0.5) && !free(s, z += 1.4, 0.5) && !free(s, z -= 2.8, 0.5)) continue;
      const x = s * (RW + 0.3), lx = x - s * 1.15; b.cyl(x, CURB, z, 0.055, 5.0, '#3a3d5e', { seg: 5, r2: 0.04, ink: 0.5 }); b.cyl(x, CURB, z, 0.09, 0.5, '#3a3d5e', { seg: 5, ink: 0 }); L.seg(x, CURB + 4.95, z, lx, CURB + 5.2, z, '#3a3d5e', 0.045);
      b.box(lx, CURB + 5.1, z, 0.5, 0.1, 0.22, '#eeeef2', { ink: 0.4, glow: lit('#fff3c4') }); gl.sprite(lx, CURB + 5.02, z, 1.3, '#ffe9b0', 0.9); gl.sprite(lx, CURB + 5.02, z, 0.4, '#fff6dc', 1.0); gl.pool(lx - s * 0.3, 0.03, z, 3.4, 3.4, TP.glowK >= 1 ? '#ff6a1e' : '#ff9c40', TP.glowK >= 1 ? 0.62 : 0.34);   // 夜：街灯の光だまりは濃い橙（藍の路面に足しても赤橙に残る量）
      cast(x - 0.05, x + 0.05, z - 0.05, z + 0.05, 0, 5.1, { noWall: true }); }
    [-1, 1].forEach((s) => { if (sideKind(s) === 'viaduct') return; for (let k = 0; k < 10; k++) { const z = -HC + 2 + k * 4; if (grs.some((g) => g[0] === s && z > g[1] - 0.6 && z < g[2] + 0.6)) continue; const x = s * (RW + 0.07); b.box(x, CURB, z, 0.07, 0.62, 0.07, '#f4f4f6', { ink: 0.3 }); b.box(x, CURB + 0.4, z, 0.085, 0.14, 0.085, '#ff7a3a', { ink: 0, glow: lit('#ffb070', 0.7) }); } });
    return { solid: b, lines: L, glow: gl, casters, walls };
  }

  // ════ 落ち影（太陽の向きへ投影した凸包を、路面・歩道・壁で切り抜く） ════
  function hull(pts) {
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = [];
    for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    lo.pop(); up.pop(); return lo.concat(up);
  }
  function clipRect(poly, a0, a1, b0, b1) {   // 凸多角形を矩形で切る（Sutherland–Hodgman）
    const edge = (pl, ax, v, keepGreater) => { const out = []; for (let i = 0; i < pl.length; i++) { const p = pl[i], q = pl[(i + 1) % pl.length], pin = keepGreater ? p[ax] >= v : p[ax] <= v, qin = keepGreater ? q[ax] >= v : q[ax] <= v; if (pin) out.push(p); if (pin !== qin) { const t = (v - p[ax]) / (q[ax] - p[ax]); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return out; };
    let pl = edge(poly, 0, a0, true); if (pl.length < 3) return pl; pl = edge(pl, 0, a1, false); if (pl.length < 3) return pl; pl = edge(pl, 1, b0, true); if (pl.length < 3) return pl; return edge(pl, 1, b1, false);
  }
  const OCT = [[1, 0.41], [0.41, 1], [-0.41, 1], [-1, 0.41], [-1, -0.41], [-0.41, -1], [0.41, -1], [1, -0.41]];
  const footprint = (c) => { if (!c.round) return [[c.x0, c.z0], [c.x1, c.z0], [c.x1, c.z1], [c.x0, c.z1]]; const cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2, rx = (c.x1 - c.x0) / 2, rz = (c.z1 - c.z0) / 2; return OCT.map((q) => [cx + q[0] * rx, cz + q[1] * rz]); };
  function* buildShadows(ci, Lg, chunks) {   // 生成器：2.5ms ごとに譲る
    let t0 = performance.now(); chunks = chunks || W.chunks; const ch = chunks[ci], pos = [], N = chunks.length, list = [];
    for (const d of [0, -1, 1]) { const o = chunks[(ci + d + N) % N]; for (const c of o.casters) list.push([c, -d * CH]); }   // 隣の区画の物の影も受ける（区画 i+1 は -z 側）
    const fan = (pl, f) => { for (let k = 1; k < pl.length - 1; k++) { const a = f(pl[0]), b = f(pl[k]), c = f(pl[k + 1]); pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); } };
    const recv = [[0, -RW, RW], [CURB, RW, 70], [CURB, -70, -RW]];
    // v002 D7：大きな影（建物・高架・木）の縁に、細い色の筋（幅 7.5cm）。芯の三角のあとに並べる＝ステンシルで、影の外側にだけ残る。区画の端・受ける面の端・物の足元の辺には付けない
    const rim = [], rimOf = (pl, gy, xa, xb, c, dz) => { let cx = 0, cz = 0; for (const p of pl) { cx += p[0]; cz += p[1]; } cx /= pl.length; cz /= pl.length; const w = 0.075, y = gy + 0.0145, e = 0.02, inF = (p) => !c.round && c.y0 <= gy + 0.02 && p[0] > c.x0 - e && p[0] < c.x1 + e && p[1] > c.z0 + dz - e && p[1] < c.z1 + dz + e;
      for (let k = 0; k < pl.length; k++) { const p = pl[k], q = pl[(k + 1) % pl.length]; if ((Math.abs(p[1] - q[1]) < 1e-4 && (Math.abs(p[1] + HC) < 1e-3 || Math.abs(p[1] - HC) < 1e-3)) || (Math.abs(p[0] - q[0]) < 1e-4 && (Math.abs(p[0] - xa) < 1e-3 || Math.abs(p[0] - xb) < 1e-3)) || (inF(p) && inF(q))) continue;
        let nx = q[1] - p[1], nz = -(q[0] - p[0]); const l = Math.hypot(nx, nz); if (l < 0.05) continue; nx /= l; nz /= l; if (nx * ((p[0] + q[0]) / 2 - cx) + nz * ((p[1] + q[1]) / 2 - cz) < 0) { nx = -nx; nz = -nz; }
        rim.push(p[0], y, p[1], q[0], y, q[1], q[0] + nx * w, y, q[1] + nz * w, p[0], y, p[1], q[0] + nx * w, y, q[1] + nz * w, p[0] + nx * w, y, p[1] + nz * w); } };
    for (const [c, dz] of list) {
      if (performance.now() - t0 > 2.5) { yield; t0 = performance.now(); }
      const fp = footprint(c);
      for (const [gy, xa, xb] of recv) {
        if (c.y1 <= gy + 0.02) continue; const y0 = Math.max(c.y0, gy), pts = [];
        for (const yy of [y0, c.y1]) { const t = (yy - gy) / Lg.y; for (const p of fp) pts.push([p[0] - Lg.x * t, p[1] + dz - Lg.z * t]); }
        let pl = hull(pts); { let gx = 0, gz = 0; for (const p of pl) { gx += p[0]; gz += p[1]; } gx /= pl.length || 1; gz /= pl.length || 1; pl = pl.map((p) => { const dx = p[0] - gx, dz2 = p[1] - gz, l = Math.hypot(dx, dz2) || 1; return [p[0] + dx / l * 0.12, p[1] + dz2 / l * 0.12]; }); } pl = clipRect(pl, xa, xb, -HC, HC); if (pl.length >= 3) { fan(pl, (p) => [p[0], gy + 0.014, p[1]]); if (c.big || (c.round && c.x1 - c.x0 > 1.5)) rimOf(pl, gy, xa, xb, c, dz); }
      }
      if (c.noWall) continue;
      for (const w of ch.walls) {
        const nl = -w.s * Lg.x; if (nl < 0.06) continue; if (c.body && c.id === w.id && dz === 0) continue; if (c.z1 + dz < w.z0 - 40 || c.z0 + dz > w.z1 + 40) continue;
        const pts = []; let ok = true;
        for (const yy of [c.y0, c.y1]) for (const p of fp) { const t = (p[0] - w.x) / Lg.x; if (t < -0.02) { ok = false; break; } const tt = Math.max(0, t); pts.push([p[1] + dz - Lg.z * tt, yy - Lg.y * tt]); }
        if (!ok) continue; let pl = hull(pts); pl = clipRect(pl, w.z0, w.z1, w.y0, w.y1); if (pl.length >= 3) fan(pl, (p) => [w.x - w.s * 0.022, p[1], p[0]]);
      }
    }
    const g = ch.shadow.geometry, nCore = pos.length / 3, ash = new Float32Array((pos.length + rim.length) / 3 * 2); for (let k = nCore; k < ash.length / 2; k++) ash[k * 2 + 1] = 1; for (let k = 0; k < rim.length; k++) pos.push(rim[k]);
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aSh', new T.BufferAttribute(ash, 2)); g.computeBoundingSphere(); ch.rimTris = rim.length / 9;
    // 小物の頂点ごとの「建物の影の中か」
    const occ = ch.solid.geometry.attributes.aOcc, pa = ch.solid.geometry.attributes.position, flags = ch.occFlags, bigs = list.filter((q) => q[0].big);
    for (let i = 0; i < occ.count; i++) {
      if ((i & 255) === 255 && performance.now() - t0 > 2.5) { yield; t0 = performance.now(); }
      if (!flags[i]) { occ.array[i] = 0; continue; } const px = pa.array[i * 3], py = pa.array[i * 3 + 1] + 0.05, pz = pa.array[i * 3 + 2]; let hit = 0;
      for (const [c, dz] of bigs) { let t0 = 0.05, t1 = 1e9; const ax = [[px, Lg.x, c.x0, c.x1], [py, Lg.y, c.y0, c.y1], [pz, Lg.z, c.z0 + dz, c.z1 + dz]]; let ok = true;
        for (const [o, d, mn, mx] of ax) { if (Math.abs(d) < 1e-6) { if (o < mn || o > mx) { ok = false; break; } } else { let ta = (mn - o) / d, tb = (mx - o) / d; if (ta > tb) { const q = ta; ta = tb; tb = q; } t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) { ok = false; break; } } }
        if (ok) { hit = 1; break; } }
      occ.array[i] = hit ? 255 : 0;
    }
    occ.needsUpdate = true;
  }

  // ════ 遠景の街（視差つきのシルエット。霧で霞む） ════
  function buildFar(th, seed) {
    const rnd = U.rng(seed), b = new Solid(), PER = 720; b.occ = 0;
    for (let k = 0; k < 64; k++) { const s = rnd() < 0.5 ? -1 : 1, x = s * (34 + Math.pow(rnd(), 1.4) * 230), z = -PER / 2 + rnd() * PER, w = 14 + rnd() * 22, d = 14 + rnd() * 22, h = 22 + rnd() * 60 + (Math.abs(x) > 120 ? 30 * rnd() : 0), col = pick(rnd, ['#c9d2e8', '#d8d4e2', '#b9c6e0', '#e2dcd6', '#aebbd8']);
      b.box(x, 0, z, w, h, d, col, { brush: 0.08, ink: 0, grad: 0.8 }); if (rnd() < 0.6) b.box(x + (rnd() - 0.5) * w * 0.3, h, z, w * 0.5, 5 + rnd() * 12, d * 0.5, col, { brush: 0.2, ink: 0 }); if (rnd() < 0.4) b.box(x, h, z, 0.8, 14 + rnd() * 14, 0.8, '#8f93a8', { ink: 0 });
      // 窓の帯（夜は灯る）
      const rows = Math.floor(h / 7), fw = th.farWin || ['#ffd98a']; for (let r = 1; r < rows; r++) { if (rnd() < 0.4) continue; const xf = x - s * (w / 2 + 0.05); b.faceX(s, xf, z - d / 2 + 1, z + d / 2 - 1, r * 7, r * 7 + 2.2, '#9fb8dc', { glow: rnd() < 0.7 ? [fw[(k + r) % fw.length], 0.3 + rnd() * 0.7] : null, brush: 0.1 }); if (rnd() < 0.6) b.faceZ(1, z + d / 2 + 0.05, x - w / 2 + 1, x + w / 2 - 1, r * 7, r * 7 + 2.2, '#9fb8dc', { glow: rnd() < 0.7 ? [fw[(k + r * 2) % fw.length], 0.3 + rnd() * 0.7] : null, brush: 0.1 }); }
      if (th.farNeon && k % 3 === 0) { const nc = th.farNeon[(k / 3 | 0) % th.farNeon.length], xf = x - s * (w / 2 + 0.08); b.faceX(s, xf, z - d * 0.3, z + d * 0.3, h - 9, h - 2.5, nc, { glow: [nc, 1], brush: 0.04 }); b.faceZ(1, z + d / 2 + 0.08, x - w * 0.3, x + w * 0.3, h - 9, h - 2.5, nc, { glow: [nc, 1], brush: 0.04 }); }   // 夜：遠くのビルの屋上近くに、色の看板の灯り
    }
    const g = b.build(), grp = new T.Group(); for (let k = 0; k < 2; k++) { const m = new T.Mesh(g, W.mats.opaque || W.mats.solid); m.frustumCulled = false; m.position.z = -k * PER + 200; grp.add(m); } g.computeBoundingBox(); grp.userData.per = PER; return grp;
  }

  // ════ 区画の主題 ════
  const THEMES = {
    day: { light: [0.45, 0.74, -0.42], seed: 7, sides: ['lots', 'lots'], mix: { house: 0.44, apartment: 0.24, shop: 0.17, gap: 0.15 }, features: ['sign', 'cross', 'diamond', 'clock', 'text', 'cross', 'sign'], poleSide: 1, puddles: 0,
      crews: ['g_teisoku', 'g_teisoku', 'g_nekoashi', 'g_renjaku'], banners: ['b_tabako', 'b_riyou', 'b_yasai', 'b_laundry'], signs: ['s_sake', 's_kusuri', 's_hon', 's_wa'],
      pal: { sun: '#fff2da', shade: '#4d4fa8', ink: '#22235c', rim: '#fffbe8', fog: '#cfe6f8', fogStart: 34, fogEnd: 205, fogMax: 0.93, glow: 0, vig: 0.26, rimAll: 0, skyRef: '#a9d6f7', fg: '#262a66', sunGlow: 0.42, sunGlowCol: '#fff3d0' },
      sky: { top: '#1756d0', mid: '#3a8dec', low: '#8ecbf8', hor: '#dcf2fb', ground: '#cfe6f8', cLit: '#ffffff', cSh: '#b6c9f0', cSh2: '#8fa5df', strat: '#eef8fd', clouds: 1, seed: 11, sunCol: 'rgba(255,251,230,', hazeA: 'rgba(226,243,252,0.9)' } },
    dusk: { light: [0.24, 0.27, 0.93], seed: 23, sides: ['viaduct', 'lots'], mix: { shop: 0.38, apartment: 0.34, house: 0.14, gap: 0.14 }, features: ['sign', 'text', 'clock', 'fumikiri', 'cross', 'sign', 'diamond'], poleSide: 1, puddles: 1,
      crews: ['g_nekoashi', 'g_nekoashi', 'g_teisoku', 'g_renjaku'], banners: ['b_kanjou', 'b_tabako', 'b_laundry', 'b_riyou'], signs: ['s_yu', 's_sake', 's_men', 's_wa'],
      pal: { sun: '#ffb47c', shade: '#5b3d9c', ink: '#2a1650', rim: '#ffe2a8', fog: '#f7a586', fogStart: 30, fogEnd: 200, fogMax: 0.9, glow: 0.62, vig: 0.34, rimAll: 0.85, charSun: '#ffc79a', charShade: '#6a4aa8', heroLift: 0.3, heroRim: '#fff0c0', skyRef: '#ffb07c', fg: '#2a1650', sunGlow: 0.5, sunGlowCol: '#ff8a48' },
      sky: { top: '#2b2f96', mid: '#8a4aa6', low: '#f0707a', hor: '#ffc76a', ground: '#f7a586', cLit: '#ffc49a', cSh: '#a8559f', cSh2: '#5f3a95', strat: '#ffd9a6', clouds: 0.7, seed: 31, sunCol: 'rgba(255,246,214,', sunR: 420, disc: 0.085, hazeA: 'rgba(255,196,128,0.85)',
        warm: [[0, 'rgba(255,236,170,0.95)'], [0.18, 'rgba(255,170,90,0.8)'], [0.5, 'rgba(255,110,120,0.4)'], [1, 'rgba(255,110,120,0)']], warmY: 0.5, big: [216, 122, 252, 146, 100] } },
    night: { light: [0.4, 0.6, 0.55], seed: 41, sides: ['lots', 'lots'], mix: { shop: 0.36, konbini: 0.14, apartment: 0.36, gap: 0.14 }, features: ['sign', 'cross', 'clock', 'text', 'sign', 'cross', 'diamond'], poleSide: -1, puddles: 1,
      crews: ['g_renjaku', 'g_nekoashi', 'g_teisoku', 'g_renjaku'], banners: ['b_shuten', 'b_shuten', 'b_laundry', 'b_tabako', 'b_riyou'], signs: ['s_men', 's_sake', 's_yu', 's_wa', 's_hon'],
      pal: { sun: '#4f5fb6', shade: '#1b1d54', ink: '#0a0b26', rim: '#cfe0ff', fog: '#161b58', fogStart: 30, fogEnd: 205, fogMax: 0.9, glow: 1, vig: 0.42, rimAll: 0.8, charSun: '#cdd7ff', charShade: '#43489f', heroLift: 1, heroRim: '#ffd98a', skyRef: '#4a5cb8', fg: '#070820', sunGlow: 0.5, sunGlowCol: '#8fa8ff' },
      sky: { top: '#050727', mid: '#0e1650', low: '#232f86', hor: '#4b52a6', ground: '#1a2060', cLit: '#4a5ab0', cSh: '#1f2870', cSh2: '#121750', strat: '#39449a', clouds: 0.7, seed: 51, stars: 900, strokeA: 0.35, sunCol: null, hazeA: 'rgba(92,96,180,0.7)', moonOn: 1 } },
  };
  W.THEMES = THEMES;
  // v002（COL）：区画の色の表（docs/64 §5）。光・陰・墨と、空の雲の色の1段（D8）、グレーディングの名前（gfx.js の G.post.grade）
  THEMES.day.col = COLS.day; THEMES.dusk.col = COLS.dusk; THEMES.night.col = COLS.night;
  THEMES.night.farWin = ['#ffc86a', '#ffb85a', '#ff8a6a', '#ffc86a', '#7ae8ff', '#ff7ac0']; THEMES.night.farNeon = ['#ff3fa4', '#2fe6ff', '#ff5a2a', '#3dff9a', '#c05cff'];   // 妥協返済 D2：遠景の窓の色と看板
  Object.assign(THEMES.day.pal, { sun: '#fff2da', shade: '#5a6fd0', ink: '#22235c', grade: 'day' }); Object.assign(THEMES.day.sky, { cMid: '#f6dcee', cSh: '#b9c6f4', cSh2: '#97a4e6' });
  Object.assign(THEMES.dusk.pal, { sun: '#ffa25e', shade: '#5b3d9c', ink: '#2a1650', grade: 'dusk' }); Object.assign(THEMES.dusk.sky, { cMid: '#ff8fa8', cSh: '#b0549f', cSh2: '#5f3a95' });
  Object.assign(THEMES.night.pal, { sun: '#4f5fb6', shade: '#1b1d54', ink: '#0a0b26', grade: 'night' }); Object.assign(THEMES.night.sky, { cMid: '#5646a6', cSh: '#1f2870', cSh2: '#121750' });

  // ════ 公開する関数 ════
  // 景色の作り直しは「作る（buildJob：生成器。建物1つ・影1区画ごとに yield）→ GPU へ送る（stageJob：1コマに1区画）→ 差し替える（commit：一瞬）」の3段。
  // 次の決闘の景色は、いまの決闘の裏で 1コマ数ms ずつ先に作っておく（prebuildTick）。間に合っていれば、画面転換の瞬間は commit だけ＝引っかからない。
  // 間に合っていない・予想と違う景色を求められたら、残りをその場で一度に作る（従来どおりの一拍）。
  const Lw = new T.Vector3();
  const skySpec = (th) => { const az = Math.atan2(th.light[0], -th.light[2]) * 180 / Math.PI, el = Math.asin(th.light[1] / Math.hypot(th.light[0], th.light[1], th.light[2])) * 180 / Math.PI; return Object.assign({ sunAz: az, sunEl: el }, th.sky, th.sky.moonOn ? { moon: { az, el } } : null); };
  function* buildJob(nx) {
    const th = THEMES[nx.theme];
    nx.at = 'sky'; if (W.skyCv !== nx.theme) { W.skyCv = null; yield* G.skyPaint(skySpec(th)); W.skyCv = nx.theme; yield; }   // 空の絵は景色ごとに1回だけ（左右の入れ替えだけなら描き直さない）
    for (let i = 0; i < NCH; i++) {
      nx.at = 'chunk'; const d = yield* makeChunk(th.seed * 100 + i * 17 + 3, th, i, nx.side); nx.at = 'geo'; yield;
      const grp = new T.Group(), sg = d.solid.build(); sg.computeBoundingBox(); yield;
      const solid = new T.Mesh(sg, [W.mats.opaque, W.mats.solid]), outline = new T.Mesh(inkGeo(sg), W.mats.outline), lines = new T.Mesh(d.lines.build(), W.mats.line), shadow = new T.Mesh(new T.BufferGeometry(), W.mats.shadow), glow = new T.Mesh(d.glow.build(), W.mats.glow);
      [solid, outline, lines, shadow, glow].forEach((m) => { m.frustumCulled = false; grp.add(m); }); solid.renderOrder = 0; outline.renderOrder = 1; lines.renderOrder = 2; shadow.renderOrder = 5; glow.renderOrder = 8; glow.visible = th.pal.glow > 0;
      grp.visible = false; W.group.add(grp); nx.chunks.push({ th: nx.theme, sd: nx.side, grp, solid, outline, lines, shadow, glow, casters: d.casters, walls: d.walls, occFlags: new Uint8Array(d.solid.oc), tris: (d.solid.i.length + d.solid.i2.length + d.solid.ic.length) / 3, itris: d.solid.i.length / 3, ltris: d.lines.i.length / 3, top: sg.boundingBox.max.y + 8, bot: sg.boundingBox.min.y - 2 });
      yield;
    }
    nx.at = 'far'; yield; nx.far = buildFar(th, th.seed + 99); nx.far.visible = false; W.group.add(nx.far); nx.at = 'shadow'; yield;
    const Lg = new T.Vector3(th.light[0] * nx.side, th.light[1], th.light[2]).normalize();
    for (let i = 0; i < NCH; i++) { yield* buildShadows(i, Lg, nx.chunks); yield; }
    nx.built = true;
  }
  // GPU への転送を、差し替えの前に済ませる：見えない場所（地面のはるか下）で1コマだけ描かせる＝頂点バッファが送られる。空は別のテクスチャとして送る
  function* stageJob(nx) {
    for (const c of nx.chunks) { c.grp.position.set(0, -5000, 0); c.grp.visible = true; yield; c.grp.visible = false; }
    nx.far.position.y = -5000; nx.far.visible = true; yield; nx.far.visible = false;
    if (W.skyOf !== nx.theme && W.skyCv === nx.theme && G.skyStage) { G.skyStage(); yield; }
    nx.staged = true;
  }
  function commit(nx) {
    const th = THEMES[nx.theme], l = th.light; disposeWorld(); W.theme = nx.theme;
    G.setPalette(th.pal); if (W.skyOf !== nx.theme) { W.skyOf = nx.theme; G.skyCommit(); }
    nx.chunks.forEach((c, i) => { c.grp.position.set(0, 0, (ZWRAP / CH - 0.5 - i) * CH); c.grp.visible = true; }); W.chunks = nx.chunks;
    W.far = nx.far; W.far.position.y = 0; W.far.visible = true;
    G.LIGHT.set(l[0] * nx.side, l[1], l[2]).normalize(); Lw.copy(G.LIGHT);
    G.sunDir = G.sunDir || new T.Vector3(); G.sunDir.copy(G.LIGHT); G.sky.material.uniforms.uFlip.value = nx.side; G.sunGlowSize = W.theme === 'dusk' ? 1300 : 900;
  }
  const mkNext = (theme, side) => { const nx = { theme, side, chunks: [], far: null, built: false, staged: false, ms: 0, maxStep: 0, steps: 0, prof: {} }; nx.job = buildJob(nx); return nx; };
  const stepNext = (nx) => { const t = performance.now(), at = nx.at || 'sky'; nx.job.next(); const d = performance.now() - t; nx.ms += d; nx.steps++; if (d > nx.maxStep) nx.maxStep = d; if (W.stepLog) W.stepLog.push(at + (nx.sub ? ':' + nx.sub : ''), d); const q = nx.prof[at] || (nx.prof[at] = [0, 0, 0]); q[0]++; q[1] += d; if (d > q[2]) q[2] = d; };   // prof＝段の種類ごとの [回数, 合計ms, 最大ms]（?stats と試験で読む）
  function dropNext() { const nx = W.next; W.next = null; if (!nx) return; if (G._skyNext) { G._skyNext.dispose(); G._skyNext = null; } nx.chunks.forEach((c) => { c.solid.geometry.dispose(); c.outline.geometry.dispose(); c.lines.geometry.dispose(); c.shadow.geometry.dispose(); c.glow.geometry.dispose(); W.group.remove(c.grp); }); if (nx.far) { nx.far.children[0].geometry.dispose(); W.group.remove(nx.far); } }
  function disposeWorld() { if (!W.group) return; W.chunks.forEach((c) => { c.solid.geometry.dispose(); c.outline.geometry.dispose(); c.lines.geometry.dispose(); c.shadow.geometry.dispose(); c.glow.geometry.dispose(); W.group.remove(c.grp); }); if (W.far) { W.far.children[0].geometry.dispose(); W.group.remove(W.far); W.far = null; } W.chunks = []; }
  W.setTheme = (name, opts) => { W.manual = true; if (!THEMES[name]) name = 'day'; if (opts && opts.now) { W.pending = null; setTheme(name, { force: true }); } else if (name !== W.theme || W.pending || (opts && opts.force)) W.pending = name; };   // 作り直しは次の update でまとめて1回（同じコマに setSide が来ても二度作らない）
  function setTheme(name, opts) {
    if (!THEMES[name]) name = 'day'; if (W.theme === name && !(opts && opts.force)) return; const tb = performance.now();
    let nx = W.next; if (nx && (nx.theme !== name || nx.side !== W.side)) { dropNext(); nx = null; }
    const pre = !!(nx && nx.built); W.next = null;
    if (!pre) { if (R.audio && R.audio.ahead) R.audio.ahead(0.7); if (!nx) nx = mkNext(name, W.side); while (!nx.built) stepNext(nx); }   // 先作りが無い・途中：残りをここで一度に作る。その一拍のあいだも曲が途切れないよう、先の分まで予約させる
    commit(nx); W.buildMs = performance.now() - tb; W.lastBuild = { theme: name, side: W.side, pre, staged: nx.staged, swapMs: W.buildMs, jobMs: nx.ms, maxStep: nx.maxStep, steps: nx.steps, prof: nx.prof }; W.preWait = 30;
  }
  // 次に要る景色の予想：決闘中＝次の決闘（最後の決闘ならリザルト→最初へ戻る）、リザルト・タイトル＝最初の決闘。負け（over）のあいだは動かさない（やり直しは同じ景色）
  function predict() {
    const st = R.state, ph = st.phase, C = R.combat && R.combat.CFG; if (!C || !C.rounds || !C.enemies || R.query.has('theme')) return null;
    let i; if (ph === 'duel' || ph === 'intro') i = ((st.duel || 0) + 1) % C.rounds.length; else if (ph === 'clear' || ph === 'title') i = 0; else return null;
    const rd = C.rounds[i], en = rd && C.enemies[rd.kind]; if (!rd || !en) return null;
    const theme = W.manual ? rd.theme : ['day', 'dusk', 'night'][i % 3]; return THEMES[theme] ? { theme, side: en.side < 0 ? -1 : 1 } : null;
  }
  const PRE_BUDGET = 4, PRE_BUDGET_DUEL = 2;   // 先作りに使う 1コマあたりの時間（ms）。打ち合いの最中（duel）は控えめに、入場・リザルト中は多めに。1段がこれより長いこともある（空の大きな雲1つ：headless で 9〜17ms）
  function prebuildTick() {
    if (W.noPre || R.state.paused) return; if (W.preWait > 0) { W.preWait--; return; }
    const p = predict(); let nx = W.next;
    if (nx && p && (nx.theme !== p.theme || nx.side !== p.side)) { dropNext(); nx = null; }
    if (!nx) { if (!p || (p.theme === W.theme && p.side === W.side)) return; nx = W.next = mkNext(p.theme, p.side); }
    if (!nx.built) { const t0 = performance.now(); const bud = R.state.phase === 'duel' ? PRE_BUDGET_DUEL : PRE_BUDGET; let ld = 0; do { const ts = performance.now(); stepNext(nx); ld = performance.now() - ts; } while (!nx.built && nx.at !== 'sky' && performance.now() - t0 + Math.min(ld, bud) < bud); return; }   // 妥協返済 D7：予算の残りに「直前と同じ長さの1段」が入らないなら次のコマへ回す（以前は予算ぎりぎりから長い1段を始めて、予算＋1段になっていた）。空の絵は1コマ1段（分割できない大きな雲がある）
    // GPU への転送は、勝負がついてから（duel:clear の帯〜画面転換のあいだ）。早く送ると、決闘のあいだずっと景色2つぶんの GPU メモリを抱える
    // 妥協返済 D7：転送は 1コマに 1区画（描画 +6 回）。描画の多いコマ（勝ちのカメラの最初の一拍など）には重ねない：前のコマの描画回数（自分が足した分は引く）が 138 を超えていたら次のコマへ回す（予算 145。最長 2 秒で打ち切り）
    if (!nx.staged && (W.flush || (R.state.phase !== 'duel' && R.state.phase !== 'intro'))) {
      const rc = (G.renderer && G.renderer.info.render.calls) || 0; if (rc - (W.stAdd || 0) > 138 && (W.stWait = (W.stWait || 0) + 1) < 120) { W.stAdd = 0; return; }
      W.stWait = 0; W.stAdd = 6; nx.stage = nx.stage || stageJob(nx); nx.stage.next(); if (nx.staged) W.stAdd = 0; }
  }
  // 画面に入らない区画は描かない（区画は frustumCulled=false の大きなメッシュなので、箱で自前に判定する）。gfx.render が毎コマ呼ぶ
  const _fr = new T.Frustum(), _pm = new T.Matrix4(), _bx = new T.Box3();
  W.cull = (cam) => {
    if (W.noCull) return; cam.updateMatrixWorld(); _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm); let n = 0;
    for (const c of W.chunks) { const z = c.grp.position.z; _bx.min.set(-76, c.bot, z - HC - 8); _bx.max.set(76, c.top, z + HC + 8); if ((c.grp.visible = _fr.intersectsBox(_bx))) n++; }
    if (W.far) { const bb = W.far.children[0].geometry.boundingBox; for (const m of W.far.children) { if (!bb) break; _bx.min.set(bb.min.x - 2, bb.min.y - 2, bb.min.z + m.position.z - 2); _bx.max.set(bb.max.x + 2, bb.max.y + 2, bb.max.z + m.position.z + 2); m.visible = _fr.intersectsBox(_bx); } }
    W.drawn = n;
  };
  // 敵のいる側（+1=右）。光と空を左右に裏返して、見えている側が日向になるようにする
  W.setSide = (side) => { side = side < 0 ? -1 : 1; if (side === W.side) return; W.side = side; W.pending = W.pending || W.theme; };
  W.init = (scene) => {
    ICO0 = icoData(0); ICO1 = icoData(1); ICO2 = icoData(2); const atlas = buildAtlas();
    W.mats = { solid: G.worldMat(atlas), opaque: G.worldMat(atlas, true), outline: G.worldOutlineMat(), line: G.lineMat(), shadow: G.shadowMat(), glow: G.glowMat() };
    W.group = new T.Group(); scene.add(W.group); W.chunks = []; W.side = 1; W.theme = null; W.distance = 0; W.next = null; W.preWait = 0; W.flush = false; W.noPre = R.query.has('nopre'); W.noCull = R.query.has('nocull');
    setTheme(R.query.get('theme') || 'day');
    // 3連戦で景色を変える：誰も setTheme を呼ばないなら、決闘の番号で昼→夕→夜
    R.bus.on('duel:start', (d) => { if (!W.manual) { const n = ['day', 'dusk', 'night'][(R.state.duel || 0) % 3]; if (n !== W.theme) W.pending = n; } if (d && d.side) W.setSide(d.side); W.flush = false; });
    R.bus.on('duel:clear', () => { W.flush = true; });
    // WebGL の文脈を作り直したとき：空のキャンバスに「次の景色」が描いてあると、いまの空がそれで上書きされる。先作りを捨て、いまの空を描き直す
    if (G.canvas) G.canvas.addEventListener('webglcontextrestored', () => { dropNext(); if (W.theme && W.skyCv !== W.theme) { G.setSky(skySpec(THEMES[W.theme])); W.skyCv = W.theme; } else if (G.skyTex && G.renderer.initTexture) { G.skyTex.needsUpdate = true; G.renderer.initTexture(G.skyTex); } W.preWait = 30; });
  };
  W.distance = 0;
  W.update = (dt, speed) => {
    if (W.pending) { const n = W.pending; W.pending = null; setTheme(n, { force: true }); } else prebuildTick();
    const dz = speed * dt; W.distance += dz;
    for (const c of W.chunks) { const p = c.grp.position; p.z += dz; if (p.z > ZWRAP) p.z -= NCH * CH; c.outline.visible = (SIDECAM ? p.z > -62 && p.z < 86 : p.z > -74 && p.z < 62) && G.quality !== 'low'; c.lines.visible = SIDECAM ? p.z < 165 : p.z > -130; c.shadow.visible = SIDECAM ? p.z < 130 : p.z > -110; }   // 墨線は近くだけ（遠くは細くて見えない）、線の束は前方約150mまで、落ち影は約130mまで（その先は霧）
    if (W.far) { const per = W.far.userData.per; for (const m of W.far.children) { m.position.z += dz; if (m.position.z > per * 0.5 + 200) m.position.z -= per * 2; } }
  };
})();
