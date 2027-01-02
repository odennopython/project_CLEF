// 録った冒頭を出す口（docs/78 §録画、docs/94 §66）。js 本体が届く前から、これだけで動く（index.html が net.js の次に読む）
//  映像は無音の <video>、音は小さな WebAudio：video の音は iPhone の横の消音に従わず、音量も変えられないため。字・黒い縁・暗幕は、ここでその場で重ねる
//  yomu() 先読み（何度呼んでも良い）／hajimeru() 押した指の処理の中で。始めたら true、今の映像へ回すなら false／owaru 終わりか飛ばした時に解ける約束 {nuke, t, ng}
//  youi() 世界の用意が済んだ／kesu() 本物の画が出たので重ねを消す／tobasu() 飛ばす。ng は録画が始まらなかった・途中で壊れた：今の映像か、遊びへ
//  ?roku=0 で使わない
(() => {
  const D = document, LEN = 49.4, DO = 'assets/eiga/', FUCHI = 1.15, MATSU = 2000 /* 始まらなければ、この ms で見切る */, TOMARU = 6000 /* 途中で回線が止まった時、ここまで待つ */;
  const MOJI = [[7.2, 4.8, '海が引いて、沈んだ国の鐘が出た'], [31, 4.8, '鐘が鳴って、死者は朝だと思った'], [43.4, 4, '名を呼んで、土に寝かせてやれ']], YAMI = [[0, 1], [2, 1], [4.8, 0], [13.0, 0], [13.5, 1], [13.8, 1], [14.8, 0], [37.2, 0], [38, 1], [39.4, 1], [41.6, 0]]; // 本物の映像（movie/hon_hajime.js）と同じ表。検査 te/roku_hyou が比べる
  const now = () => performance.now(), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), io = u => u * u * (3 - 2 * u); let v = null, e = null, K = { z9: 0 }, st = 0 /* 0 まだ・1 始めた・2 終わった・3 消した */, t0 = 0, raf = 0, ok9 = 0, yo = 0, om = 0, ugo = 0, nobi = 0, resolve, ctx = null, gain = null, src = null, buf = null, raw = null, at = 0, nuke = 0, o9 = -1e9;
  const owaru = new Promise(r => resolve = r), sentaku = () => { try { return JSON.parse(localStorage.getItem('choso.v2') ?? '{}').set ?? {}; } catch { return {}; } };
  const kata = () => { if (globalThis.ROKU9K) return ROKU9K[0]; /* 検査用：手元のブラウザは HEVC も AAC も読めない */ const c = D.createElement('video'); return c.canPlayType('video/mp4; codecs="hvc1.2.4.L120.B0"') ? 'hajime.mp4' : c.canPlayType('video/mp4; codecs="avc1.640028"') ? 'hajime_h.mp4' : ''; };
  function yomu() {
    if (v || st || /[?&]roku=0/.test(location.search)) return !!v; const k = kata(); if (!k) return false; v = D.createElement('video'); v.muted = v.defaultMuted = true; v.playsInline = true; for (const a of ['muted', 'playsinline', 'webkit-playsinline']) v.setAttribute(a, ''); v.disableRemotePlayback = true; v.preload = 'auto'; v.src = DO + k; v.load();
    fetch(DO + (globalThis.ROKU9K?.[1] ?? 'hajime.m4a')).then(r => r.ok ? r.arrayBuffer() : null).then(b => { raw = b; if (ctx) toku(); }).catch(() => { }); return true;
  }
  const toku = () => { const b = raw; raw = null; if (b) ctx.decodeAudioData(b).then(x => { buf = x; if (ugo) narasu(); }).catch(() => { }); };
  /** 音を、画のいまの時刻から鳴らし直す。前の音は .03 秒で引く */
  function narasu() { if (!buf || !ctx || !v || st !== 1) return; yameru(.03); const t = v.currentTime; if (t >= buf.duration) return; const s = src = ctx.createBufferSource(), g = s.g9 = ctx.createGain(), T = ctx.currentTime; s.buffer = buf; s.connect(g); g.connect(gain); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(1, T + .03); s.start(T, t); at = T - t; }
  const yameru = (s = .1) => { const a = src; src = null; if (!a) return; try { const T = ctx.currentTime; a.g9.gain.cancelScheduledValues(T); a.g9.gain.setValueAtTime(a.g9.gain.value, T); a.g9.gain.linearRampToValueAtTime(0, T + s); a.stop(T + s + .02); } catch { } };
  function kumi() {
    const s = D.createElement('style'); s.textContent = `#roku{position:fixed;inset:0;z-index:60;background:#000;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;transition:opacity .4s}#roku video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0}#roku i{position:absolute;left:0;right:0;background:#000}#roku .y{inset:0;opacity:1}#roku .u{top:0;height:0}#roku .s{bottom:0;height:0}#roku p,#roku small{position:absolute;margin:0;color:#f7f1e3;opacity:0;font-weight:400}#roku p{left:0;right:0;text-align:center;bottom:var(--f);padding:14px 0;text-shadow:0 0 2px #000,0 1px 2px #000,0 0 8px #000d,0 0 18px #000b;font-size:clamp(15px,2.5vmax,21px);letter-spacing:.14em}#roku small{font-size:13px;letter-spacing:.1em;transition:opacity .25s;bottom:calc(10px + var(--sb,0px));text-shadow:0 0 10px #000c}#roku .t{right:calc(18px + var(--sr,0px))}#roku .m{left:calc(26px + var(--sl,0px))}`;
    e = D.createElement('div'); e.id = 'roku'; e.innerHTML = '<i class="y"></i><i class="u"></i><i class="s"></i><p></p><small class="t">もう一度触れるとスキップ</small><small class="m">準備中</small>'; e.prepend(s, v); [K.y, K.u, K.s, K.p, K.t, K.m] = [...e.children].slice(2); D.body.append(e);
    const go = a => { a.preventDefault?.(); a.stopPropagation?.(); if (st !== 1 || now() - t0 < 1000) return; if (now() - o9 < 3200) return tobasu(); o9 = now(); K.t.style.opacity = .85; clearTimeout(K.to); K.to = setTimeout(() => K.t.style.opacity = 0, 3000); }; e.addEventListener('pointerdown', go); for (const n of ['touchstart', 'touchmove', 'click']) e.addEventListener(n, a => { a.preventDefault(); a.stopPropagation(); }, { passive: false }); K.kd = a => { if (!a.repeat && !/^(F\d+|Meta|Alt|Control|Shift)/.test(a.key)) go(a); }; addEventListener('keydown', K.kd, true);
  }
  function hajimeru() {
    if (st || !yomu()) return false; st = 1; t0 = now(); const S = sentaku(), vol = .8 * (S.vol ?? 1);
    try { if (navigator.audioSession) navigator.audioSession.type = S.mute ? 'playback' : 'ambient'; /* 本編（game.js の applySet）と同じ */ const A = window.AudioContext || window.webkitAudioContext; if (A && vol > 0) { ctx = new A({ latencyHint: 'interactive' }); gain = ctx.createGain(); gain.gain.value = vol; gain.connect(ctx.destination); ctx.resume?.(); toku(); } } catch { ctx = null; }
    kumi(); v.addEventListener('playing', () => { if (st !== 1) return; ugo = 1; ok9 = 1; nobi = 0; v.style.opacity = 1; narasu(); }); for (const n of ['waiting', 'stalled', 'pause']) v.addEventListener(n, () => { if (st === 1 && !v.ended && (n !== 'stalled' || v.readyState < 3)) { ugo = 0; nobi ||= now(); yameru(.12); } }); v.addEventListener('ended', () => owari()); v.addEventListener('error', () => dame());
    const p = v.play(); p?.catch?.(() => { if (!ok9) dame(); }); D.addEventListener('visibilitychange', kakureru); raf = requestAnimationFrame(koma); K.iv = setInterval(mawaru, 250); return true;
  }
  /** 画面を伏せた時は止め、戻ったら続きから */
  const kakureru = () => { if (st !== 1) return; if (D.hidden) { v.pause(); ctx?.suspend?.(); } else { nobi = now(); ctx?.resume?.(); v.play()?.catch?.(() => { }); } };
  const ori = (L, t) => { for (let i = L.length - 1; i >= 0; i--) if (t >= L[i][0]) { const a = L[i], b = L[i + 1]; return b ? a[1] + (b[1] - a[1]) * io(cl((t - a[0]) / (b[0] - a[0]))) : a[1]; } return L[0][1]; };
  function koma() {
    if (st > 2 || !e) return; raf = requestAnimationFrame(koma); const t = v.currentTime, W = e.clientWidth, H = e.clientHeight, f = Math.max(0, Math.round((H - W / 2.35) / 2 * FUCHI)) || 0, h = Math.round(Math.max(H * .045 * FUCHI, Math.min(f, H * .12))); if (h !== K.h9) { K.h9 = h; K.u.style.height = K.s.style.height = h + 'px'; e.style.setProperty('--f', h + 9 + 'px'); }
    const y = nuke ? 1 : st === 1 && !ok9 ? 1 : ori(YAMI, t); if (y !== K.y9) { K.y9 = y; K.y.style.opacity = y; } const m = MOJI.find(q => t >= q[0] && t < q[0] + q[1]), k = m && !nuke ? Math.min(cl((t - m[0]) / .7), cl((m[0] + m[1] - t) / .7)) : 0; if (m && K.m9 !== m) { K.m9 = m; K.p.textContent = m[2]; } if (k !== K.k9) { K.k9 = k; K.p.style.opacity = k; }
  }
  /** .25 秒ごと：始まらない・途中で止まったを見切り、音のずれを直す */
  function mawaru() {
    if (st !== 1 || D.hidden) return; if (!ok9) { if (now() - t0 > MATSU) dame(); return; } if (v.currentTime >= LEN - .02) return owari(); if (!ugo) { if (nobi && now() - nobi > TOMARU) owari(); else if (v.paused) v.play()?.catch?.(() => { }); return; }
    if (src && ctx.state === 'running') { const z = ctx.currentTime - at - v.currentTime; api.zure = z; if (Math.abs(z) > .05 && ++K.z9 > 2) { K.z9 = 0; narasu(); } else if (Math.abs(z) <= .05) K.z9 = 0; }
  }
  const tome = () => { clearInterval(K.iv); D.removeEventListener('visibilitychange', kakureru); removeEventListener('keydown', K.kd, true); K.t && (K.t.style.opacity = 0); };
  function owari() { if (st !== 1) return; st = 2; om = now(); const t = v.currentTime; try { v.pause(); } catch { } yameru(nuke ? .25 : 1.2); tome(); if (!yo) setTimeout(() => { if (st === 2 && !yo) K.m.style.opacity = .7; }, 2000); resolve({ nuke, t, ng: 0 }); }
  function dame() { if (st !== 1) return; st = 2; yameru(.05); tome(); const t = v?.currentTime ?? 0; nuke = 1; resolve({ nuke: 0, t, ng: 1 }); if (!yo) setTimeout(() => { if (st === 2 && !yo) K.m.style.opacity = .7; }, 2000); }
  function tobasu() { if (st !== 1) return; nuke = 1; K.y.style.transition = 'opacity .16s'; owari(); }
  const youi = () => { yo = 1; if (K.m) K.m.style.opacity = 0; };
  function kesu() { if (st !== 2 && st !== 1) return; if (st === 1) { nuke = 1; owari(); } st = 3; cancelAnimationFrame(raf); e.style.opacity = 0; e.style.pointerEvents = 'none'; setTimeout(() => { try { v.removeAttribute('src'); v.load(); } catch { } e.remove(); e = v = null; buf = raw = null; ctx?.close?.().catch?.(() => { }); ctx = null; }, 450); }
  const api = globalThis.ROKU9 = { yomu, hajimeru, owaru, tobasu, youi, kesu, zure: 0, LEN, MOJI, YAMI, get st() { return st; }, get t() { return v?.currentTime ?? 0; } };
})();
