// hero.js（P5、docs/130 §3）：主人公の画面。ホームの左上の Lv か、ホームの主人公に触れて開く。?ui4=0 で無し（前と同じく Lv は飾り）
//   姿は焼いた絵でなく、ホームが描いている遊びの 3D そのもの（統括の判定：手の刀が装備と食い違わない・景の時刻が続く・描く量が増えない）。
//   開くとホームのカメラを主人公の斜め前の全身（板まで）へ 1.0 秒で寄せ、閉じると元のカメラへ戻す（揺れを抑える設定では 0.3 秒）。
//   向き：ホームの主人公は背中を向けて滑っている。主人公の体の向きは遊びの動き（motion）が毎コマ決めるので、外から回すとぶつかる。カメラを正面寄り（斜め前）へ回り込ませる。
//   見せる数（コードの事実。勝手に作らない）：
//     威力＝刀の威力 R.swords.power(id)（研ぎ込み。相手の構えを崩す量に掛かる倍率。combat.js の SWm().pow）。Lv は威力に効かない
//     体力＝Lv の倍率 R.meta.stats().life ×100（Lv 1＝100 → Lv 60＝160。受ける傷を割る。崩されにくさも同じ倍率なので出さない）
//   説明の文は書かない。刀を替えるのは刀の札に触れて刀の一覧へ（R.forge.openSwords）。戻ると手の刀は替わっている（swords.js の equip が人物の見た目を塗り直す）
(() => {
  'use strict';
  const R = window.RIDE, Q = R.query || new URLSearchParams(location.search);
  const UI4 = Q.get('ui4') !== '0';
  if (!UI4) return;
  const fmt = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const reduce = () => !!(R.cfg && R.cfg.motion && R.cfg.motion.reduce);
  // ── カメラの寄せ（cam.update を包む：遊びの更新の後、描く前に上書きする。main.js 227 行と同じやり方）──
  const CAMV = { k: 0, to: 0, t0: 0, from: 0, dur: 1.0 };
  const HH = 1.95;   // 板から頭まで（m、少し余白込み）
  const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  let wrapped = false, V = null;
  const wrap = () => { const L = window.__slice; if (wrapped || !L || !L.cam || !L.camera || !L.hero || !L.THREE) return; wrapped = true; const T = L.THREE;
    V = { p0: new T.Vector3(), q0: new T.Quaternion(), p1: new T.Vector3(), q1: new T.Quaternion(), m: new T.Matrix4(), box: new T.Box3(), v: new T.Vector3(), h: new T.Vector3(), mid: new T.Vector3(), dir: new T.Vector3(), up: new T.Vector3(0, 1, 0) };
    const u0 = L.cam.update; L.cam.update = function () { const r = u0.apply(this, arguments); try { after(L); } catch (e) { /* 寄せが失敗しても遊びは止めない */ } return r; }; };
  function after(L) {
    const now = performance.now() / 1000; if (CAMV.k !== CAMV.to) { const u = (now - CAMV.t0) / CAMV.dur; CAMV.k = CAMV.from + (CAMV.to - CAMV.from) * ease(Math.min(1, u)); if (u >= 1) CAMV.k = CAMV.to; }
    const cam = L.camera, hero = L.hero.root;
    if (CAMV.k > 0.0001) { hero.getWorldPosition(V.h);
      // 斜め前（主人公は -z へ向いて滑る）。板から頭までが、画の上の端から数の段の上の縁までの帯に収まる距離と向き（統括：画の高さの約半分）
      //   帯は毎コマ数の段の位置から測る（390 と 375×667 で同じ式）。主人公の高さは板込みで HH
      const H = innerHeight, nums = document.querySelector('.kz-hero:not(.out) .nums'), top = Math.max(48, H * 0.07), feet = nums ? nums.getBoundingClientRect().top - 6 : H * 0.5;
      const tf = Math.tan((cam.fov || 50) * Math.PI / 360), f = Math.max(0.25, (feet - top) / H), d = HH / (f * 2 * tf), yo = 1 - (top + feet) / H;
      V.mid.set(V.h.x, V.h.y + HH * 0.5 - 0.05, V.h.z); V.dir.set(1.5, 0.45, -4.9).normalize();
      V.p1.copy(V.mid).addScaledVector(V.dir, d); V.v.copy(V.mid); V.v.y -= yo * d * tf; V.m.lookAt(V.p1, V.v, V.up); V.q1.setFromRotationMatrix(V.m);
      V.p0.copy(cam.position); V.q0.copy(cam.quaternion);
      cam.position.lerpVectors(V.p0, V.p1, CAMV.k); cam.quaternion.slerpQuaternions(V.q0, V.q1, CAMV.k); cam.updateMatrixWorld(true); }
    // ホームの主人公に触れる所：主人公の箱を毎コマ画面へ写した矩形（決まった割合の箱にしない）
    const hit = document.querySelector('.kz-home .hero-hit'); if (hit && CAMV.k < 0.01) { const r = hitRect(cam, hero); if (!r) { if (hit.style.display !== 'none') hit.style.display = 'none'; }
      else { if (hit.style.display) hit.style.display = ''; hit.style.left = r.x + 'px'; hit.style.top = r.y + 'px'; hit.style.width = r.w + 'px'; hit.style.height = r.h + 'px'; } }
  }
  // 主人公の当たり（QA Q20、docs/156 §15）：見えている主人公の形の内だけ。次の時は作らない（隠す）＝ホームの釦に被らない
  //   (1) 主人公が隠れている (2) 箱の角がカメラの後ろへ回る（写すと画面いっぱいに裏返った）(3) 箱の大半が画の外 (4) 上の段（設定など）と下の欄（つづきから・入口）の間に 44px の高さが残らない
  //   上下は、ホームの上の段の下の縁から、下の欄の上の縁までに切り詰める（釦とは決して重ねない）
  const hitRect = (cam, hero) => { for (let o = hero; o; o = o.parent) if (!o.visible) return null;
    V.box.setFromObject(hero); if (V.box.isEmpty()) return null; const W = innerWidth, H = innerHeight; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < 8; i++) { V.v.set(i & 1 ? V.box.max.x : V.box.min.x, i & 2 ? V.box.max.y : V.box.min.y, i & 4 ? V.box.max.z : V.box.min.z);
      V.p0.copy(V.v).applyMatrix4(cam.matrixWorldInverse); if (V.p0.z > -cam.near) return null;   // カメラの後ろ（写すと裏返る）
      V.v.project(cam); const sx = (V.v.x + 1) / 2 * W, sy = (1 - V.v.y) / 2 * H; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); }
    const pad = 6; x0 -= pad; x1 += pad; y0 -= pad; y1 += pad; const a0 = (x1 - x0) * (y1 - y0);
    const L = document.querySelector('.kz-home'), tb = L && L.querySelector('.top'), mn = L && L.querySelector('.menu');
    const yTop = Math.max(0, tb ? tb.getBoundingClientRect().bottom + 4 : 0), yBot = Math.min(H, mn ? mn.getBoundingClientRect().top - 4 : H);
    const cx0 = Math.max(0, x0), cx1 = Math.min(W, x1), cy0 = Math.max(yTop, y0), cy1 = Math.min(yBot, y1);
    if (cx1 - cx0 < 30 || cy1 - cy0 < 44 || (cx1 - cx0) * (cy1 - cy0) < a0 * 0.3) return null;   // 大半が画の外・釦の欄に隠れる
    return { x: cx0, y: cy0, w: cx1 - cx0, h: cy1 - cy0 }; };
  let cur = null;   // 開いている間の描き直し（刀を替えたら札を描き直す）
  if (R.bus) { R.bus.on('sword:equip', () => { if (cur) cur(); }); R.bus.on('sword:togi', () => { if (cur) cur(); }); }
  const I4 = !!(R.icons && R.icons.on), LB = (k, txt) => (I4 ? R.icons.tag(k) : txt);   // 概念の印（js/icons.js）。?ui4=0 で前の字
  const go = (to) => { wrap(); CAMV.from = CAMV.k; CAMV.to = to; CAMV.t0 = performance.now() / 1000; CAMV.dur = reduce() ? 0.3 : 1.0; };
  function open(from) {
    const H = R.home, M = R.meta, W = R.swords; if (!H || !H.sheet || !M) return null;
    const K = H.kit, $ = K.$;
    const { L, body } = H.sheet('hero', 'kz-hero', 'ナギ', from || 'home', { back: '戻る', onClose: () => { go(0); cur = null; } });
    go(1);
    const draw = () => { const lv = M.lv(), rate = M.xpRate ? M.xpRate() : 0, life = Math.round(M.stats().life * 100);
      const eq = W && W.equipped ? W.equipped() : null, togi = eq ? W.togi(eq.id) : 0, pow = eq ? W.power(eq.id) : 1, tier = eq && W.TIERS ? W.TIERS[eq.tier] : null;
      const ab = eq && W.AB ? W.AB[eq.ab] : null, abv = eq ? (W.abShort(eq.id) || '').replace(ab ? ab.name : '', '').trim() : '';
      body.innerHTML = `<div class="fig" aria-hidden="true"></div><div class="nums">
          <div class="n lv"><span class="k">${LB('grow', 'Lv')}</span><b class="num">${lv}</b><i class="g"><i style="transform:scaleX(${Math.max(0, Math.min(1, rate)).toFixed(3)})"></i></i></div>
          <div class="n hp"><span class="k">${LB('life', '体力')}</span><b class="num">${fmt(life)}</b>${I4 ? '' : `<i class="g from"><i style="transform:scaleX(${Math.max(0.02, Math.min(1, (life - 100) / 60)).toFixed(3)})"></i></i>`}</div>
          <div class="n pw"><span class="k">${LB('pow', '威力')}</span><b class="num${eq && eq.tier === 4 ? ' pwj' : ''}">${fmt(W && W.powNum && eq ? W.powNum(eq.id) : Math.round(pow * 500))}</b></div>
        </div>`;
      if (eq) { const card = K.btn('swd t' + eq.tier, '', () => { if (R.forge && R.forge.openSwords) R.forge.openSwords(); }, { snd: 'ui_move' });
        const cv = document.createElement('canvas'), dpr = Math.min(3, window.devicePixelRatio || 1), CW = 300, CH = 52; cv.width = CW * dpr; cv.height = CH * dpr; cv.style.width = CW + 'px'; cv.style.height = CH + 'px';
        const x = cv.getContext('2d'); x.scale(dpr, dpr);
        try { W.drawSword(x, eq, CW * 0.7, CH * 0.5, 200, { drawn: 0.42, glow: 0, glint: 0.5 }); } catch (e) { /* 絵が無くても札は出す */ }
        card.appendChild(cv);
        card.appendChild($('div', 'tx', `<span class="tier">${tier ? tier.name : ''}</span><span class="nm">${eq.name}</span>${W.kasHTML ? W.kasHTML(W.kas(eq.id)) : ''}${togi ? `<span class="tg">${LB('togi', '研ぎ ')}＋${togi}</span>` : ''}${(() => { const a1 = ab ? `<span class="ab">${ab.name}<b>${abv}</b></span>` : '', lf = W.lifeOf && W.lifeOf(eq.id) ? ((LF) => `<span class="ab lf">${LB('life', '')}${LF.name}<b>${LF.short}</b></span>`)((W.lifeInfo && W.lifeInfo(eq.id)) || W.LIFE) : ''; return lf ? `<span class="abs">${a1}${lf}</span>` : a1; })()}`));   // 段の特典（国宝刀・神器刀）：2 行目に「命 ＋1」
        card.setAttribute('aria-label', eq.name); body.appendChild(card); } };
    draw(); cur = draw;   // 刀を替えた（sword:equip）・研いだ（sword:togi）時に、札を今の装備で描き直す
    return L;
  }
  // ホームの主人公に触れても開く：押せる所は after() が毎コマ主人公の箱に合わせる
  const addHit = () => { const L = document.querySelector('.kz-home'); if (!L || L.querySelector('.hero-hit')) return; const H = R.home; if (!H || !H.kit) return; wrap();
    const b = H.kit.btn('hero-hit', '', () => open('home'), { snd: 'ui_move' }); b.setAttribute('aria-label', '主人公'); b.style.display = 'none'; L.insertBefore(b, L.firstChild ? L.firstChild.nextSibling : null); };   // 層の始め（幕の次）に置く＝上の段・下の欄・釦が上に描かれ、指も先に受ける（docs/156 §15）。位置が決まるまで隠す
  if (R.bus) R.bus.on('title', () => setTimeout(addHit, 0));
  const iv = setInterval(() => { addHit(); if (document.querySelector('.kz-home .hero-hit')) clearInterval(iv); }, 500); setTimeout(() => clearInterval(iv), 20000);
  R.heroScreen = { open, cam: () => ({ k: CAMV.k, to: CAMV.to }) };   // R.hero は main.js の主人公の人物（3D）なので、別の名
})();
