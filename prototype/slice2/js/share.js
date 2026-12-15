// share.js：とどめの一太刀を残す口（RV、docs/175 §9。MK の頼み a・c、docs/171 §3.1・§3.3）。**旗 ?share=1 の時だけ動く（既定は切）**。
//   docs/01 2026-12-05 F（決めの動画共有はゲームデザインとしては扱わない）に沿い、遊びの流れには入れない：勝った後の画面に「残す」を 1 つ置くだけ。見返りは無い。値段・ガチャ・玉鋼の数は映さない。
//   写し：rewind.js の写しの道具（R.rewind.gpu。負けの巻き戻しは消したが道具は残す。blitFramebuffer で GPU の描き先へ縮めて写す。読み戻しなし）を使う。ステージの最後の戦いの間だけ、
//     倒す前の 0.6 秒（0.1 秒ごとに 6 枚、輪で回す）と、倒した後の寄せの画（0.12 秒ごとに 6 枚）＝**12 枚×540×960（GPU に約 25MB）**。寄せの画も写す（負けの巻き戻しとは逆）。写す所は 2 人（主人公と相手）を囲む 9:16 の箱（余白つき、画面の高さの 38% 以上）＝同じ GPU の量で人を大きく細かく。
//     読むのは「残す」を押した時だけ（readPixels 12 回）。
//   書き出す物：A＝とどめの 4 コマを 2×2 に並べた縦の画（1080×1920）、札＝一番強い 1 コマを背にした縦の画（1080×1920、字はステージの名と時間の 1 つだけ）。曲は入れない（画だけ）。
//   共有：navigator.share({ files }) が使えればそれで（iOS の共有シート）。使えなければ、2 枚の画を出す層（長押しで保存）。**WKWebView で navigator.share が動くかは未確認（実機）**
(() => {
  'use strict';
  const R = window.RIDE = window.RIDE || {}, Q = R.query = R.query || new URLSearchParams(location.search);
  const ON = Q.get('share') === '1' && Q.get('rew') !== '0' && Q.get('lose2') !== '0';
  const SH = R.share = { on: false, stat: () => ({ on: false }) };
  if (!ON) return;
  const NAME = '風切', ROMA = 'KAZAKIRI', TAG = '#KAZAKIRI';   // docs/01 2026-12-14（英字は KAZAKIRI）
  const SCN = { 1: '凪の坂', 2: '西日の通り', 3: '河川敷と鉄橋', 4: '灯の消える街', 5: '', 6: '', 7: '' };
  const K = { pre: 6, post: 6, w: 540, h: 960, buf: [], post0: [], ph: 'off', vt: 0, last: -9, t0: null, part: false, rt: null, shots: 0, gpu: null };
  const sim = () => (R.combat && R.combat.sim ? R.combat.sim() : null), real = () => (R.time ? R.time.real : 0);
  const stage = () => !!(R.stages && R.stages.current && !R.stages.dojo && !R.stages.ring && !(R.end && R.end.on));
  const lastFight = (S) => { const F = R.combat && R.combat.FIGHTS; return !!(S && F && F.length && S.ei === F.length - 1); };
  const gpu = () => { if (K.gpu === null) { const mk = R.rewind && R.rewind.gpu; K.gpu = mk ? mk(K.pre + K.post, K.w, K.h, (W, H) => { const h = Math.min(H, Math.round(W * 16 / 9)), w = Math.round(h * 9 / 16), x = Math.round((W - w) / 2), y = Math.round((H - h) / 2); return [x, y, x + w, y + h]; }) : false; } return K.gpu && K.gpu.on() ? K.gpu : null; };   // 画の真ん中の 9:16
  const scr = (o) => { const L = window.__slice; if (!o || !o.chest || !L || !L.camera) return null; const v = new L.camera.position.constructor(); o.chest(v); const w = v.clone(); w.y -= 1.24; v.project(L.camera); w.project(L.camera); if (v.z > 1 || v.z < -1) return null; const p = [(v.x + 1) / 2, (1 - v.y) / 2]; p.ht = Math.abs(v.y - w.y) / 2 * 1.32; return p; };   // 胸（画面の 0〜1、上から）と背丈
  // 2 人の周りの 9:16 の箱（画面の 0〜1、上から）：2 人の体（胸の上 0.45・下 0.85 背丈、左右 0.4 背丈）を囲み、余白 15%。高さは画面の 38% 以上。主人公が画に居なければ画の真ん中の 9:16
  const box = (h, e) => { const AR = innerWidth / innerHeight, ps = [h, e].filter((p) => p && p[0] > -0.1 && p[0] < 1.1 && p[1] > -0.1 && p[1] < 1.1); if (!h || !ps.includes(h)) return null;
    let x0 = 9, y0 = 9, x1 = -9, y1 = -9; for (const p of ps) { const t = Math.max(0.05, p.ht || 0.15); x0 = Math.min(x0, p[0] - 0.4 * t / AR); x1 = Math.max(x1, p[0] + 0.4 * t / AR); y0 = Math.min(y0, p[1] - 0.45 * t); y1 = Math.max(y1, p[1] + 0.85 * t); }
    let bh = Math.max((y1 - y0) * 1.3, (x1 - x0) * 1.3 * AR * 16 / 9, 0.38); const full = Math.min(1, AR * 16 / 9); bh = Math.min(bh, full); const bw = bh * 9 / 16 / AR;
    const cx = Math.min(1 - bw / 2, Math.max(bw / 2, (x0 + x1) / 2)), cy = Math.min(1 - bh / 2, Math.max(bh / 2, (y0 + y1) / 2)); return [cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2]; };
  const rectGL = (b) => (W, H) => [Math.round(b[0] * W), Math.round((1 - b[3]) * H), Math.round(b[2] * W), Math.round((1 - b[1]) * H)];   // GL は下から
  const cap = () => { if (K.ph !== 'pre' && K.ph !== 'post') return; if (!stage()) return; const S = sim(); if (!S || !lastFight(S)) return; const t = real();
    if (K.ph === 'pre') { if (t - K.last < 0.1) return; const G = gpu(); if (!G) return; const L = window.__slice, h = scr(L && L.hero), e = scr(L && L.enemy), bx = box(h, e), old = K.buf.length >= K.pre ? K.buf.shift() : null, slot = old ? old.slot : K.buf.length; if (!G.copy(slot, bx ? rectGL(bx) : null)) return; K.buf.push({ t, slot, h, e, bx, hero: !!bx }); K.last = t; K.shots++; return; }
    if (t - K.last < 0.12) return; const G = gpu(); if (!G) return; const L = window.__slice, h = scr(L && L.hero), e = scr(L && L.enemy), bx = box(h, e); if (!bx && K.post0.some((f) => f.hero) && K.post0.length >= 2) return; const slot = K.pre + K.post0.length; if (!G.copy(slot, bx ? rectGL(bx) : null)) return; K.post0.push({ t, slot, h, e, bx, hero: !!bx }); K.last = t; K.shots++; if (K.post0.length >= K.post) K.ph = 'done'; };
  { const prev = R.afterDraw; R.afterDraw = (cv) => { if (prev) try { prev(cv); } catch (e) { /* */ } try { cap(cv); } catch (e) { /* 写せなくても遊べる */ } }; }
  const reset = () => { K.buf.length = 0; K.post0.length = 0; K.ph = 'off'; K.last = -9; };
  if (R.bus) {
    R.bus.on('k', (ev) => { if (!ev) return; const S = sim();
      if (ev.type === 'fightStart') { if (S && S.ei === 0) { K.t0 = 0; K.part = false; } else if (K.t0 == null) K.part = true; reset(); if (lastFight(S)) K.ph = 'pre'; }   // 1 戦目から通した時だけ時間を出す（つづきから・区切りからは出さない）
      if ((ev.type === 'finish' || ev.type === 'victory') && K.ph === 'pre' && lastFight(S)) { K.ph = 'post'; K.vt = real(); K.last = -9; } });
    R.bus.on('stage:clear', () => { const S = sim(); K.rt = S ? S.rt : null; setTimeout(addBtn, 300); });
    R.bus.on('title', reset); R.bus.on('duel:start', () => { if (mo) { mo.disconnect(); mo = null; } });
  }
  // 読む（押した時だけ）
  const realize = (f) => { if (!f.c && K.gpu) f.c = K.gpu.read(f.slot); return f; };
  const frames = () => ({ pre: K.buf.map(realize), post: K.post0.map(realize) });
  const pick4 = () => { const { pre, post } = frames(), hp = pre.filter((f) => f.hero), hq = post.filter((f) => f.hero), a = [];   // 4 枚とも主人公が入るコマ（統括 2026-12-14：「この子が斬った」と分かる）。振りかぶり・当たる直前・当たり・寄せの決め
    const nq = Math.min(2, hq.length), np = Math.min(4 - nq, hp.length); for (let i = 0; i < np; i++) a.push(hp[Math.round((hp.length - 1) * (np === 1 ? 1 : i / (np - 1)))]); for (let i = 0; i < nq; i++) a.push(hq[Math.round((hq.length - 1) * (nq === 1 ? 0 : i / (nq - 1)))]);
    return [...new Set(a)].filter(Boolean).slice(0, 4); };
  const inCrop = (p) => { if (!p) return false; const W = innerWidth, H = innerHeight, h = Math.min(H, W * 16 / 9), y0 = (H - h) / 2 / H; return p[0] > 0.08 && p[0] < 0.92 && p[1] > y0 + 0.05 && p[1] < 1 - y0 - 0.05; };
  const best = () => { const { pre, post } = frames(), cand = [...pre.slice(-3), ...post.slice(0, 3)];   // 札の背：倒す前後で、主人公と相手が両方 9:16 の内に入り、一番近いコマ（外の人に、剣とスケートと相手が一度に見える画）
    let b = null, bd = 9; for (const f of cand) { if (!f.hero || !inCrop(f.e)) continue; const d = Math.hypot(f.h[0] - f.e[0], f.h[1] - f.e[1]); if (d < bd) { bd = d; b = f; } }
    return b || [...pre, ...post].reverse().find((f) => f.hero) || pre[pre.length - 1] || post[0] || null; };
  const font = (k) => (getComputedStyle(document.body).getPropertyValue(k) || '').trim() || (k === '--f-min' ? 'serif' : 'sans-serif');
  const mark = (g, W, H, dark) => { g.textBaseline = 'top'; g.fillStyle = 'rgba(250,246,238,.92)'; g.font = `500 44px ${font('--f-min')}`; g.fillText(NAME, 56, 56); g.font = `500 20px ${font('--f-got')}`; g.fillStyle = 'rgba(250,246,238,.72)'; g.fillText(ROMA, 58, 112);
    g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.font = `500 26px ${font('--f-got')}`; g.fillStyle = dark ? 'rgba(250,246,238,.55)' : 'rgba(250,246,238,.8)'; g.fillText(TAG, W - 56, H - 56); g.textAlign = 'left'; };
  const shade = (g, W, y0, y1, a0, a1) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, `rgba(12,10,18,${a0})`); gr.addColorStop(1, `rgba(12,10,18,${a1})`); g.fillStyle = gr; g.fillRect(0, y0, W, y1 - y0); };
  // A：4 コマを 2×2 に（1080×1920、1 コマ 540×960 そのまま）。字は隅の題字とタグだけ
  SH.strip = () => { const fs = pick4(); if (!fs.length) return null; const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#0c0a12'; g.fillRect(0, 0, W, H);
    fs.forEach((f, i) => { if (f.c) g.drawImage(f.c, (i % 2) * 540, ((i / 2) | 0) * 960, 540, 960); });
    g.fillStyle = '#0c0a12'; g.fillRect(538, 0, 4, H); g.fillRect(0, 958, W, 4);   // 細い継ぎ目
    shade(g, W, 0, 200, 0.55, 0); shade(g, W, H - 160, H, 0, 0.55); mark(g, W, H); return c; };
  // 札：一番強い 1 コマを全面に。字はステージの名と時間だけ（docs/171 §7.0：決め文句・絵文字・「！」を使わない）
  SH.card = () => { const f = best(); if (!f || !f.c) return null; const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.drawImage(f.c, 0, 0, W, H); shade(g, W, 0, 220, 0.55, 0); shade(g, W, H - 520, H, 0, 0.85); mark(g, W, H, true);
    const St = R.stages, n = St ? St.n : 1, pos = St && St.pos ? St.pos(n | 0) : n, L = 64; g.textBaseline = 'alphabetic';
    g.fillStyle = 'rgba(250,246,238,.8)'; g.font = `500 34px ${font('--f-got')}`; g.fillText(`ステージ ${pos}${SCN[n] ? '　' + SCN[n] : ''}`, L, H - 250);
    if (!K.part && K.rt != null) { const t = Math.max(0, K.rt), m = Math.floor(t / 60), s = Math.floor(t % 60); g.fillStyle = '#faf6ee'; g.font = `500 132px ${font('--f-min')}`; const v = `${m}:${String(s).padStart(2, '0')}`; g.fillText(v, L - 4, H - 110); const w = g.measureText(v).width; g.font = `500 36px ${font('--f-got')}`; g.fillStyle = 'rgba(250,246,238,.8)'; g.fillText('でクリア', L + w + 14, H - 118); }
    else { g.fillStyle = '#faf6ee'; g.font = `500 96px ${font('--f-min')}`; g.fillText('クリア', L - 4, H - 110); }
    return c; };
  const blob = (c) => new Promise((ok) => { try { c.toBlob((b) => ok(b), 'image/png'); } catch (e) { ok(null); } });
  // 出す：共有シート（使えれば）か、2 枚を並べた層（長押しで保存）
  SH.open = async () => { const a = SH.strip(), b = SH.card(); if (!a && !b) return false; const cs = [b, a].filter(Boolean);
    try { const files = []; for (const [i, c] of cs.entries()) { const bl = await blob(c); if (bl) files.push(new File([bl], `kazakiri_${i ? 'strip' : 'card'}.png`, { type: 'image/png' })); }
      if (files.length && navigator.canShare && navigator.canShare({ files }) && navigator.share) { await navigator.share({ files }); return true; } } catch (e) { if (e && e.name === 'AbortError') return true; }
    const L = document.createElement('div'); L.className = 'kz-keep'; L.innerHTML = '<div class="row"></div><p>画を長押しすると保存できます</p><button class="x">閉じる</button>';
    for (const c of cs) { const im = new Image(); im.src = c.toDataURL('image/jpeg', 0.9); im.alt = ''; L.querySelector('.row').appendChild(im); }
    L.querySelector('.x').addEventListener('click', (e) => { e.stopPropagation(); L.remove(); }); L.addEventListener('pointerdown', (e) => e.stopPropagation());
    document.body.appendChild(L); return true; };
  // 勝った後の画面（meta.js の結果 .mt-res.clear の釦の列）に「残す」を 1 つ足す。主の釦は「次のステージ」のまま。とどめが写っていなければ出さない
  let mo = null; const addBtn = () => { if (!(K.buf.length || K.post0.length)) return; const box = document.querySelector('.mt-res.clear .acts'); if (!box) { if (!mo) { mo = new MutationObserver(() => { if (document.querySelector('.mt-res.clear .acts')) { mo.disconnect(); mo = null; addBtn(); } }); mo.observe(document.body, { childList: true, subtree: true }); } return; } if (box.querySelector('.keep')) return;   // 釦の列が出るのを見張る（勝ちの演出の長さに依らない）
    const b = document.createElement('button'); b.className = 'go sub keep'; b.innerHTML = '<span>残す</span>'; b.setAttribute('aria-label', 'とどめの画を書き出して共有する');
    b.addEventListener('pointerdown', (e) => e.stopPropagation()); b.addEventListener('click', (e) => { e.stopPropagation(); SH.open(); }); box.insertBefore(b, box.lastChild); };
  { const st = document.createElement('style'); st.textContent = '.kz-keep{position:fixed;inset:0;z-index:40;background:rgba(10,8,16,.94);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px 16px}.kz-keep .row{display:flex;gap:12px;max-width:100%}.kz-keep img{width:min(44vw,220px);aspect-ratio:9/16;border-radius:6px;box-shadow:0 0 0 1px rgba(250,246,238,.2)}.kz-keep p{margin:0;font-size:14px;color:rgba(250,246,238,.7)}.kz-keep .x{min-width:120px;height:48px;border-radius:8px;border:1px solid rgba(250,246,238,.3);background:transparent;color:#faf6ee;font-size:16px}'; document.head.appendChild(st); }
  SH.on = true; SH.frames = frames; SH.pick4 = pick4;
  SH.stat = () => ({ on: !!gpu(), ph: K.ph, pre: K.buf.length, post: K.post0.length, shots: K.shots, part: K.part, rt: K.rt, size: [K.w, K.h], n: K.pre + K.post });
})();
