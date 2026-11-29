// clip.js：拡散のための「切り抜き」。決めの瞬間の静止画 → 共有カード（1280×720）、12コマの見せ場ループ、リザルトの SHARE。担当R3。docs/59 §8。
// ほかの模块は書き換えない：R.gfx.render（描いた直後に写す）、R.ui.result（リザルトに札を足す）、R.ui.update（ループの再生）を包むだけ。
// 写すのは 3D の画面＋速度線の板だけ（HUD・カットインは DOM なので入らない＝きれいな一枚になる）。
// URL：?noclip で無効。?bot のときは動かない（?bot&clip で動く）。?cardtest で数コマ後に強制的に一枚作る（=result でリザルトも出す、=sheet で拡大も開く）。
(() => {
  const R = window.RIDE, C = (R.clip = R.clip || {}), Q = R.query, B = R.bus;
  const IND = '#1b1c4a', IN2 = '#4d4fa8', YEL = '#ffd21f', INK = '#0b0b24';
  const TEST = Q.has('cardtest'), ON = !Q.has('noclip') && (TEST || !Q.has('bot') || Q.has('clip'));
  const CFG = (C.CFG = { stillW: 1280, loopW: 480, loopN: 12, loopFps: 12, loopQ: 0.72, loopCap: 3e6, finAt: 0.47, parryAt: 0.05, cardW: 1280, cardH: 720 });
  // still＝いちばんの一枚（canvas）、spare＝次に写す先（入れ替えて使う）。loop＝いちばんの見せ場（JPEG の Blob 12枚）、rec＝録っている途中
  const ST = (C.state = { on: ON, still: null, spare: null, prio: -1, kind: '', pend: null, loop: null, rec: null, small: null, chain: 0, duel: 0, boss: false, gen: 0, card: null, file: null, url: '', ms: { n: 0, max: 0, sum: 0 } });
  const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const sfx = (n) => { try { R.audio && R.audio.sfx && R.audio.sfx(n); } catch (e) {} };
  const low = () => ((R.gfx && R.gfx.quality) || (R.cfg && R.cfg.quality) || 'mid') === 'low';

  // ───────── 写す（描いた直後の同じコマで。preserveDrawingBuffer なしでも、ここなら中身がある） ─────────
  function grab(cv, maxW) {
    const src = R.gfx.canvas, sw = src && src.width, sh = src && src.height; if (!sw || !sh) return false;
    const w = Math.min(maxW, sw), h = Math.max(2, Math.round(w * sh / sw)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const c = cv.getContext('2d'); c.drawImage(src, 0, 0, w, h); const ov = R.gfx.ov; if (ov && ov.width) c.drawImage(ov, 0, 0, w, h);
    return true;
  }
  // 敵の頭が画面の左上にあるか（あれば題字を右上へ逃がす。決めの一枚で相手を隠さない）
  let hv = null;
  function enemyTopLeft() { try { const e = R.enemy; if (!e || !e.headPos || !window.THREE) return false; hv = hv || new THREE.Vector3(); e.headPos(hv); hv.project(R.gfx.camera); return hv.z < 1 && hv.x < 0.1 && hv.y > 0.05; } catch (x) { return false; } }
  const stat = (t0) => { const d = performance.now() - t0, m = ST.ms; m.n++; m.sum += d; if (d > m.max) m.max = d; };
  function startRec(prio) {
    if (low()) return;   // 画質 low では見せ場ループを録らない（静止画だけ）
    if (!ST.small) ST.small = document.createElement('canvas');
    ST.rec = { prio, frames: [], n: 0, got: 0, bytes: 0, next: R.time.real, gen: ST.gen, w: 0, h: 0 };
  }
  function afterRender() {
    if (!ST.on || R.state.paused) return;
    const now = R.time.real;
    if (TEST) testTick();
    const p = ST.pend;
    if (p && now >= p.at) {
      ST.pend = null;
      if (p.prio >= ST.prio) { const t0 = performance.now(); if (!ST.spare) ST.spare = document.createElement('canvas'); if (grab(ST.spare, CFG.stillW)) { const s = ST.still; ST.still = ST.spare; ST.spare = s; ST.prio = p.prio; ST.kind = p.kind; ST.logoRight = enemyTopLeft(); } stat(t0); }
    }
    const rec = ST.rec;
    if (rec && now >= rec.next) {
      const t0 = performance.now(), i = rec.n++; rec.next = Math.max(rec.next + 1 / CFG.loopFps, now + 0.5 / CFG.loopFps);
      if (rec.n >= CFG.loopN) ST.rec = null;
      if (grab(ST.small, CFG.loopW)) {
        rec.w = ST.small.width; rec.h = ST.small.height;
        ST.small.toBlob((b) => {
          if (rec.gen !== ST.gen) return; rec.got++; if (b) { rec.frames[i] = b; rec.bytes += b.size; }
          if (rec.got >= CFG.loopN) { rec.frames = rec.frames.filter(Boolean); if (rec.frames.length >= 6 && rec.bytes <= CFG.loopCap && (!ST.loop || rec.prio >= ST.loop.prio)) ST.loop = rec; }
        }, 'image/jpeg', CFG.loopQ);
      } else rec.got++;
      stat(t0);
    }
  }
  function reset() { ST.gen++; ST.prio = -1; ST.kind = ''; ST.pend = null; ST.loop = null; ST.rec = null; ST.chain = 0; }
  function free() {   // タイトルへ戻ったら全部手放す（canvas は大きさ 0 にして裏の画素も返す）
    reset(); closeView(); [ST.still, ST.spare, ST.small, ST.card].forEach((cv) => { if (cv) cv.width = cv.height = 0; }); ST.still = ST.spare = ST.small = ST.card = null;
  }
  if (ON) {
    B.on('duel:start', (d) => { if (!d || !d.n) reset(); ST.duel = (d && d.n) | 0; ST.boss = !!(d && d.kind === 'boss'); ST.chain = 0; });
    B.on('parry', (d) => {
      if (!d || !d.perfect) { ST.chain = 0; return; }
      const prio = 10 + Math.min(++ST.chain, 9);
      if (prio > ST.prio && (!ST.pend || ST.pend.prio < prio)) ST.pend = { at: R.time.real + CFG.parryAt, prio, kind: 'parry' };
      if (ST.chain >= 3 && !ST.rec && (!ST.loop || ST.loop.prio < prio)) startRec(prio);
    });
    B.on('playerHit', () => { ST.chain = 0; });
    B.on('finisher', (d) => { const kill = !d || d.kill !== false, prio = (kill ? 60 : 50) + ST.duel + (kill && ST.boss ? 10 : 0); ST.pend = { at: R.time.real + CFG.finAt, prio, kind: 'finisher' }; startRec(prio); });
    B.on('title', free);
    const r0 = R.gfx.render; R.gfx.render = function (rdt) { r0.call(this, rdt); try { afterRender(); } catch (e) { ST.on = false; console.error('[clip]', e); } };
  }

  // ───────── 共有カード（2D canvas、全部ベクタ。外部素材なし） ─────────
  const FF = 'RideD, RideJ, "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", "Noto Sans CJK JP", "Arial Black", sans-serif';
  const BURST = [50, 0, 58, 18, 75, 5, 74, 25, 95, 22, 84, 40, 100, 50, 84, 60, 96, 80, 75, 76, 76, 96, 58, 83, 50, 100, 41, 82, 24, 95, 26, 75, 4, 79, 16, 60, 0, 50, 17, 39, 5, 20, 26, 25, 25, 4, 42, 18];
  function compose(d) {
    const W = CFG.cardW, H = CFG.cardH, s = ST.still; if (!s || !s.width) return null;
    const cv = ST.card || (ST.card = document.createElement('canvas')); cv.width = W; cv.height = H;
    const c = cv.getContext('2d'), F = (px) => `900 ${px}px ${FF}`;
    const P = (pts, col) => { c.beginPath(); for (let i = 0; i < pts.length; i += 2) (i ? c.lineTo(pts[i], pts[i + 1]) : c.moveTo(pts[i], pts[i + 1])); c.closePath(); c.fillStyle = col; c.fill(); };
    const T = (txt, x, y, px, fill, stroke, lw) => { c.font = F(px); if (stroke) { c.lineJoin = 'round'; c.lineWidth = lw; c.strokeStyle = stroke; c.strokeText(txt, x, y); } c.fillStyle = fill; c.fillText(txt, x, y); };
    const win = d.win !== false, rank = String(d.rank || '').slice(0, 1).toUpperCase(), score = String(Math.round(+d.score || 0)), hasRank = win && !!rank && rank !== '-';
    const yL = 662, yR = 604, ang = Math.atan2(yR - yL, W), yT = (x) => yL + (yR - yL) * x / W, ST_H = 30;   // 下の斜めの帯（右上がり）
    // 1) 写真：帯の上へ「覆う」ように置く（下端を合わせ、上を切る。足もとの板を残す）
    c.fillStyle = IND; c.fillRect(0, 0, W, H);
    const sc = Math.max(W / s.width, yL / s.height), dw = s.width * sc, dh = s.height * sc; c.imageSmoothingQuality = 'high'; c.drawImage(s, (W - dw) / 2, yL - dh, dw, dh);
    // 2) 帯：黒の面＋網点＋黄の細帯（KEEP MOVING）
    P([0, yL, W, yR, W, H, 0, H], INK);
    c.save(); c.beginPath(); c.moveTo(0, yL + ST_H); c.lineTo(W, yR + ST_H); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.clip(); c.fillStyle = IN2;
    for (let y = 600, r = 0; y < H + 12; y += 11, r++) for (let x = 250 + (r & 1) * 5.5; x < 780; x += 11) { const k = Math.min(1, (x - 250) / 300) * Math.min(1, (780 - x) / 240), rad = 4.4 * k; if (rad > 0.5) { c.beginPath(); c.arc(x, y, rad, 0, 6.2832); c.fill(); } }
    c.restore();
    P([0, yL - 5, W, yR - 5, W, yR + ST_H, 0, yL + ST_H], YEL);
    c.save(); c.translate(0, yL + ST_H - 7.5); c.rotate(ang); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    { let x = 26; for (let i = 0; i < 4 && x < W; i++) { T('KEEP MOVING', x, 0, 23, INK); x += c.measureText('KEEP MOVING').width + 22; P([x, -17, x + 26, -17, x + 14, -2, x - 12, -2], INK); x += 44; T('止まるな。', x, -1, 22, INK); x += c.measureText('止まるな。').width + 22; P([x, -17, x + 26, -17, x + 14, -2, x - 12, -2], INK); x += 44; } }
    c.restore();
    // 3) 帯の中：左にタグ、右に点数
    c.save(); c.translate(28, yT(28) + ST_H + 27); c.rotate(ang); T('#鈍NAMAKURA', 0, 0, 21, '#fff'); c.restore();
    { const sx = hasRank ? 968 : W - 30; c.save(); c.translate(sx, yT(sx) + ST_H + (hasRank ? 50 : 64)); c.rotate(ang); c.textAlign = 'right'; T(score, 0, 0, hasRank ? 58 : 66, '#fff'); const nw = c.measureText(score).width; T('SCORE', -nw - 18, -2, 24, YEL); c.restore(); }
    // 4) 題字（左上）：黄の札に「鈍」、黒い札に NAMAKURA
    const lx = ST.logoRight ? W - 752 : 0;
    c.save(); c.translate(34 + lx, 30); c.rotate(-0.07);
    P([118, 34, 668, 22, 650, 124, 104, 128], INK); P([650, 124, 668, 22, 684, 30, 664, 132], IN2);
    c.textAlign = 'left'; T('NAMAKURA', 150, 105, 72, '#fff');
    c.restore();
    c.save(); c.translate(92 + lx, 92); c.rotate(-0.12); P([-66, -66, 66, -66, 66, 66, -66, 66], INK); c.translate(-7, -8); P([-64, -64, 64, -64, 64, 64, -64, 64], YEL); c.textAlign = 'center'; c.textBaseline = 'middle'; T('鈍', 0, 4, 104, INK); c.restore();
    // 5) ランク（右下の角。人物は中央〜上に来るので、ここなら隠さない）：とげの台に一文字。負けは出さない
    if (hasRank) {
      const cx = 1140, cy = 596, burst = (r, rot, col) => { c.save(); c.translate(cx, cy); c.rotate(rot); const a = []; for (let i = 0; i < BURST.length; i += 2) a.push((BURST[i] - 50) / 50 * r, (BURST[i + 1] - 50) / 50 * r); P(a, col); c.restore(); };
      burst(142, 0.1, INK); burst(116, 0.1, YEL);
      c.save(); c.translate(cx, cy + 6); c.rotate(-0.14); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = F(170); c.lineJoin = 'round'; c.lineWidth = 26; c.strokeStyle = INK; c.strokeText(rank, 0, 0); c.fillStyle = IN2; c.fillText(rank, 7, 8); c.fillStyle = '#fff'; c.fillText(rank, 0, 0); c.restore();
      c.save(); c.translate(cx - 164, cy - 56); c.rotate(-0.14); P([-8, -30, 112, -34, 104, 6, -16, 10], INK); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; T('RANK', 2, 0, 28, YEL); c.restore();
    }
    // 6) 縁
    c.lineWidth = 12; c.strokeStyle = INK; c.strokeRect(0, 0, W, H);
    return cv;
  }
  C.compose = compose;
  const pageURL = () => String(location.href).split(/[?#]/)[0];
  const caption = (d) => { const sc = Math.round(+d.score || 0), rk = String(d.rank || '').slice(0, 1).toUpperCase(); return `鈍 NAMAKURA — 止まるな。KEEP MOVING. ${d.win !== false && rk && rk !== '-' ? 'RANK ' + rk + ' / ' : ''}${sc} #鈍NAMAKURA #NAMAKURA`; };
  C.caption = caption; C.pageURL = pageURL;

  // ───────── リザルトの札・SHARE・拡大 ─────────
  const CSS = `
.ck{position:absolute;z-index:3;right:calc(5rem + env(safe-area-inset-right));top:56.5rem;display:flex;align-items:center;gap:2rem;transform:rotate(-4deg);animation:ckin .42s var(--ob) 1.8s both}
.rs.ov .ck{right:auto;left:calc(7rem + env(safe-area-inset-left));top:57.5rem;gap:1.4rem;animation-delay:.5s}
@keyframes ckin{from{transform:rotate(-14deg) scale(1.7);opacity:0}to{transform:rotate(-4deg) scale(1);opacity:1}}
.rui .ck-p{position:relative;pointer-events:auto;cursor:pointer;background:#fff;padding:.6rem;box-shadow:.8rem .8rem 0 ${INK};width:28.4rem;height:16.5rem;transform:rotate(-2deg)}
.rui .ck-p.lp{width:22.4rem;height:13.1rem;transform:rotate(4deg) translateY(1.2rem);margin-left:-1.6rem}
.ck-p canvas{display:block;width:100%;height:100%;background:${IND}}
.ck-p em{position:absolute;left:-1rem;top:-1.3rem;font-style:normal;font-size:1.7rem;letter-spacing:.1em;background:${INK};color:${YEL};padding:.35rem .9rem .45rem;transform:rotate(-5deg)}
.ck-s{position:relative;height:9.4rem;min-height:44px;min-width:44px;padding:0 2.8rem 0 3rem !important;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.5rem;transform:skewX(-14deg);transition:transform .15s var(--ob)}
.ck-s::before{content:'';position:absolute;inset:0;background:#fff;clip-path:polygon(4% 0,100% 7%,96% 100%,0 91%);box-shadow:none}
.ck-s::after{content:'';position:absolute;inset:0;background:${INK};clip-path:polygon(4% 0,100% 7%,96% 100%,0 91%);transform:translate(.7rem,.7rem);z-index:-1}
.ck-s b{position:relative;font-size:4rem;color:${INK};letter-spacing:.03em}.ck-s i{position:relative;font-style:normal;font-size:1.8rem;color:${IND};letter-spacing:.1em}
.ck-s:active,.ck-s.go{transform:skewX(-14deg) scale(1.08)}.ck-s.go::before{background:${YEL}}
.ck-s.wait{opacity:.55}
.rui .cs{position:absolute;inset:0;z-index:8;pointer-events:auto;background:rgba(11,11,36,.95);animation:fadeup .12s both}
.cs-c{position:absolute;left:calc(6rem + env(safe-area-inset-left));top:9.5rem;width:106rem;height:60.2rem;background:#fff;padding:.9rem;transform:rotate(-2deg);box-shadow:1.3rem 1.3rem 0 ${IN2};animation:ckin2 .3s var(--ob) both}
@keyframes ckin2{from{transform:rotate(-8deg) scale(.8);opacity:0}to{transform:rotate(-2deg) scale(1);opacity:1}}
.rui .cs-c img{display:block;width:100%;height:100%;pointer-events:auto;-webkit-touch-callout:default;-webkit-user-select:auto;user-select:auto}
.cs-t{position:absolute;left:calc(8rem + env(safe-area-inset-left));top:2.6rem;font-size:4.2rem;letter-spacing:.08em;transform:rotate(-2deg)}.cs-t small{font-size:2.2rem;color:${YEL};margin-left:1.4rem;letter-spacing:.14em}
.cs-r{position:absolute;right:calc(4rem + env(safe-area-inset-right));top:6rem;width:38rem;display:flex;flex-direction:column;align-items:flex-end;gap:1.5rem}
.cs-r .ck-p.lp{width:30rem;height:17.4rem;margin:0 2rem 1.4rem 0;transform:rotate(3deg);cursor:default}
.cs-r .ck-s{width:34rem;height:9rem;flex-direction:row;gap:1.2rem;text-decoration:none}
.rui a.ck-s{pointer-events:auto;cursor:pointer}
.cs-r .ck-s.dk::before{background:${IN2}}.cs-r .ck-s.dk b{color:#fff}.cs-r .ck-s.dk i{color:${YEL}}
.cs-h{position:absolute;left:calc(8rem + env(safe-area-inset-left));top:74rem;width:104rem;font:600 2.3rem/1.5 -apple-system,'Hiragino Sans','Noto Sans JP',sans-serif;letter-spacing:.04em;color:rgba(255,255,255,.82)}
.cs-h b{color:${YEL};font-weight:700}`;
  let V = null, styled = false;   // V＝いま出ているリザルトの札
  const tap = (el, fn) => { ['pointerdown', 'pointerup'].forEach((n) => el.addEventListener(n, (e) => e.stopPropagation())); el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); };
  const btn = (en, jp, fn, cls) => { const b = mk('button', 'ck-s' + (cls ? ' ' + cls : ''), `<b>${en}</b><i>${jp}</i>`); tap(b, (e) => { if (b.classList.contains('wait')) return; b.classList.add('go'); setTimeout(() => b.classList.remove('go'), 220); sfx('ui_ok'); fn(e, b); }); return b; };
  const coverDraw = (cv, src) => { const c = cv.getContext('2d'), w = cv.width, h = cv.height, sw = src.naturalWidth || src.width, sh = src.naturalHeight || src.height; if (!sw || !sh) return; const k = Math.max(w / sw, h / sh); c.drawImage(src, (w - sw * k) / 2, (h - sh * k) / 2, sw * k, sh * k); };
  function closeView() {
    if (!V) return; const v = V; V = null;
    if (v.sheet) v.sheet.remove(); if (v.box) v.box.remove(); v.urls.forEach((u) => { try { URL.revokeObjectURL(u); } catch (e) {} }); v.imgs.forEach((im) => { im.onload = null; im.src = ''; });
    if (ST.url) { try { URL.revokeObjectURL(ST.url); } catch (e) {} ST.url = ''; } ST.file = null; if (ST.card) { ST.card.width = ST.card.height = 0; ST.card = null; }
    if (v.key) window.removeEventListener('keydown', v.key, true);
  }
  function attach(d) {
    closeView(); if (!ST.on || !ST.still || !ST.still.width) return;
    const el = [...document.querySelectorAll('#ui .rs')].pop(); if (!el) return;
    if (!styled) { styled = true; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }
    const t0 = performance.now(), card = compose(d); if (!card) return; ST.cardMs = performance.now() - t0;
    const v = (V = { el, d, box: mk('div', 'ck'), urls: [], imgs: [], ready: 0, t: 0, fi: -1, sheet: null, loops: [], shareBtns: [], text: caption(d), link: pageURL() });
    // 札（共有カードの縮小）。押すと拡大
    const ph = mk('div', 'ck-p'), th = mk('canvas'); th.width = 480; th.height = 270; th.getContext('2d').drawImage(card, 0, 0, 480, 270); ph.appendChild(th); tap(ph, () => { sfx('ui_move'); openSheet(); }); v.box.appendChild(ph);
    // 見せ場ループ（あれば）
    const lp = ST.loop;
    if (lp && lp.frames.length) {
      const lpEl = mk('div', 'ck-p lp'), lc = mk('canvas'); lc.width = 384; lc.height = 216; lpEl.appendChild(lc); lpEl.appendChild(mk('em', '', 'REPLAY')); tap(lpEl, () => { sfx('ui_move'); openSheet(); }); v.box.appendChild(lpEl); v.loops.push(lc);
      lp.frames.forEach((b, i) => { const u = URL.createObjectURL(b), im = new Image(); v.urls.push(u); v.imgs[i] = im; im.onload = () => { v.ready++; }; im.src = u; });
    }
    const sb = btn('SHARE', 'シェア', () => doShare(), 'wait'); v.shareBtns.push(sb); v.box.appendChild(sb);
    el.appendChild(v.box);
    // 共有する画像は先に作っておく（押した瞬間に navigator.share を呼ぶため。押してから作ると「ユーザーの操作の中」でなくなる）
    const done = (b) => { if (V !== v) return; if (b) { const png = b.type === 'image/png'; try { ST.file = new File([b], 'namakura.' + (png ? 'png' : 'jpg'), { type: b.type }); } catch (e) { ST.file = b; } ST.url = URL.createObjectURL(b); } v.shareBtns.forEach((x) => x.classList.remove('wait')); if (v.sheet) fillSheet(); };
    try { card.toBlob((b) => { if (b) done(b); else card.toBlob(done, 'image/jpeg', 0.9); }, 'image/png'); } catch (e) { done(null); }
  }
  function canShareFile() { try { return !!(ST.file && ST.file.name && navigator.share && navigator.canShare && navigator.canShare({ files: [ST.file] })); } catch (e) { return false; } }
  function download() { if (!ST.url || !('download' in HTMLAnchorElement.prototype)) return false; const a = document.createElement('a'); a.href = ST.url; a.download = (ST.file && ST.file.name) || 'namakura.png'; a.style.display = 'none'; document.body.appendChild(a); a.click(); a.remove(); return true; }
  function doShare() {
    const v = V; if (!v) return ''; let how = '';
    if (canShareFile()) {
      how = 'share-file';
      try { navigator.share({ files: [ST.file], title: '鈍 NAMAKURA', text: v.text + '\n' + v.link }).catch((e) => { if (e && e.name === 'AbortError') return; if (V === v) { openSheet(); hint('共有を開けませんでした。<b>SAVE</b> で保存するか、画像を<b>長押し</b>して保存してください。'); } }); } catch (e) { how = ''; }
    }
    if (!how) { if (download()) { how = 'download'; if (v.sheet) hint('画像を保存しました。<b>COPY</b> で紹介文とリンクを写して、いっしょに貼ってください。'); } else { how = 'hint'; openSheet(); hint('画像を<b>長押し</b>して保存してください。'); } }
    C.lastShare = how; return how;
  }
  function copyLink(b) {
    const v = V; if (!v) return; const txt = v.text + '\n' + v.link, ok = () => { if (b) { const t = b.querySelector('b'); t.textContent = 'COPIED'; setTimeout(() => { t.textContent = 'COPY'; }, 1400); } }, ng = () => hint('写せませんでした。リンク：<b>' + v.link.replace(/[&<>"]/g, '') + '</b>');
    const old = () => { try { const ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:0;top:0;opacity:0;font-size:16px;-webkit-user-select:text;user-select:text'; document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, txt.length); const r = document.execCommand('copy'); ta.remove(); r ? ok() : ng(); } catch (e) { ng(); } };
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, old); else old(); } catch (e) { old(); }
  }
  function hint(html) { if (V && V.sheet) V.sheet.querySelector('.cs-h').innerHTML = html; }
  function fillSheet() { const v = V; if (!v || !v.sheet) return; const img = v.sheet.querySelector('.cs-c img'); if (ST.url && img.getAttribute('src') !== ST.url) img.src = ST.url; const a = v.sheet.querySelector('a.ck-s'); if (a && ST.url) { a.href = ST.url; a.download = (ST.file && ST.file.name) || 'namakura.png'; a.classList.remove('wait'); } }
  function openSheet() {
    const v = V; if (!v || v.sheet) return; const root = document.querySelector('#ui .rui'); if (!root) return;
    const s = (v.sheet = mk('div', 'cs')); ['pointerdown', 'pointerup', 'click'].forEach((n) => s.addEventListener(n, (e) => e.stopPropagation()));
    s.appendChild(mk('div', 'cs-t', 'PHOTO<small>きりぬき</small>'));
    const c = mk('div', 'cs-c'), img = mk('img'); img.alt = '鈍 NAMAKURA'; img.draggable = false; img.addEventListener('contextmenu', (e) => e.stopPropagation()); c.appendChild(img); s.appendChild(c);   // 長押しの保存を生かす（main.js は contextmenu を全体で止めている）
    const r = mk('div', 'cs-r');
    if (v.imgs.length) { const lpEl = mk('div', 'ck-p lp'), lc = mk('canvas'); lc.width = 480; lc.height = 270; lpEl.appendChild(lc); lpEl.appendChild(mk('em', '', 'REPLAY')); r.appendChild(lpEl); v.loops.push(lc); v.fi = -1; }
    const sb = btn('SHARE', 'シェア', () => doShare(), ST.url ? '' : 'wait'); v.shareBtns.push(sb); r.appendChild(sb);
    const a = mk('a', 'ck-s dk wait', '<b>SAVE</b><i>ほぞん</i>'); ['pointerdown', 'pointerup', 'click'].forEach((n) => a.addEventListener(n, (e) => { e.stopPropagation(); if (n === 'click') { if (!ST.url) e.preventDefault(); else { sfx('ui_ok'); hint('画像を保存しました。開いただけのときは、画像を<b>長押し</b>して保存してください。'); } } })); r.appendChild(a);
    r.appendChild(btn('COPY', 'リンク', (e, b) => copyLink(b), 'dk'));
    r.appendChild(btn('CLOSE', 'とじる', () => closeSheet(), 'dk'));
    s.appendChild(r);
    s.appendChild(mk('div', 'cs-h', canShareFile() || !ST.url ? '<b>SHARE</b> で画像と紹介文をそのまま送れます。画像の<b>長押し</b>でも保存できます。' : '<b>SAVE</b> で画像を保存できます（画像の<b>長押し</b>でも）。<b>COPY</b> は紹介文とリンクを写します。'));
    root.appendChild(s); fillSheet();
    v.key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); closeSheet(); } }; window.addEventListener('keydown', v.key, true);
  }
  function closeSheet() { const v = V; if (!v || !v.sheet) return; v.sheet.remove(); v.sheet = null; v.loops.length = Math.min(v.loops.length, 1); v.shareBtns.length = 1; v.fi = -1; if (v.key) { window.removeEventListener('keydown', v.key, true); v.key = null; } sfx('ui_back'); }
  function uiTick(rdt) {
    const v = V; if (!v) return; if (!v.el.isConnected) { closeView(); return; }   // リザルトが閉じたら（やり直し・次へ・タイトル）、札と Blob の URL を片づける
    const n = v.imgs.length; if (!n || v.ready < n) return;
    v.t += rdt; const fi = Math.floor(v.t * CFG.loopFps) % (n + 5); if (fi === v.fi) return; v.fi = fi;   // 最後のコマで 5 コマぶん止めてから頭へ戻る
    const im = v.imgs[Math.min(fi, n - 1)]; for (const lc of v.loops) coverDraw(lc, im);
  }
  if (ON) {
    const res0 = R.ui.result; R.ui.result = function (d, o) { const r = res0.call(this, d, o); try { attach(d || {}); } catch (e) { console.error('[clip] result', e); } return r; };
    const up0 = R.ui.update; R.ui.update = function (rdt) { if (up0) up0.call(this, rdt); try { uiTick(rdt || 0); } catch (e) { console.error('[clip] ui', e); V = null; } };
  }
  C.share = doShare; C.open = openSheet; C.close = closeSheet; C.free = free;
  C.view = () => V;

  // ───────── 試験：?cardtest（数コマ後に、いまの画面で強制的に一枚とループを作る） ─────────
  const test = { n: 0, step: 0 };
  function testTick() {
    if (test.step === 2 || R.state.phase === 'title' || R.state.phase === 'boot') return;
    const at = +Q.get('cardat') || 8;
    if (test.step === 0 && ++test.n >= at) { test.step = 1; ST.pend = { at: 0, prio: 99, kind: 'test' }; startRec(99); return; }
    if (test.step === 1 && !ST.rec && !ST.pend && (ST.loop || low())) {
      test.step = 2; const d = { win: Q.get('cardwin') !== '0', rank: Q.get('cardrank') || 'S', score: +(Q.get('cardscore') || 27900), time: 38.7, perfects: 8, maxCombo: 47, stage: 1 }, mode = Q.get('cardtest');
      if (mode === 'result' || mode === 'sheet') { R.ui.result(d, {}); if (mode === 'sheet') openSheet(); } else { compose(d); }
      C.test = { done: true, still: [ST.still.width, ST.still.height], loop: ST.loop ? { n: ST.loop.frames.length, bytes: ST.loop.bytes, w: ST.loop.w, h: ST.loop.h } : null, ms: ST.ms, cardMs: ST.cardMs };
      console.log('[clip] cardtest', JSON.stringify(C.test));
    }
  }
})();
