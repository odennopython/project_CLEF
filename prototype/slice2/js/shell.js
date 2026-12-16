// shell.js（P2、docs/128 §9・§11）：殻のページの中身。遊び（index.html）を iframe で抱え、ステージ・ホームの行き来を iframe の入れ替えで行う（読み直しの代わり）。
//   流れ（§11）：遊びが R.rideOut()（街を外して海沿いの道を走って出ていく。主人公・カメラ・空・後処理は遊びそのもの）の後に KZShell.leave(o) を呼ぶ
//     → 殻は次の iframe を隠して読み込む（前の遊びは道を走り続ける）→ 次の遊びが KZShell.ready() を呼んだら、1 秒で次を溶かして重ね、前の iframe の文脈を捨てて外す。
//   逃げ道：前の遊びの WebGL の文脈が失われた・次の遊びが 60 秒で立ち上がらない時は、殻ごと行き先へ読み直す（前の読み直しと同じ）。
const Q = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
const S = { cur: null, next: null, road: null, busy: false, t0: 0, log: [], audio: null };
window.KZShell = S;
// ── 音の文脈を iframe をまたいで持つ（音の担当 SD、docs/170 §3.2・§6.3。?mix=2 の遊びだけが使う）──
//   ステージは新しい iframe＝新しい文書なので、遊びの中で触れるまで音の文脈を作れず、道の始めが無音だった。
//   最初の触れ（どの iframe の触れでも、その間は親のここにも触れの許しが届く）で、殻が文脈と <audio> の束を作って祝福しておき、次の iframe はそれを借りて触れずに鳴らす。
S.audio = { ctx: null, pool: [], masters: [], N: 18,
  unlock() { const A = S.audio;
    if (!A.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { /* */ } A.ctx = new AC({ latencyHint: 'interactive' }); }
    if (A.ctx.state !== 'running') { try { const p = A.ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* */ } }
    while (A.pool.length < A.N && A.ctx.createMediaElementSource) {   // 殻の文書の <audio>（iframe を捨てても残る）。触れの中で無音を一度鳴らして止める（iOS の「触れてから」）
      const el = new Audio(); el.preload = 'auto'; el.crossOrigin = 'anonymous'; el.setAttribute('playsinline', ''); try { el.preservesPitch = true; el.webkitPreservesPitch = true; } catch (e) { /* */ }
      let node = null; try { node = A.ctx.createMediaElementSource(el); } catch (e) { node = null; } const g = A.ctx.createGain(); g.gain.value = 0; if (node) node.connect(g);
      const p = { el, g, busy: false, owner: null, name: '' }; A.pool.push(p);
      if (A.silent) { el.src = A.silent; const pr = el.play(); if (pr && pr.then) pr.then(() => { if (!p.busy && p.name === '') el.pause(); }, () => {}); } }
    return A.ctx; },
  // 新しい遊びが鳴り始めたら、前の遊びの出口を 0.6 秒で下げる（重なりを二重にしない）
  claim(gain) { const A = S.audio, t = A.ctx ? A.ctx.currentTime : 0; for (const m of A.masters) if (m !== gain) { try { m.gain.setTargetAtTime(0, t, 0.2); } catch (e) { /* */ } } A.masters = [gain]; },
  isCur(win) { try { return !!S.cur && S.cur.contentWindow === win && !S.busy; } catch (e) { return false; } } };
try { const sr = 8000, n = 400, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), w = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  S.audio.silent = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); } catch (e) { S.audio.silent = ''; }

const stageOf = (url) => { const u = new URL(url, location.href), p = u.searchParams; if (p.has('ring')) return 'ring'; return p.get('stage') || null; };

// ── iframe ──
const gameUrl = (search) => { const p = new URLSearchParams(search); p.delete('shell'); const s = p.toString(); return 'index.html' + (s ? '?' + s : ''); };
const mkFrame = (url, wait) => { const f = document.createElement('iframe'); f.setAttribute('allow', 'autoplay; fullscreen'); f.setAttribute('title', '風切'); f.src = url; if (wait) f.className = 'wait'; f.style.zIndex = wait ? '4' : '1'; document.body.appendChild(f); return f; };
const dropFrame = (f) => { if (!f) return; try { const d = f.contentDocument; if (d) for (const c of d.querySelectorAll('canvas')) { let gl = null; try { gl = c.getContext('webgl2') || c.getContext('webgl'); } catch (e) { /* */ } const x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } } catch (e) { /* 別の生まれの文書は触れない */ }
  try { f.src = 'about:blank'; } catch (e) { /* */ } f.remove(); };
S.cur = mkFrame(gameUrl(location.search), false);

// ── 入れ替え ──
const fallback = (why, url) => { if (S.fell) return; S.fell = true; S.log.push({ fallback: why }); try { sessionStorage.setItem('kz.fb', why + '@' + ((performance.now() - S.t0) / 1000).toFixed(1)); } catch (e) { /* */ } for (const f of [S.cur, S.next]) dropFrame(f); S.cur = S.next = null; const u = new URL(url || location.href, location.href); try { location.replace('shell.html' + u.search); } catch (e) { location.reload(); } };   // 前の iframe を先に外し（文脈を失った遊びが描き続けて例外を出さない）、殻ごと行き先へ読み直す
S.fallbackNow = (why, url) => fallback(why, url);   // 検査の道具が逃げ道を試す口
S.leave = (o) => { if (S.busy) return false; S.busy = true; S.t0 = performance.now(); S.url = o.url; const old = S.cur;
  try { history.replaceState(null, '', 'shell.html' + (new URL(o.url, location.href).search || '')); } catch (e) { /* */ }
  // 前の遊びの文脈が失われたら、すぐ読み直しへ
  try { const c = old && old.contentDocument && old.contentDocument.querySelector('canvas'); if (c) c.addEventListener('webglcontextlost', () => { if (S.busy) fallback('contextlost', o.url); }, { once: true }); } catch (e) { /* */ }
  S.plain = !!o.plain; if (S.plain) { const c = document.createElement('div'); c.id = 'kzCurtain'; c.style.cssText = 'position:fixed;inset:0;z-index:20;background:#000;opacity:1;transition:opacity 250ms ease-out;pointer-events:none'; document.body.appendChild(c); S.curtain = c; if (old) old.classList.add('wait'); }   /* 暗転（docs/178）：遊びの幕の上から殻も黒で覆い、前の遊びは止める（読み込みと取り合わない） */
  S.next = mkFrame(o.url, true); S.waitT = setTimeout(() => fallback('timeout', o.url), 60000);
  return true; };
const FAST = Q.get('trfast') !== '0';   // TR（docs/156 §4）：固定の待ちを詰める（最短 3.2 秒をやめる＝道の時刻の移しの終わりだけ待つ・溶かし 1.0→0.6 秒）。?trfast=0 で前
S.ready = () => { if (!S.next || !S.busy) return;
  if (S.plain) { clearTimeout(S.waitT); const f = S.next, old = S.cur; S.next = null; f.classList.remove('wait'); f.style.visibility = 'visible'; f.style.opacity = '1'; f.style.zIndex = '1'; dropFrame(old); S.cur = f; const c = S.curtain; S.curtain = null; requestAnimationFrame(() => requestAnimationFrame(() => { if (c) { c.style.opacity = '0'; setTimeout(() => c.remove(), 300); } S.busy = false; S.log.push({ swapped: +((performance.now() - S.t0) / 1000).toFixed(2), plain: true }); })); return; }   /* 暗転：固定の待ち・溶かし無しで入れ替え、0.25 秒で明ける */ const wait = (FAST ? 0 : 3.2) - (performance.now() - S.t0) / 1000; if (wait > 0) { setTimeout(() => S.ready(), wait * 1000); return; } { let ro = null; try { const w = S.cur && S.cur.contentWindow; ro = w && w.__slice && w.__slice.RO; } catch (e) { ro = null; } if (ro && ro.on && ro.end && ro.t < ro.end && (performance.now() - S.t0) < 30000) { setTimeout(() => S.ready(), 150); return; } }   /* 前の遊びの道で時刻を移し終えるまで待つ（docs/128 §15。道は遊びの時間で約 7.5 秒。重くて遅れても 30 秒で進む） */ /* 道は最短 3.2 秒（時刻の寄せを終えてから溶かす） */ clearTimeout(S.waitT); const f = S.next, old = S.cur; S.next = null; S.log.push({ ready: +((performance.now() - S.t0) / 1000).toFixed(2) });
  f.style.visibility = 'visible'; f.style.opacity = '0'; f.classList.remove('wait'); f.style.transition = `opacity ${FAST ? 600 : 1000}ms cubic-bezier(.3,.6,.3,1)`; requestAnimationFrame(() => requestAnimationFrame(() => { f.style.opacity = '1'; }));   // 前の遊び（道を走っている）の上に溶かして重ねる
  setTimeout(() => { dropFrame(old); f.style.zIndex = '1'; f.style.transition = ''; S.cur = f; S.busy = false; S.log.push({ swapped: +((performance.now() - S.t0) / 1000).toFixed(2) }); }, FAST ? 650 : 1100); };
S.frame = () => S.cur || S.next;
