// home.js（docs/91）：遊びの外の画面。起動の一枚目（#splash）→ ホーム → 景を巡る（ステージ選択）／環／設定／クレジット、一時停止、章の札、負け・クリアの後の出口、縦に持つ案内。
//   遊びの最中は何も出さない（docs/01・03、docs/78 §14）。ここで作る画面は、オーナーの 2026-12-07 の指示で作り込む対象（docs/01）。
//   原則（docs/91 §2）：3D の世界が主役。題名は右上に縦組み、操作は左下（親指）に一列。文字は明朝で少なく、箱・カード・絵文字・光沢を使わない。
//   クラシックのスクリプト：core.js・stages.js・audio.js・ui.js の後、combat.js の前に読む。ui.js が UI.showTitle・UI.pause をここへ渡す。
//   保存：設定は localStorage 'kazekiri.settings.v1'（読めなくても動く）。光・揺れは ui.js の R.cfg.motion（'slice.motion'）をそのまま使う。
(() => {
  'use strict';
  const R = window.RIDE, Q = R.query, H = R.home = {};
  const UI3 = Q.get('ui3') !== '0';   // P3（docs/129）：言葉を絞った形。?ui3=0 で前
  if (UI3) document.documentElement.classList.add('u3');   // 2 周目：字の段・主の操作の形（css/ui3.css）
  const SG = () => R.stages;
  const $ = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const now = () => performance.now();

  // ───────────────────────── 景（ステージ）の呼び名と時（画面に出すのは遊びの外だけ） ─────────────────────────
  const NUM = ['', '一', '二', '三', '四', '五', '六', '七'];   // 画面の番号は遊ぶ順の位置（stages.js の S.pos）
  const SCENE = {
    1: { t: '凪の坂', tm: '夏の昼' },
    2: { t: '西日の通り', tm: '夕暮れ' },
    3: { t: '河川敷と鉄橋', tm: '宵の口' },
    4: { t: '灯の消える街', tm: '雨の夜' },
    5: { t: '防波堤と灯台', tm: '夜明け前' },
    6: { t: '山の手の石段', tm: '日の傾く頃' },   // ステージ6（docs/137 §3）。遊ぶ順は 2 番目
    7: { t: '寺町の屋根', tm: '月の夜' },   // ステージ7（docs/137 §4、統括の決め 2026-12-10）。遊ぶ順は S3 と S4 の間
    ring: { t: '飆', tm: '' },   // 前の環（エンドレス）の枠は飆の入り口（統括 2026-12-13、docs/150 §18.13）。中の名（ring）はそのまま
  };

  // ───────────────────────── 設定（保存） ─────────────────────────
  const SKEY = 'kazekiri.settings.v1';
  const PREF = (() => { let o = null; try { o = JSON.parse(localStorage.getItem(SKEY) || 'null'); } catch (e) { /* 読めなくても動く */ }
    const d = { bgm: 0.8, sfx: 0.9, q: 'auto', haptic: true, hpbar: true };   // hpbar：頭上のバー（主人公の命・相手の構え。js/hpbar.js が読む）
    if (o && typeof o === 'object') { for (const k of ['bgm', 'sfx']) if (typeof o[k] === 'number' && isFinite(o[k])) d[k] = clamp(o[k], 0, 1); if (['auto', 'low', 'mid', 'high'].includes(o.q)) d.q = o.q; if (typeof o.haptic === 'boolean') d.haptic = o.haptic; if (typeof o.hpbar === 'boolean') d.hpbar = o.hpbar; }
    return d; })();
  const savePref = () => { try { localStorage.setItem(SKEY, JSON.stringify(PREF)); } catch (e) { /* 覚えられなくても今回は効く */ } };
  H.pref = PREF;
  // 画質：URL に ?q= が無ければ、設定の値を起動の段にする（main.js が R.query を読む前＝ここで書く）
  if (PREF.q !== 'auto' && !Q.has('q')) Q.set('q', PREF.q);

  // ── 音：サウンド担当の新しい口（R.audio.setVolume('bgm'|'sfx', v)・mute）があればそれを、無ければ今の口（setVolume(曲, 効果音)、既定 0.7／0.9）へ。無音でも壊れない ──
  const applyVol = () => { const A = R.audio; if (!A || typeof A.setVolume !== 'function') return;
    try { if (typeof A.mute === 'function') { A.setVolume('bgm', PREF.bgm); A.setVolume('sfx', PREF.sfx); } else A.setVolume(0.7 * PREF.bgm, 0.9 * PREF.sfx); } catch (e) { /* 無音でも遊べる */ } };
  H.applyVol = applyVol;
  // 画面の効果音：名前は audio.js の ui_move・ui_ok・ui_back（docs/90 で決める名に合わせる）。無ければ鳴らない
  const sfx = (n) => { const A = R.audio; if (!A || typeof A.sfx !== 'function') return; try { A.sfx(n); } catch (e) { /* 無音でも進む */ } };

  // ── 触覚（docs/91 §4.5）：navigator.vibrate は iOS Safari に無い。iOS 18 の Safari は <input type=checkbox switch> の切り替えで端末が軽く震える
  //    （Safari 18 の更新内容）ので、見えない switch の label を押して代わりにする。指の操作（pointer の処理の中）からだけ呼ぶ。効かない端末では何も起きない ──
  //    iOS アプリ（Capacitor）では WKWebView が switch の震えを保証しないので、@capacitor/haptics の impact を使う（docs/114 §7）。ここが振動の唯一の口で、設定の「振動」切りを先に見る
  let hsw = null;
  const haptic = (kind) => { if (!PREF.haptic) return; try {
    const C = window.Capacitor, HP = C && typeof C.isNativePlatform === 'function' && C.isNativePlatform() && C.Plugins && C.Plugins.Haptics;
    if (HP && typeof HP.impact === 'function') { const r = HP.impact({ style: kind === 'heavy' ? 'MEDIUM' : 'LIGHT' }); if (r && typeof r.catch === 'function') r.catch(() => { /* 触覚が無くても進む */ }); return; }
    if (navigator.vibrate) { navigator.vibrate(kind === 'heavy' ? 14 : 7); return; }
    if (!hsw) { hsw = $('label', '', '<input type="checkbox" switch>'); hsw.setAttribute('aria-hidden', 'true'); hsw.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden'; document.body.appendChild(hsw); }
    hsw.click(); } catch (e) { /* 触覚が無くても進む */ } };
  H.haptic = haptic;

  // ── 押した手応え：pointerdown で少し沈み、離して決まる。iOS の :active に頼らない ──
  // 二重の触れの守り（docs/154 O2・Q7）：触れの始まった釦を覚える。click は「触れが、まだ画面にある別の釦で始まった」時だけ捨てる。
  //   描き直しで釦が作り直された（始まりの釦が外れた）時は通す＝指を置いている間にホームが描き直されても、離した触れは効く（807f6e7 の後戻り Q7）
  if (!window.__kzTap) { window.__kzTap = { el: null, t: 0 }; window.addEventListener('pointerdown', (e) => { const T = window.__kzTap; T.el = e.target && e.target.closest ? e.target.closest('button, .press, a') : null; T.t = performance.now(); }, true); }
  const tapOk = (el, e) => { if (!e || !(e.detail > 0)) return true; const T = window.__kzTap; if (!T || !T.el || performance.now() - T.t > 5000) return true; return T.el === el || el.contains(T.el) || T.el.contains(el) || !T.el.isConnected; };
  H.tapOk = tapOk;
  const press = (el, fn, o = {}) => { el.classList.add('press');
    el.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (el.disabled) return; el.classList.add('down'); });
    const up = () => el.classList.remove('down'); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
    el.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); if (el.disabled) return; if (!tapOk(el, e)) return; if (o.snd !== false) sfx(o.snd || 'ui_ok'); haptic(o.h); fn(e); });
    return el; };
  const btn = (cls, html, fn, o) => { const b = $('button', cls, html); b.type = 'button'; return press(b, fn, o); };

  // ───────────────────────── 起動の一枚目（index.html の #splash）：地平の光が広がる＝読み込み ─────────────────────────
  const SP = { el: null, line: null, target: 0.06, shown: 0, vrm: { hero: 0, enemy: 0 }, done: false, raf: 0, ready: false, frames: 0 };
  const spTick = () => { if (!SP.el || SP.done) return; SP.target = Math.max(SP.target, 0.06 + 0.5 * (SP.vrm.hero + SP.vrm.enemy) / 2);
    // 見せる値：目標へ寄りつつ、止まって見えないよう目標の少し先まで這う（1 を越えない）
    const cap = SP.ready ? 1 : Math.min(0.94, SP.target + 0.12); SP.shown += (Math.max(SP.target, Math.min(cap, SP.shown + 0.0009)) - SP.shown) * 0.08;
    SP.line.style.transform = 'scaleX(' + clamp(SP.shown, 0.02, 1).toFixed(3) + ')'; if (SP.e2) e2Prog(clamp(SP.shown, 0.02, 1));
    SP.raf = requestAnimationFrame(spTick); };
  // EN（docs/133、?en2=0 で前）：進み具合は絵で見せる。大きな日を、風が 5 本の帯に 1 本ずつ切り離して流す（統括 2026-12-10）。
  //   帯 k の切り口の光が右から左へ走り（線の長さ＝その区間の進み）、走り切ったら帯が光って流れ去る。4 本目までは読み込みの間、5 本目は遊べる時（e2Prog(1)）。字は出さない
  const E2CUT = [0, 0.18, 0.36, 0.54, 0.72, 1];
  const e2Prog = (v) => { const E = SP.e2; for (let k = 0; k < 5; k++) { const u = clamp((v - E2CUT[k]) / (E2CUT[k + 1] - E2CUT[k]), 0, 1), b = E.ln[k]; if (!b) continue;
      if (u >= 1) { if (!E.cut[k]) { E.cut[k] = 1; b.style.transform = 'scaleX(1)'; b.classList.add('cut'); if (E.bd[k]) E.bd[k].classList.add('cut'); } } else b.style.transform = 'scaleX(' + u.toFixed(3) + ')'; } };
  const spInit = () => { SP.el = document.getElementById('splash'); if (!SP.el) return; SP.line = SP.el.querySelector('.sp-line i'); SP.el.classList.add('go');
    // 起動の一枚目は 5 本を順に回す（index.html の頭の 1 行が html に ld1〜ld5 を付ける、docs/133 §8）。どれも 5 つに裂く形なので、進み具合は同じ e2Prog。継ぎ目の読み直しは 1 本目の小さな日
    if (document.documentElement.classList.contains('en2')) { const n = (/\bld([2-5])\b/.exec(document.documentElement.className) || [])[1], sel = n && !SP.el.classList.contains('hand') ? '.e2-v' + n : '.e2-cut';
      SP.e2 = { ln: [...SP.el.querySelectorAll(sel + ' b')], bd: [...SP.el.querySelectorAll(sel + ' i')], cut: [] }; }
    const rb = SP.el.querySelector('.sp-retry'); if (rb) rb.addEventListener('click', () => location.reload());
    setTimeout(() => { if (SP.el && !SP.done) SP.el.classList.add('slow'); }, 3000);
    SP.raf = requestAnimationFrame(spTick); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', spInit); else spInit();
  R.bus.on('load', (d) => { if (!d) return; if (d.who && d.p != null) SP.vrm[d.who] = d.state === 'retry' || d.state === 'mirror' ? 0 : clamp(d.p, 0, 1); if (d.error && SP.el) SP.el.classList.add('err'); });
  window.addEventListener('unhandledrejection', () => { if (SP.el && !SP.ready) SP.el.classList.add('err'); });
  // 世界の用意ができた（ui.js の UI.init）→ 線を満たし、3D が 3 コマ描かれてから空の一枚絵を退ける（黒い画面を見せない）
  H.boot = () => { SP.ready = true; SP.target = 1; };
  H.frame = () => { if (exitOn && exitEl && !exitEl.classList.contains('on') && now() >= exitAt) exitEl.classList.add('on');
    if (!SP.el || SP.done || !SP.ready) return; if (++SP.frames < 4) return; SP.done = true; cancelAnimationFrame(SP.raf); SP.line.style.transform = 'scaleX(1)'; if (SP.e2) e2Prog(1);
    const el = SP.el; const logo = el.querySelector('.logo'); if (logo) H.logo = logo;
    el.classList.add('done'); setTimeout(() => { if (logo && logo.parentNode === el) { /* 題名は消さずにホームへ渡す（同じ位置） */ } el.style.display = 'none'; const hd = el.querySelector('.sp-hand'); if (hd) { hd.removeAttribute('src'); hd.remove(); } }, 1500);   /* 渡された最後の画（P2）は溶け終えたら捨てる（メモリ） */
    if (H._afterSplash) { const f = H._afterSplash; H._afterSplash = null; f(); }
    { const arrive = () => { let w = false; try { const fe = window.frameElement; w = !!(fe && fe.classList.contains('wait')); } catch (e) { w = false; } if (w) setTimeout(arrive, 50); else trEnd(curKind || 'boot'); }; arrive(); }   // 読み直し・殻の入れ替えの先：一枚目が退き、殻が見せた（触れるようになった）時
    { const K = shellK(); if (K && typeof K.ready === 'function') try { window.__kzReadySent = true; K.ready(); } catch (e) { /* */ } } };   // 殻へ：この iframe の遊びが立ち上がった（隠していた iframe を溶かして出す）
  // 題名の写し（ホーム・章の札で同じ位置に置く）。起動の一枚目の物を写す＝輪郭は 1 つの出所
  const logoClone = () => { const s = document.querySelector('#splash .logo'); return s ? s.cloneNode(true) : $('div', 'logo'); };

  // ───────────────────────── 層（#ui の中に 1 枚ずつ） ─────────────────────────
  let host = null, cur = null, curKind = '';
  const layer = (kind, cls) => { const L = $('div', 'kz ' + cls); L.dataset.kind = kind; return L; };
  const show = (L, kind) => { if (cur && cur !== L) drop(cur); cur = L; curKind = kind; host.appendChild(L); void L.offsetWidth; requestAnimationFrame(() => L.classList.add('in')); return L; };
  const drop = (L, quick) => { if (!L) return; if (cur === L) { cur = null; curKind = ''; } if (quick) { L.remove(); return; } L.classList.add('out'); L.style.pointerEvents = 'none'; setTimeout(() => L.remove(), 300); };
  H.kind = () => curKind;
  const ticks = (m, cps, pick) => '<span class="ticks" aria-hidden="true">' + Array.from({ length: 11 }, (_, i) => `<i class="${cps.includes(i) ? 'cp' : ''}${i === 10 ? ' boss' : ''}${i < m ? ' on' : ''}${i === pick ? ' pick' : ''}"></i>`).join('') + '</span>';
  const ticksHtml = (n, cps, cleared, pick) => { const p = SG() && SG().progress, st = p && p.st[n]; return ticks(cleared ? 11 : (st ? st.maxSet | 0 : 0), cps, pick); };
  const mmss = (sec) => { sec = Math.max(0, Math.round(sec)); return ((sec / 60) | 0) + ':' + String(sec % 60).padStart(2, '0'); };
  const defOf = (n) => SG() && SG().defs && SG().defs[n];
  const posOf = (n) => { const S = SG(); return S && S.pos ? S.pos(n) : n; }, orderOf = () => { const S = SG(); return S && S.order ? S.order() : [1, 2, 3, 4, 5].filter((n) => defOf(n)); };   // 遊ぶ順の表（stages.js、docs/137 §5.0）
  const cpsOf = (n) => { const d = defOf(n); return (d && d.restart) || [0]; };
  // 途中の区切り（「◯戦目から」）は ?rl=0 の時だけ（docs/134：負けたらステージの 1 戦目から）。区切りの印・節・選ぶ札は、RL の時は作らない
  const CPON = () => { const S = SG(); return !(S && S.rl); }, cpsShown = (n) => (CPON() ? cpsOf(n) : []);
  // 開発者モード（オーナー 2026-12-11「テストプレイは開発者モードでどのステージでも遊べるように」）：?dev か、操作盤の「全部開く」を入れた端末では、全ステージ・環・全入口を開く。保存の進み（クリア）は変えない
  const DEVALL = R.devAll = (Q.has('dev') || (() => { try { return localStorage.getItem('kazekiri.devall') === '1'; } catch (e) { return false; } })());
  // ── 開発者モードの釦（オーナー 2026-12-12「ホームに開発者モードボタン作っておいて」、docs/156 §13）──
  //   ホームの右上（設定の印の左）に小さな錠の印。長押し 0.7 秒で入り切り（誤って触れない）。入れる＝この端末の localStorage['kazekiri.devall']＝'1'（dev.js の操作盤の「全ステージを開く」と同じ鍵。
  //   進みの保存 KZKEEP には触れない）。読んだ時に決まる値（DEVALL・stages.js の READY_ALL・forge.js）なので、切り替えたらホームを読み直す。?dev は今まで通り効く（URL の ?dev は釦では切れない）
  //   出す時（App Store 版）に隠す旗は DEV_BTN の 1 か所。iOS アプリの版では dev.js と同じ決まりで出さない（KZ_FLAGS.dev の確かめ用ビルドだけ出す）
  const DEV_BTN = true;
  const devBtnShown = () => { if (!DEV_BTN || Q.get('devbtn') === '0') return false; const C = window.Capacitor, nat = !!(C && C.isNativePlatform && C.isNativePlatform()); return !nat || !!(window.KZ_FLAGS && window.KZ_FLAGS.dev); };
  const devKeyOn = () => { try { return localStorage.getItem('kazekiri.devall') === '1'; } catch (e) { return false; } };
  const devCss = () => { if (document.getElementById('kzDevBtnCss')) return; const st = document.createElement('style'); st.id = 'kzDevBtnCss'; st.textContent = `
.kz-home .tr{display:flex;align-items:center;gap:2px;margin-left:auto}
.kz-devb{position:relative;width:40px;height:40px;border:0;padding:9px;margin:0;background:none;color:var(--t1);opacity:.32;-webkit-tap-highlight-color:transparent;touch-action:none;filter:drop-shadow(0 1px 5px rgba(var(--ink-rgb),.8));transition:opacity .2s}
.kz-devb svg{display:block;width:100%;height:100%}
.kz-devb .rg{position:absolute;inset:3px;border-radius:50%;background:conic-gradient(rgba(255,214,150,.9) calc(var(--p,0) * 1turn),transparent 0);-webkit-mask:radial-gradient(circle,transparent 15px,#000 16px);mask:radial-gradient(circle,transparent 15px,#000 16px);pointer-events:none}
.kz-devb.hold{opacity:.8}
.kz-devb.on{opacity:1;color:#ffd696}
.kz-devb.on::after{content:'';position:absolute;right:5px;top:6px;width:6px;height:6px;border-radius:50%;background:#ffd696;box-shadow:0 0 6px rgba(255,214,150,.9)}
@media (prefers-reduced-motion:reduce){.kz-devb{transition:none}}`; document.head.appendChild(st); };
  const devButton = () => { devCss(); const on = DEVALL, b = $('button', 'kz-devb' + (on ? ' on' : '')); b.type = 'button';
    b.innerHTML = (on ? IC('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.6-1.7"/><path d="M12 15v2"/>') : IC('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><path d="M12 15v2"/>')) + '<i class="rg"></i>';   // 開いた錠＝開発者モード（全部開く）、閉じた錠＝ふつう
    b.setAttribute('aria-label', '開発者モード：' + (on ? '入' : '切') + '（長押しで切り替え）'); b.title = b.getAttribute('aria-label');
    const HOLD = 700; let t0 = 0, raf = 0, done = false;
    const stop = () => { cancelAnimationFrame(raf); raf = 0; b.classList.remove('hold'); if (!done) b.style.setProperty('--p', 0); };
    const step = () => { if (done || !raf) return; const k = Math.min(1, (performance.now() - t0) / HOLD); b.style.setProperty('--p', k.toFixed(3)); if (k < 1) { raf = requestAnimationFrame(step); return; } finish(); };
    const finish = () => { cancelAnimationFrame(raf); done = true; raf = 0; b.style.setProperty('--p', 1); const nv = !devKeyOn(); try { if (nv) localStorage.setItem('kazekiri.devall', '1'); else localStorage.removeItem('kazekiri.devall'); } catch (e) { /* 覚えられない端末では変わらない */ }
      b.classList.toggle('on', nv); haptic('heavy'); sfx(nv ? 'ui_ok' : 'ui_back');
      try { const K = window.parent !== window && window.parent.KZShell; if (K) { const u = new URL(homeUrl(), location.href); window.parent.history.replaceState(null, '', 'shell.html' + u.search); } } catch (e) { /* 別の生まれ */ }   // 殻の上の窓の URL もホームへ戻す（前のステージ、例 shell.html?stage=6 のまま残ると、切った後にブラウザで読み直して作りかけの S6 が開けた。docs/156 §14）
      setTimeout(() => { try { location.replace(homeUrl()); } catch (e) { location.reload(); } }, 260); };   // 読み直してホームへ（殻の中でも iframe の中だけ読み直す）
    b.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); if (done || raf) return; t0 = performance.now(); b.classList.add('hold'); raf = requestAnimationFrame(step); });
    b.addEventListener('pointerup', () => { if (done) return; if (raf && performance.now() - t0 >= HOLD) finish(); else stop(); });   // コマが重くて輪が満ちる前に離しても、0.7 秒押していれば切り替える
    for (const ev of ['pointercancel', 'pointerleave']) b.addEventListener(ev, () => { if (!done) stop(); });
    b.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); });   // 短く触れても何もしない（長押しだけ）
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    return b; };
  H.devBtn = { shown: devBtnShown, on: () => DEVALL, key: devKeyOn };
  const reachedCps = (n) => { const S = SG(); if (!S) return [0]; if (DEVALL) return cpsOf(n); const cl = S.cleared(n), st = S.progress.st[n], m = st ? st.maxSet | 0 : 0; return cpsOf(n).filter((c) => cl || c === 0 || m >= c + 1); };
  const unlocked = (n) => { if (DEVALL) return true; const S = SG(); if (!S) return n === 1; if (n === 'ring') return S.ringOpen(); const pv = S.before ? S.before(n) : n - 1; return n === 1 || S.cleared(n) || (pv != null && S.cleared(pv)) || !!(S.progress.st[n] && S.progress.st[n].tries) || (!S.before && !defOf(n - 1) && unlocked(n - 1)); };   // 前のステージ＝遊ぶ順の表の一つ前（docs/137 §5.0）
  const progressAny = () => { const S = SG(); if (!S) return false; const p = S.progress; return Object.keys(p.cleared).length > 0 || Object.values(p.st).some((s) => s && s.tries); };
  // 行き先の URL（ステージは世界ごと読み直す。画質など手で付けた値は残す）
  const TSUJI_WORLD = true;   // 飆を部品の世界（?tworld=1）で開く（ED の提案、統括が決める。false で S1 の仮の器）
  const tsujiBest = () => { try { const o = JSON.parse(localStorage.getItem('kazekiri.tsuji.v1') || '{}'); return o.best | 0; } catch (e) { return 0; } };   // 飆の最深の辻（end.js の記録）
  const TSUJI_NM = (best) => `<ruby>飆<rt>つむじ</rt></ruby>`;
  const urlFor = (n, cp) => { const p = new URLSearchParams(); if (n === 'ring') { p.set('stage', '1'); p.set('tsuji', '1'); if (TSUJI_WORLD) p.set('tworld', '1'); } else p.set('stage', String(n)); if (cp && n !== 'ring') p.set('cp', String(cp)); p.set('card', '1');   // 飆も章の札（触れて始める。iOS の音の許しもここ）。札の名は飆、end.js の「入る時の一枚」は出さない
    for (const k of ['q', 'dpr', 'stats']) if (Q.has(k) && !(k === 'q' && PREF.q !== 'auto')) p.set(k, Q.get(k)); return location.pathname + '?' + p.toString(); };
  const HKEY = 'kazekiri.home.v1';   // ホームを開いた印（docs/125 §15 案 B：初めての人は章の札から。ホームは「ホームへ」を押した時か、ステージ 1 クリアの後）
  const homeUrl = () => { try { localStorage.setItem(HKEY, '1'); } catch (e) { /* */ } const p = new URLSearchParams(); for (const k of ['dpr', 'stats']) if (Q.has(k)) p.set(k, Q.get(k)); const s = p.toString(); return location.pathname + (s ? '?' + s : ''); };
  // 読み直しの前に空の色で覆う（次のページの一枚目と同じ色＝切れ目が見えない）
  //   継ぎ目なく（P2、docs/128。?seam=0 で前の空色の板）：板で覆わず、今の最後の画を写して読み直した先へ渡す（起動の一枚目がその画から始まり、新しい景へ溶ける）
  let leaving = false;
  // 移りの秒の記録（TR、docs/156 §6）：押した時に始め、行き先で触れるようになった時に終える。sessionStorage の kz.trlog（新しい順に 20 件）＝ PF の ?perfhud が読む口。殻の入れ替え・読み直しをまたいで残る
  const epNow = () => performance.timeOrigin + performance.now();
  const trBegin = (k) => { try { sessionStorage.setItem('kz.tr0', JSON.stringify({ k, t: epNow() })); } catch (e) { /* 記録できなくても移る */ } };
  const trEnd = (to) => { try { const a = JSON.parse(sessionStorage.getItem('kz.tr0') || 'null'); if (!a) return; sessionStorage.removeItem('kz.tr0'); const L = JSON.parse(sessionStorage.getItem('kz.trlog') || '[]'); L.unshift({ k: a.k, to, s: +((epNow() - a.t) / 1000).toFixed(2), at: Date.now(), t0: a.t }); sessionStorage.setItem('kz.trlog', JSON.stringify(L.slice(0, 20))); } catch (e) { /* */ } };
  // 実機の時間割（docs/156 §19）：ステージへの移り（k＝play）は、kz.trlog のその件に 札→動ける（cp）・選んで→動ける（play）・その間の最長のコマ（maxF、ms）を足す。?perfhud のまとめの画が読む
  { const T = { t0: 0, card: 0, last: 0, max: 0, done: false }; try { const a = JSON.parse(sessionStorage.getItem('kz.tr0') || 'null'); if (a && a.k === 'play') T.t0 = a.t; } catch (e) { /* */ }
    const fin = () => { T.done = true; try { const L = JSON.parse(sessionStorage.getItem('kz.trlog') || '[]'), e = L.find((x) => x.k === 'play' && x.t0 === T.t0); if (!e) return; const n = epNow(); e.play = +((n - T.t0) / 1000).toFixed(2); if (T.card) e.cp = +((n - T.card) / 1000).toFixed(2); e.maxF = Math.round(T.max); sessionStorage.setItem('kz.trlog', JSON.stringify(L)); } catch (e) { /* */ } };
    H.trCard = () => { if (T.t0 && !T.card) T.card = epNow(); };
    const f0 = H.frame; H.frame = () => { f0(); if (!T.t0 || T.done) return; const n = performance.now(); if (T.last) T.max = Math.max(T.max, n - T.last); T.last = n; const ph = R.state && R.state.phase; if (ph === 'intro' || ph === 'duel') fin(); else if (n > 180000) T.done = true; }; }   // 3 分で諦める
  H.trBegin = trBegin; H.trEnd = trEnd; H.trLog = () => { try { return JSON.parse(sessionStorage.getItem('kz.trlog') || '[]'); } catch (e) { return []; } };
  // 殻の中（P2、docs/128 §9）：読み直さず、殻（shell.html の KZShell）に iframe を入れ替えてもらう。最後の画と主人公の後ろ姿を渡す（殻の道の始めの画と主人公）
  const shellK = () => { try { const K = window.parent !== window && window.parent.KZShell; return K && typeof K.leave === 'function' ? K : null; } catch (e) { return null; } };
  H.inShell = () => !!shellK();
  const leaveTo = (url, sky, o) => { if (leaving) return;
    if (R.heroUp && R.heroUp()) { leaving = true; setTimeout(() => { leaving = false; leaveTo(url, sky, o); }, 360); return; }
    trBegin(o && o.here ? 'home' : /[?&](stage|ring|dojo)=/.test(url) ? 'play' : 'home');
    if (o && o.here && HERE_ON && typeof R.homeHere === 'function' && homeHere()) return;   // 負けの後：先に主人公を起こし、構えが落ち着いてから移る（写す画・殻の道に倒れた姿を残さない）
    const K = shellK();
    if (K && typeof R.rideOut === 'function') { leaving = true; const S = SG(), from = S ? (S.ring || S.end ? 'ring' : String(S.n)) : null;   // 殻の中（docs/128 §11）：この遊びのまま街を外して海沿いの道を走って出ていく。殻は次を隠して読み、できたら溶かして重ねる
      try { R.rideOut({ to: sky ? String(sky) : (new URL(url, location.href).searchParams.get('stage') || null) }); } catch (e) { console.error('[home] rideOut', e); }
      if (!K.leave({ url: new URL(url, location.href).href, from, to: sky ? String(sky) : null, ride: true })) leaving = false; return; }
    if (R.seamOn && typeof R.snapFrame === 'function') { leaving = true;
      R.snapFrame((d) => { try { if (d) sessionStorage.setItem('kz.hand', d); else sessionStorage.removeItem('kz.hand'); } catch (e) { /* 渡せなければ空の一枚絵 */ } try { location.replace(url); } catch (e) { location.reload(); } }); return; }
    const v = $('div', ''); if (sky) document.documentElement.setAttribute('data-sky', String(sky));
    v.style.cssText = 'position:fixed;inset:0;z-index:60;opacity:0;transition:opacity 420ms cubic-bezier(.5,0,.75,0);background:linear-gradient(180deg,var(--sky-a) 0%,var(--sky-b) 52%,var(--sky-c) 64%,var(--sky-d) 100%)';
    document.body.appendChild(v); requestAnimationFrame(() => { v.style.opacity = '1'; }); setTimeout(() => { try { location.replace(url); } catch (e) { location.reload(); } }, 460); };
  H.leaveTo = leaveTo; H.homeUrl = homeUrl; H.urlFor = urlFor;
  // ホームへ（TR、docs/156 §3）：読み直さず、このページの景のままホームの層を出す（main.js の R.homeHere。写しを 0.35 秒で溶かす）。?trhome=0 で前（ホームの URL へ読み直す・殻の入れ替え）
  const HERE_ON = Q.get('trhome') !== '0';
  const runN = () => { const o = R.run && R.run.peek ? R.run.peek() : null; return o && SCENE[o.stage] ? o.stage : null; };   // 途中で出た挑戦があれば、ホームはそのステージを指す（js/run.js、docs/159）
  const homeTarget = () => { const S = SG(); if (!S) return 1; { const rn = runN(); if (rn != null) return rn; } if (S.ringOpen && S.ringOpen() && S.order && S.order().every((k) => S.progress.cleared[k])) return 'ring'; return S.next ? S.next() : 1; };   // 読み直した時に stages.js が選ぶ景と同じ
  const homeHere = () => { { const S0 = window.__slice; if (S0 && S0.RO && S0.RO.on) return false; }   // 道を走って出ていく途中は使わない
    leaving = true; homeUrl();   /* ホームを開いた印 */ const t = homeTarget();
    // 結果・負け・一時停止の文字（DOM）は写し（WebGL の画だけ）に入らない＝先に 0.2 秒で薄くしてから置き換える（押した次のコマから動き出す）
    const ovs = [...document.querySelectorAll('#ui .mt-res, #ui .stclear, #ui .res, .kz-lose, .kz-pause, .kz-exit, #kzDojo, .kz-sheet')];
    for (const el of ovs) { el.style.transition = 'opacity 200ms ease-out'; el.style.opacity = '0'; el.style.pointerEvents = 'none'; }
    setTimeout(() => {
      for (const L of [...host.querySelectorAll('[data-kind]')]) if (L.dataset.kind !== 'home') drop(L, true); cur = null; curKind = ''; homeEl = null;   // 一時停止・負け・結果の層を外す（クリアの結果は 'title' で meta.js が外す）
      if (R.ui && R.ui._pauseEnd) try { R.ui._pauseEnd(); } catch (e) { /* */ } if (R.combat && R.combat.setPaused) try { R.combat.setPaused(false); } catch (e) { /* */ }
      homeN = String(t) === String(pageN()) ? null : t; H._prep0 = true;   // ホームの層は R.homeHere の中（toTitle）で作られる＝先に行き先を決める
      if (!R.homeHere(() => { leaving = false; requestAnimationFrame(() => trEnd('home')); })) leaving = false; }, ovs.length ? 200 : 0);
    return true; };
  H.goHome = (sky) => leaveTo(homeUrl(), sky, { here: true });

  // ── このページのステージを、区切り（組の番号）から始める：暗転の中で相手を用意し（main.js の R.stages.prepare）、その戦いへ ──
  const fightOfSet = (setIdx) => { const F = R.combat && R.combat.FIGHTS; if (!F) return 0; for (let i = 0; i < F.length; i++) if (F[i].set === setIdx) return i; return 0; };
  let startCb = null;
  const startHere = (cp, ro) => { if (R.audio && R.audio.unlock) try { R.audio.unlock(); } catch (e) { /* */ } R.speedMul = 1;
    if (R.run) { if (ro && ro.run) R.run.resume(ro.run); else R.run.clear('new'); }   // 途中で出た挑戦の続き（js/run.js、docs/159）。それ以外の始め＝新しい挑戦なので、残っていた続きは消す
    const fi = ro && ro.run ? ro.run.ei0 | 0 : cp ? fightOfSet(cp) : 0, cb = startCb;   // 途中で出た挑戦は、出た戦い（または次の戦い）から startCb = null; homeN = null;
    if (!fi && H._prep0) { H._prep0 = false; const S = SG(); if (S && typeof S.prepare === 'function') { S.prepare(0, () => { if (cb && cb.onStart) cb.onStart(); }); return; } }   // 読み直さずに戻ったホームから：最初の組の相手へ置き換えてから（写しを溶かす）
    H._prep0 = false;
    if (!fi) { if (cb && cb.onStart) cb.onStart(); return; }
    const C = R.combat, S = SG(); if (S && typeof S.prepare === 'function') S.prepare(fi, () => C.gotoDuel(fi)); else C.gotoDuel(fi); };

  // ───────────────────────── 印（この作品の線で描いた SVG。絵文字・汎用のアイコン集は使わない＝docs/112 §3.3） ─────────────────────────
  const IC = (body, o) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${(o && o.w) || 1.3}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const ICON = {
    swords: IC('<path d="M3.6 20.4l3.5-3.5"/><path d="M5.3 14.9l3.8 3.8"/><path d="M7.7 16.3C12.6 13 17.6 8.2 20.6 3.2c-1.6 5.6-6 11-11.5 14.5"/>'),   // 刀：柄・鍔・反った刃
    forge: IC('<path d="M4 12.6h10.6l5.4-1.8v2.6c-2.3.2-3.8 1.4-4.4 3.2H9.2c-.5-1.9-2.2-3.4-5.2-4z"/><path d="M7.4 20.6h9.8M12.4 16.6v4"/><path d="M6.2 3.4l6.4 1.9-.9 3-6.4-1.9z"/><path d="M12.2 6.8l4.6 1.4"/>'),   // 鍛冶場：金床と鎚
    dojo: IC('<path d="M12 8.4v12.2"/><circle cx="12" cy="5.6" r="2.4"/><path d="M5.6 11h12.8M12 15.2l5 2.2"/><path d="M8 20.6h8"/>'),   // 修練：木人
    stage: IC('<path d="M5 20.4c5.4-1.6 2.6-6.4 7.2-8.2 3.8-1.5 5.6-3.4 6.4-7"/><circle cx="5" cy="20.4" r="1.5" fill="currentColor" stroke="none"/><circle cx="12.2" cy="12.2" r="1.5" fill="currentColor" stroke="none"/><circle cx="18.6" cy="5.2" r="1.9"/>'),   // ステージ：節のある道（ステージ選択の道と同じ形）
    cfg: IC('<path d="M4 7h9M17.4 7H20M4 12h2.6M11 12h9M4 17h10M18.4 17H20"/><circle cx="15.2" cy="7" r="2.1"/><circle cx="8.8" cy="12" r="2.1"/><circle cx="16.2" cy="17" r="2.1"/>'),   // 設定：音量の線と玉（設定の画面の部品と同じ形）
    tama: R.icons && R.icons.on ? R.icons.svg('tama') : IC('<path d="M3.6 13.8l3-6.6 6.8-3.4 6.6 4.8-1.2 8.2-7.6 3.6z"/><path d="M6.6 7.2l5.6 4.6 7.8-3.2M12.2 11.8l-1 8.6M3.6 13.8l8.6-2" opacity=".6"/>'),   // 玉鋼：鋼の塊（全画面で同じ印を使う。R.home.icon.tama）
    dot: IC('<circle cx="12" cy="12" r="3.2"/>'),
  };
  H.icon = ICON;
  const fmt = (v) => (Math.round(+v) || 0).toLocaleString('en-US');   // 1,000 以上は桁区切り（docs/112 §2.7）
  const val = (v) => (typeof v === 'function' ? v() : v);

  // ───────────────────────── ホームの入口（docs/110 §8：刀・鍛冶場・修練・ステージ）─────────────────────────
  //   各担当は R.home.addEntry({ id, label, order, locked, lockHint, onOpen }) で足す。同じ id は差し替え。order の小さい順に左から並ぶ（刀 10・鍛冶場 20・修練 30・ステージ 40）。
  //   locked・lockHint・label・badge・hidden は、値でも関数でもよい（関数ならホームを描くたびに読む＝クリアの後に開く）。icon は 24×24 の SVG の文字列（省けば id の印：swords・forge・dojo・stage）。
  //   鍵の掛かった入口は薄く出し、押すと下の 1 行に開け方（lockHint）が出る。onOpen({ from: 'home' }) の中では R.home.sheet() で同じ文法の画面を作れる。
  const ENT = [];
  H.addEntry = (e) => { if (!e || !e.id) return null; const o = Object.assign({ order: 50 }, e), i = ENT.findIndex((x) => x.id === o.id); if (i >= 0) ENT[i] = o; else ENT.push(o);
    ENT.sort((x, y) => (x.order - y.order) || (x.id < y.id ? -1 : 1)); if (homeEl && homeEl._refresh) homeEl._refresh(); return o; };
  H.removeEntry = (id) => { const i = ENT.findIndex((x) => x.id === id); if (i >= 0) ENT.splice(i, 1); if (homeEl && homeEl._refresh) homeEl._refresh(); };
  H.entries = () => ENT.slice();
  // ── 段階で開く（docs/125 §15）：入口は、開いた時に初めて現れる（持っていない物・選べない物を並べない）。現れた時は一度だけ風で吹き込み、開くまで紅の点 ──
  //   刀＝最初に打った後、鍛冶場＝入口の locked が解けた時（ステージ 1 クリア）、修練＝最初の負けかステージ 1 クリア、ステージ＝ステージ 1 クリア。他の担当の入口（id が下に無い物）は今まで通り
  const GATE = {
    swords: () => { const W = R.swords; try { return !W || W.owned().length > 1 || !!(W.state && W.state().pulls > 0); } catch (e) { return true; } },
    forge: (e) => !val(e.locked),
    dojo: () => { const S = SG(); if (!S) return true; return S.cleared(1) || Object.values(S.progress.st).some((x) => x && x.deaths > 0); },
    stage: () => { const S = SG(); return !S || Object.keys(S.progress.cleared).length > 0; },
  };
  if (Q.has('allent') || DEVALL) for (const k of Object.keys(GATE)) GATE[k] = () => true;   // 確かめ用：段階を外す
  const EKEY = 'kazekiri.ent.v1';   // { id: 1＝現れた（まだ開いていない）・2＝開いた }
  const entSeen = (() => { let o = null; try { o = JSON.parse(localStorage.getItem(EKEY) || 'null'); } catch (e) { /* */ } return o && typeof o === 'object' ? o : null; })() || {};
  const entSave = () => { try { localStorage.setItem(EKEY, JSON.stringify(entSeen)); } catch (e) { /* 覚えられなくても進む */ } };
  { let have = true; try { have = localStorage.getItem(EKEY) != null; } catch (e) { /* */ } if (!have && !progressAny()) entSave(); }   // 新しい保存：ここで印を作る（下の「前からの保存」の扱いと分ける）
  const gateOk = (e) => { const g = GATE[e.id]; try { return !g || !!g(e); } catch (er) { return true; } };
  let entInit = false;
  const entShown = () => { const v = ENT.filter((e) => !val(e.hidden) && gateOk(e));
    if (!entInit) { entInit = true; let have = false; try { have = localStorage.getItem(EKEY) != null; } catch (e) { have = true; }
      if (!have && progressAny()) { v.forEach((e) => { entSeen[e.id] = 2; }); entSave(); } }   // 前からの保存（この仕組みより前に遊んだ人）：今見えている物は、吹き込みも点も出さない
    return v; };
  H.refresh = () => { if (homeEl && homeEl._refresh) homeEl._refresh(); };

  // ── 成長の値（R.meta、docs/110 §7）：あれば読む。無ければ隠す。経験値の線は R.meta.xpRate()（0〜1）か、xp() と need()／xpNeed()／next() の比 ──
  const metaRead = () => { const M = R.meta; if (!M || typeof M.lv !== 'function') return null;
    try { const o = { lv: M.lv() | 0, tama: typeof M.tama === 'function' ? +M.tama() : null, rate: null };
      if (typeof M.xpRate === 'function') o.rate = +M.xpRate();
      else if (typeof M.xp === 'function') { const x = M.xp(); if (x && typeof x === 'object') { const c = +(x.cur != null ? x.cur : x.now != null ? x.now : x.xp), nd = +(x.need != null ? x.need : x.next != null ? x.next : x.max); if (nd > 0) o.rate = c / nd; }
        else { const f = ['need', 'xpNeed', 'next', 'xpNext'].find((k) => typeof M[k] === 'function'), nd = f ? +M[f]() : 0; if (nd > 0) o.rate = +x / nd; } }
      if (o.rate != null) o.rate = isFinite(o.rate) ? clamp(o.rate, 0, 1) : null; if (o.tama != null && !isFinite(o.tama)) o.tama = null; return o; } catch (e) { return null; } };
  // 玉鋼を買う画面：成長の担当の口（R.meta.openShop／R.shop.open）があればそれを。まだ無い間は仮の一枚
  H.openShop = (from) => { const M = R.meta, own = M && typeof M.openShop === 'function' ? M : R.shop && typeof R.shop.open === 'function' ? R.shop : null;
    if (own) { try { (own.openShop || own.open).call(own, from || 'home'); return; } catch (e) { /* 仮の一枚へ */ } }
    const { body } = sheet('shop', 'kz-shop', UI4 ? '玉鋼の購入' : '玉鋼を買う', from, { back: '戻る' }); const m = metaRead();
    body.innerHTML = `<div class="kz-note"><p class="big"><span class="tama">${ICON.tama}</span><b class="num">${m && m.tama != null ? fmt(m.tama) : 0}</b></p>${UI4 ? '<p>準備中</p>' : '<p>玉鋼は、鍛冶場で刀を打つのに使います。</p><p>買う画面は、まだ用意できていません。</p>'}</div>`; };

  // ───────────────────────── ホーム ─────────────────────────
  //   左上＝Lv・経験値の線・玉鋼（押すと買う画面）、右上＝設定の印、題名はその下に縦組み。下＝今のステージと進み → 主の「はじめる」→ 入口の列 → 鍵の開け方の 1 行（docs/110 §8）
  const pageN = () => { const S = SG(); return S && S.dojo ? 'dojo' : S && (S.ring || S.end) ? 'ring' : (S && S.n) || 1; };   // 修練のページ（ステージ 1 の世界＋高架の下）は、どのステージとも同じと見なさない＝始める時は行き先へ移る（docs/156 §3.1）   // このページの景（読み込んだステージ）
  let homeN = null;   // TR（docs/156 §3）：読み直さずにホームへ戻った時、ホームが指す行き先（保存の「次」）。景はこのページのまま。始める時にこのページと違えば、そこへ移る
  const curN = () => (homeN != null ? homeN : !Q.has('stage') && !Q.has('ring') && runN() != null ? runN() : pageN() === 'dojo' ? 1 : pageN());   // 素のホームの URL（読み直し・殻）でも、途中で出た挑戦のステージを指す
  const cpName = (c) => (c >= 10 ? 'ボス戦から' : (c + 1) + ' 戦目から');   // 区切り（stages.js の restart＝[0, 5, 10]。組の番号）の呼び名
  const stageName = (n) => (n === 'ring' ? '飆' : `ステージ ${posOf(n)}`);   // 「ステージ ◯」は遊ぶ順の位置（stages.js の S.pos。章の札・クリアの画面と同じ決まり。QA Q20 の小、docs/156 §15）
  function home(cb) {
    startCb = cb; const n = curN(), sc = SCENE[n] || SCENE[1], S = SG();
    const L = layer('home', 'kz-home'); L.appendChild($('div', 'scrim')); L.appendChild(logoClone());
    const top = $('div', 'top rise'); top.style.setProperty('--i', 0); L.appendChild(top);
    const stat = $('div', 'stat'); top.appendChild(stat);
    const cfg = btn('cfg', ICON.cfg, () => openSettings('home'), { snd: 'ui_move' }); cfg.setAttribute('aria-label', '設定'); if (devBtnShown()) { const tr = $('div', 'tr'); tr.appendChild(devButton()); tr.appendChild(cfg); top.appendChild(tr); } else top.appendChild(cfg);   // 開発者モードの釦は設定の印の左（docs/156 §13）
    const drawStat = () => { const m = metaRead(); stat.innerHTML = ''; stat.hidden = !m || (m.lv <= 1 && !m.tama && !m.rate); if (stat.hidden) return;   // Lv・玉鋼は、最初に増えた時から（docs/125 §15）
      { const lvH = `<span class="l">${R.icons && R.icons.on ? R.icons.tag('grow') : 'Lv'}</span><b class="num">${m.lv}</b>${m.rate != null ? `<span class="xp" role="img" aria-label="経験値"><i style="transform:scaleX(${m.rate.toFixed(3)})"></i></span>` : ''}`;   // P5（docs/130 §3）：Lv に触れると主人公の画面（js/hero.js）
        const lvE = R.heroScreen ? btn('lv', lvH, () => R.heroScreen.open('home'), { snd: 'ui_move' }) : $('div', 'lv', lvH); if (R.heroScreen) lvE.setAttribute('aria-label', 'Lv ' + m.lv + '。主人公'); stat.appendChild(lvE); }
      if (m.tama != null) { const tb = btn('tama', `<span class="ic">${ICON.tama}</span><b class="num">${fmt(m.tama)}</b><i class="plus" aria-hidden="true"></i>`, () => H.openShop('home'), { snd: 'ui_move' }); tb.setAttribute('aria-label', '玉鋼 ' + fmt(m.tama) + (UI4 ? '。玉鋼の購入' : '。玉鋼を買う')); stat.appendChild(tb); } };
    const m = $('div', 'menu'); L.appendChild(m);
    const cps = n === 'ring' ? [0] : reachedCps(n), cleared = n !== 'ring' && S && S.cleared(n), resumeCp = cleared ? 0 : cps[cps.length - 1] || 0;
    const st = S && S.progress && S.progress.st[n], reach = st ? st.maxSet | 0 : 0;
    const over = $('div', 'kz-over rise', `<span class="n">${stageName(n)}</span><span class="t">${n === 'ring' ? '' : sc.t}</span><span class="tm">${n === 'ring' ? (tsujiBest() ? '最深 辻 ' + tsujiBest() : '') : UI4 ? '' : sc.tm}</span>`); over.style.setProperty('--i', 1); m.appendChild(over);
    if (n !== 'ring' && !cleared && reach > 1) { const tk = $('div', 'prog rise', ticksHtml(n, cpsShown(n), false) + `<span class="pn">${S && S.rl ? (UI4 ? '到達 ' : '最高 ') : ''}<b class="num">${reach}</b> / 11 戦目</span>`); tk.style.setProperty('--i', 2); m.appendChild(tk); }
    const rs = n !== 'ring' && R.run ? R.run.get(n) : null;   // 途中で出た挑戦（js/run.js、docs/159）：その組の始めから、減ったままの体力で
    const label = rs ? 'つづきから' : !progressAny() ? 'はじめる' : resumeCp ? 'つづきから' : n === (S && S.next && S.next()) ? 'つづきから' : 'はじめる';
    const rsHtml = rs ? `<small class="run">${ticks(rs.set, [], rs.set)}<span class="hp" aria-hidden="true"><i style="transform:scaleX(${(1 - rs.P / 100).toFixed(3)})"></i></span>${cpName(rs.set)}</small>` : '';   // 何組目か（刻みの紅）と、その時の体力（細い帯）。文字だけにしない
    const pr = btn('primary rise' + (rs ? ' runp' : ''), `<span>${label}</span><i class="wind" aria-hidden="true"></i>${rs ? rsHtml : resumeCp ? `<small>${cpName(resumeCp)}</small>` : ''}`, () => {
      if (rs) { if (String(n) !== String(pageN())) { leaveTo(urlFor(n, 0) + '&run=1', n); return; } closeHome(() => startHere(rs.set, { run: rs }), true); return; }
      if (String(n) !== String(pageN())) { leaveTo(urlFor(n, n === 'ring' ? 0 : resumeCp), n); return; } closeHome(() => startHere(resumeCp), true); }, { h: 'heavy' });
    if (rs) pr.setAttribute('aria-label', 'つづきから。' + cpName(rs.set) + '、体力 ' + Math.round(100 - rs.P) + '%'); pr.style.setProperty('--i', 3); m.appendChild(pr);   // 行き先がこのページの景と違う（読み直さずに戻ったホーム）：そこへ移る
    const ents = $('div', 'ents subs rise'); ents.style.setProperty('--i', 4); m.appendChild(ents);   // subs＝通し試験の道具（tools/qa_ui.js）が入口を探す名
    const hint = $('p', 'lockhint rise'); hint.style.setProperty('--i', 5); m.appendChild(hint);
    let hintId = null;
    const drawHint = (flash) => { const vis = entShown(), e = vis.find((x) => x.id === hintId && val(x.locked)) || vis.find((x) => val(x.locked)); hint.hidden = !e; if (!e) return;
      hint.innerHTML = `<b>${val(e.label)}</b>${val(e.lockHint) || (UI4 ? '未解放' : 'まだ開いていません')}`; if (flash) { hint.classList.remove('flash'); void hint.offsetWidth; hint.classList.add('flash'); } };
    const drawEnts = () => { ents.innerHTML = '';
      let fresh = 0; entShown().forEach((e) => { const lk = !!val(e.locked), arrive = !lk && !entSeen[e.id]; if (arrive) { entSeen[e.id] = 1; fresh++; }
        const dot = !lk && (val(e.badge) || entSeen[e.id] === 1);
        const b = btn('ent' + (lk ? ' lock' : '') + (arrive ? ' arrive' : ''), `<span class="ic">${e.icon || ICON[e.id] || ICON.dot}${dot ? '<i class="new"></i>' : ''}</span><span class="nm">${val(e.label)}</span>`, () => { if (lk) { hintId = e.id; drawHint(true); return; } if (entSeen[e.id] !== 2) { entSeen[e.id] = 2; entSave(); } if (typeof e.onOpen === 'function') e.onOpen({ from: 'home' }); }, { snd: lk ? 'ui_back' : 'ui_move' });
        if (arrive) b.style.setProperty('--d', (0.9 + 0.22 * (fresh - 1)).toFixed(2) + 's');   // 吹き込みは、ホームの文字が入った後に 1 つずつ
        if (lk) b.setAttribute('aria-disabled', 'true'); b.dataset.id = e.id; ents.appendChild(b); });
      if (fresh) entSave(); ents.hidden = !ents.children.length;
      drawHint(false); };
    L._refresh = () => { try { drawStat(); drawEnts(); } catch (e) { console.error('[home]', e); } }; L._refresh();
    L._go = () => pr.click();
    R.speedMul = 0.55;   // ホームではゆっくり滑る（遊びが始まると combat.js が書き直す）
    return show(L, 'home');
  }
  let homeEl = null;
  H.addEntry({ id: 'stage', label: 'ステージ', order: 40, onOpen: () => openSelect() });
  R.bus.on('meta:lv', () => H.refresh()); R.bus.on('meta:tama', () => H.refresh());
  // go＝遊びへ入る時の幕：文字が風に吹かれて右へ流れて消え（題字は上へ解ける）、一陣の風の音。0.36 秒で遊びへ（docs/98 A。文字が消えるだけで幕が上がる感じがなかった）
  const closeHome = (then, go) => { const L = homeEl; homeEl = null;
    if (L && go && !(R.cfg && R.cfg.motion && R.cfg.motion.reduce)) { L.classList.add('go'); L.style.pointerEvents = 'none'; if (cur === L) { cur = null; curKind = ''; } try { if (R.audio && R.audio.unlock) R.audio.unlock(); sfx('gust'); } catch (e) { /* */ } setTimeout(() => L.remove(), 900); setTimeout(then, 360); return; }
    if (L) { L.classList.remove('in'); drop(L); } setTimeout(then, 180); };

  // ───────────────────────── 章の札（?card：選んだ景へ入った時・次の景へ進んだ時） ─────────────────────────
  function card(cb) {
    startCb = cb; const n = curN(), sc = SCENE[n] || SCENE[1];
    const L = layer('card', 'kz-card' + (UI3 && n !== 'ring' ? ' u3' : ''));   // u3：呼び名は「ステージ 3」（前の「第三ステージ」の場所に小さく）。主は地名（統括の判断、docs/129）   // 画を覆わない：走りの上に題と輪だけを薄く乗せる（docs/01 2026-12-09 の UI の柱。覆いの scrim は外した）
    const t = $('div', 'ttl');
    t.innerHTML = `<span class="n vt rise" style="--i:0">${n === 'ring' ? '' : UI3 ? 'ステージ<span class="tcy">' + posOf(n) + '</span>' : '第' + NUM[posOf(n)] + 'ステージ'}</span><span class="t vt rise" style="--i:2">${n === 'ring' ? TSUJI_NM() : sc.t}</span>${UI3 && n !== 'ring' ? '' : `<span class="tm vt rise" style="--i:5">${sc.tm}</span>`}`;
    L.appendChild(t); L.appendChild($('div', 'kz-tap', '<i></i><i></i>'));
    { let seen = false; try { seen = localStorage.getItem('kazekiri.seen.card') === '1'; localStorage.setItem('kazekiri.seen.card', '1'); } catch (e) { /* */ } /* 「触れて始める」の字は出さない：輪で分かる（UI の柱＝印・形で分かる事は書かない） */ }
    // 音が鳴る事の知らせ（初めての起動で一度だけ。印だけ、文字なし）：iOS は消音スイッチに従う（docs/01 2026-12-01）ので、無音のまま始まる人に「この遊びは音がある」を先に見せる
    { let seen = true; try { seen = localStorage.getItem('kazekiri.seen.snd') === '1'; localStorage.setItem('kazekiri.seen.snd', '1'); } catch (e) { /* */ }
      if (!seen && H.firstRun) { const m = $('div', 'kz-snd', '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 19h7l10-8v26l-10-8H9z"/><path d="M32 18c2.4 3.4 2.4 8.6 0 12"/><path d="M37 13.5c4.6 6 4.6 15 0 21"/></svg>'); m.setAttribute('role', 'img'); m.setAttribute('aria-label', '音が鳴ります'); L.appendChild(m); } }
    const cp = +(Q.get('cp') || 0), ok = n === 'ring' || reachedCps(n).includes(cp) ? cp : 0, rs = Q.get('run') === '1' && R.run ? R.run.get(n) : null;   // ?run=1：ホームの「つづきから」（途中で出た挑戦、js/run.js）
    let gone = false; const go = () => { if (gone) return; gone = true; if (H.trCard) H.trCard(); sfx('ui_ok'); haptic('heavy'); L.classList.remove('in'); drop(L); setTimeout(() => (rs ? startHere(rs.set, { run: rs }) : startHere(ok)), 160); };
    L.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); if (R.audio && R.audio.unlock) try { R.audio.unlock(); } catch (er) { /* */ } go(); });
    L._go = go; R.speedMul = 0.55;
    return show(L, 'card');
  }

  // ───────────────────────── 景を巡る（ステージ選択） ─────────────────────────
  const SKY = { 1: ['#1c3f8f', '#2f62b0', '#4d86c7'], 2: ['#2b2a63', '#6e4673', '#b06a6a'], 3: ['#121542', '#3a3470', '#7a5f86'], 4: ['#0b0f22', '#18213e', '#2a3858'], 5: ['#1a2150', '#5e5288', '#b5859a'], 6: ['#3a2f6a', '#8a5a78', '#e0a070'], ring: ['#0e0b22', '#211c45', '#3a2f5e'] };
  H.sky = SKY;   // クリアの画で、次の景の空を上から差す（meta.js、docs/125 §14）
  const tintCss = (k) => { const c = SKY[k] || SKY[1]; return `linear-gradient(180deg,${c[0]}f7 0%,${c[1]}f0 38%,${c[2]}e0 62%,rgba(24,17,46,.96) 84%)`; };
    // ───────────────────────── P4（docs/130）：ステージの地図（一日の帯の絵巻）。?ui4=0 で前の一覧 ─────────────────────────
  //   五つの景を、組み立ての時に焼いた横長の絵（assets/map/s<n>.webp、tools/p4_bake.js）の帯にして、下（夏の昼）から上（夜明け前）へ、上下を溶かして一続きに重ねる。一番上はエンドレス（夜明けの海の上の環）。
  //   道は帯をまたいで緩い S 字で上る。各ステージに 11 の節（ボスは菱形）。済んだ節は灯り、今いる所に主人公の印。触れられる節（着いた区切り）は金の輪で選ぶ。
  //   開いていない帯は、その景の空の色の霞と影絵（道は点線、名は出さない）。文字は地名と最速だけ。下に「ステージ 3 地名・6 戦目から」と金の「はじめる」
  const UI4 = Q.get('ui4') !== '0';
  const ME = '<svg viewBox="-12 -22 24 26" aria-hidden="true"><circle cx="1" cy="-17" r="3.4"/><path d="M-1-13.5 L3-13 L5-5 L2-4 L4 0 M-1-13.5 L-4-6 L-1-4 L-3 0" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M-8 2.2 H9" stroke-width="2.2" stroke-linecap="round"/><path d="M4-12 L11-19" stroke-width="1.4" stroke-linecap="round"/></svg>';   // 主人公の印：板に乗って刀を持つ小さな影
  function openMap() {
    const S = SG(), prev = cur; if (prev && prev.dataset.kind === 'home') { prev.classList.remove('in'); prev.style.visibility = 'hidden'; }
    const REDUCE = !!(R.cfg && R.cfg.motion && R.cfg.motion.reduce);
    const L = layer('select', 'kz-map'); const sc = $('div', 'mp'), roll = $('div', 'roll'); sc.appendChild(roll); L.appendChild(sc);
    L.appendChild($('div', 'head vt rise', 'ステージ'));
    const keys = ['ring'].concat(orderOf().slice().reverse());   // 上から（夜明け前 → 昼）
    let sel = curN(); if (!unlocked(sel)) sel = 1; let selCp = null;
    const bands = {};
    keys.forEach((k) => { const lk = !unlocked(k), c = SKY[k] || SKY[1], cl = k !== 'ring' && S && S.cleared(k), st = S && S.progress.st[k];
      const b = $('div', 'bd' + (lk ? ' lock' : '') + (k === 'ring' ? ' endl' : '')); b.dataset.k = k;   // 名は endl（ui.js の #ui .ring＝遊びの輪の印と当たる）
      b.style.setProperty('--c0', c[0]); b.style.setProperty('--c1', c[1]); b.style.setProperty('--c2', c[2]);
      b.innerHTML = `<div class="sky"></div><img class="im" alt="" src="assets/map/s${k}.webp" decoding="async"><div class="haze"></div>` + (k === 'ring' ? '<svg class="halo" viewBox="0 0 390 120" preserveAspectRatio="none" aria-hidden="true"><ellipse cx="195" cy="70" rx="120" ry="22"/></svg>' : '')
        + (lk ? '' : `<div class="nm"><span class="t">${k === 'ring' ? TSUJI_NM() : SCENE[k].t}</span>${cl && st && st.bestSec ? `<small>最速 <b class="num">${mmss(st.bestSec)}</b></small>` : k === 'ring' && tsujiBest() ? `<small>最深 辻 <b class="num">${tsujiBest()}</b></small>` : ''}</div>`);
      if (!lk) { b.setAttribute('role', 'button'); b.setAttribute('aria-label', k === 'ring' ? '飆（つむじ）' + (tsujiBest() ? ' 最深 辻 ' + tsujiBest() : '') : 'ステージ ' + posOf(k) + ' ' + SCENE[k].t); press(b, () => pick(k), { snd: 'ui_move' }); }
      roll.appendChild(b); bands[k] = b; });
    roll.style.background = 'linear-gradient(180deg,' + keys.map((k) => (SKY[k] || SKY[1])[1]).join(',') + ')';   // 帯の後ろの一続きの空（上の夜明け前 → 下の昼）
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'road'); roll.appendChild(svg);
    const nodesEl = $('div', 'nodes'); roll.appendChild(nodesEl);
    const me = $('div', 'me', ME); roll.appendChild(me);
    // 下の欄
    const foot = $('div', 'foot rise'); foot.style.setProperty('--i', 3); L.appendChild(foot);
    const info = $('div', 'info'); foot.appendChild(info);
    const bar = $('div', 'kz-bar'); foot.appendChild(bar);
    bar.appendChild(btn('back', '戻る', () => closeSelect(), { snd: 'ui_back' }));
    const goB = btn('go', '<span>はじめる</span>', () => commit(), { h: 'heavy' }); bar.appendChild(goB);
    // 道：帯をまたぐ S 字。x は帯ごとに左右へ振る（選んだ帯は真ん中寄り）。y は roll の中の座標
    const mk = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); svg.appendChild(e); return e; };
    const draw = () => { const H = roll.scrollHeight, W = roll.offsetWidth; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H); while (svg.firstChild) svg.firstChild.remove(); nodesEl.innerHTML = '';
      // 道の x を y の関数にする：帯の真ん中ごとに左右の錨を置き、間をなめらかにつなぐ（上ほど y が小さい）
      const segs = keys.map((k, i) => { const b = bands[k]; return { k, top: b.offsetTop, h: b.offsetHeight, x: W * (i % 2 ? 0.3 : 0.64) }; });
      const A = segs.map((g) => [g.top + g.h * 0.5, g.x]).reverse(); A.unshift([H, A[0][1]]); A.push([0, W * 0.5]);   // [y, x]、y が大きい（下）から
      const xAt = (y) => { for (let i = 1; i < A.length; i++) { const [ya, xa] = A[i - 1], [yb, xb] = A[i]; if (y <= ya && y >= yb) { const u = (ya - y) / Math.max(1, ya - yb), e = u * u * (3 - 2 * u); return xa + (xb - xa) * e; } } return W * 0.5; };
      const line = (y0, y1) => { let d = ''; for (let y = y0; y >= y1; y -= 5) d += (d ? 'L' : 'M') + xAt(y).toFixed(1) + ' ' + y.toFixed(1); return d; };
      const top0 = segs[0].top + segs[0].h * 0.5;
      mk('path', { d: line(H, top0), class: 'r0' });   // 道の下地（細い）
      me.hidden = true;
      // 統括の判定 2 回目：節を全部並べると路線図に戻る。細かい 11 の節は選んだ帯の中だけ。ほかの帯は、道の上の金の長さ（済んだ割合）とボスの菱形だけ
      segs.forEach((g, gi) => { const k = g.k, lk = !unlocked(k), below = segs[gi + 1], yb = below ? below.top + below.h * 0.5 : H, yt = g.top + g.h * 0.5;   // この帯の道の区間：下の帯の真ん中 → この帯の真ん中
        if (k === 'ring') { mk('path', { d: line(yb, yt), class: lk ? 'r2' : 'r1' }); return; }
        const cl = S && S.cleared(k), st = S && S.progress.st[k], m = cl ? 11 : st ? st.maxSet | 0 : 0, frac = lk ? 0 : cl ? 1 : Math.max(0, (m - 1) / 10), big = String(k) === String(sel);
        if (lk) mk('path', { d: line(yb, yt), class: 'r2' }); else { if (frac > 0) mk('path', { d: line(yb, yb + (yt - yb) * frac), class: 'r1' }); if (frac < 1) mk('path', { d: line(yb + (yt - yb) * frac, yt), class: 'r3' }); }
        mk('rect', { x: xAt(yt) - 6, y: yt - 6, width: 12, height: 12, transform: `rotate(45 ${xAt(yt)} ${yt})`, class: 'boss' + (cl ? ' on' : '') + (lk ? ' lk' : '') });
        if (!big || lk) return;
        const reach = reachedCps(k), y0 = g.top + g.h * 0.88, y1 = yt;
        for (let i = 0; i < 10; i++) { const y = y0 + (y1 - y0) * (i / 10), x = xAt(y), done = cl || i < m - 1;
          mk('circle', { cx: x, cy: y, r: done ? 4.4 : 3.6, class: 'nd' + (done ? ' on' : '') });
          if (CPON() && reach.length > 1 && reach.includes(i)) { const t = $('button', 'cp' + (selCp === i ? ' on' : '')); t.type = 'button'; t.style.left = x + 'px'; t.style.top = y + 'px'; t.setAttribute('aria-label', cpName(i)); press(t, () => { selCp = i; drawInfo(); draw(); }, { snd: 'ui_move' }); nodesEl.appendChild(t); } }
        if (k === curN() && !cl) { const i = Math.max(0, m - 1), y = y0 + (y1 - y0) * (i / 10); me.style.left = xAt(y) + 'px'; me.style.top = y + 'px'; me.hidden = false; } }); };
    const drawInfo = () => { const k = sel; const reach = k === 'ring' ? [0] : reachedCps(k), cl = k !== 'ring' && S && S.cleared(k); if (selCp === null) selCp = cl ? 0 : reach[reach.length - 1] || 0;
      info.innerHTML = `<span class="n">${k === 'ring' ? '' : 'ステージ ' + posOf(k)}</span><span class="t">${k === 'ring' ? TSUJI_NM() : SCENE[k].t}</span>${k !== 'ring' && CPON() && reach.length > 1 ? `<span class="from"><b class="num">${selCp + 1}</b> 戦目から</span>` : ''}`; };
    const center = (k, smooth) => { const b = bands[k]; if (!b) return; const y = b.offsetTop + b.offsetHeight / 2 - (sc.clientHeight - 150) / 2; sc.scrollTo({ top: Math.max(0, y), behavior: smooth && !REDUCE ? 'smooth' : 'auto' }); };
    const pick = (k, first) => { if (!first && k === sel) return; sel = k; selCp = null; Object.keys(bands).forEach((x) => bands[x].classList.toggle('on', String(x) === String(k))); drawInfo();
      // 開く時の寄り：帯の高さが変わる間（0.42 秒）、道を描き直して追う
      const t0 = performance.now(); const follow = () => { draw(); if (performance.now() - t0 < 460) requestAnimationFrame(follow); else { draw(); center(k, true); } }; if (first) { const f0 = () => { draw(); center(k, false); if (performance.now() - t0 < 520) requestAnimationFrame(f0); }; f0(); } else { requestAnimationFrame(follow); center(k, true); } };   // 最初も、帯が開き終わるまで描き直す
    // 巻いた時の奥行き：帯の絵を、画面の真ん中からの距離に応じて少しだけ上下へずらす
    const depth = () => { if (REDUCE) return; const mid = sc.scrollTop + sc.clientHeight / 2; for (const k of keys) { const b = bands[k], im = b.querySelector('.im'); if (im) im.style.setProperty('--py', ((b.offsetTop + b.offsetHeight / 2 - mid) * -0.06).toFixed(1) + 'px'); } };
    sc.addEventListener('scroll', depth, { passive: true });
    // QA docs/154 Q4：右上の縦書きの見出し「ステージ」が、送った・帯を選んで伸びた時に帯の地名と重なって読めなかった。重なっている間だけ見出しを消す（css/map.css の .hdoff）
    { const hd = L.querySelector('.head'), clash = () => { if (!hd || !L.isConnected) return; const H = hd.getBoundingClientRect(); L.classList.toggle('hdoff', [...roll.querySelectorAll('.bd .nm .t')].some((n) => { const a = n.getBoundingClientRect(); return a.width > 0 && a.left < H.right + 4 && a.right > H.left - 4 && a.top < H.bottom + 4 && a.bottom > H.top - 4; })); };
      sc.addEventListener('scroll', clash, { passive: true }); if (window.ResizeObserver) new ResizeObserver(clash).observe(roll); requestAnimationFrame(clash); }
    const commit = () => { const k = sel; if (!unlocked(k)) return;
      if (k === pageN() && k !== 'ring' && !(S && S.ring)) { const cp = selCp || 0; drop(L); if (prev) prev.remove(); homeEl = null; setTimeout(() => startHere(cp), 160); return; }
      leaveTo(urlFor(k, k === 'ring' ? 0 : selCp || 0), k); };
    const closeSelect = () => { drop(L); if (prev && prev.parentNode) { prev.style.visibility = ''; cur = prev; curKind = prev.dataset.kind; if (prev._refresh) prev._refresh(); requestAnimationFrame(() => prev.classList.add('in')); } };
    L._go = commit; L._back = closeSelect; L._state = () => ({ sel, selCp });
    host.appendChild(L); cur = L; curKind = 'select'; void L.offsetWidth;
    Object.keys(bands).forEach((x) => bands[x].classList.toggle('on', String(x) === String(sel))); drawInfo();
    requestAnimationFrame(() => { pick(sel, true); depth(); L.classList.add('in'); });
    window.addEventListener('resize', draw);
    return L;
  }
    function openSelect() {
    if (UI4) return openMap();
    const S = SG(), prev = cur; if (prev && prev.dataset.kind === 'home') { prev.classList.remove('in'); prev.style.visibility = 'hidden'; }
    const L = layer('select', 'kz-sel'); const tA = $('div', 'tint'), tB = $('div', 'tint b'); L.appendChild(tA); L.appendChild(tB);
    const list = $('div', 'list'); L.appendChild(list);
    L.appendChild($('div', 'head vt rise', UI3 ? 'ステージ' : 'ステージ選択'));
    const keys = orderOf().concat(['ring']);
    let sel = curN(); if (!unlocked(sel)) sel = 1; let selCp = null;
    const rows = {};
    // 開いていない景は、名を出さず道の節だけを置く（持っていない物を並べない＝docs/01 2026-12-09、docs/125 §14）。エンドレスは開くまで出さない
    keys.forEach((k, i) => {
      const lk = !unlocked(k); if (lk && k === 'ring') return;
      if (lk) { const r = $('div', 'kz-row lock rise', '<span class="node"></span>'); r.setAttribute('aria-hidden', 'true'); r.style.setProperty('--i', i); list.appendChild(r); rows[k] = r; return; }
      const cl = k !== 'ring' && S && S.cleared(k), sc = SCENE[k], st = S && S.progress.st[k], m = st ? st.maxSet | 0 : 0;
      const r = $('button', 'kz-row rise' + (cl ? ' clr' : '')); r.type = 'button'; r.style.setProperty('--i', i);
      // 名前の下の 1 行：エンドレス＝到達した層、ステージ＝刻みと「何戦目まで」／クリアの記録
      const info = k === 'ring' ? `<span class="st">${S && S.ringBest() ? `${UI3 ? '最高' : '到達'} <b class="num">${S.ringBest()}</b> 層` : UI3 ? '' : '5 戦ごとに 1 層進みます'}</span>`
        : ticksHtml(k, cpsShown(k), cl) + `<span class="st">${cl ? 'クリア' + (st && st.bestSec ? `　最速 <b class="num">${mmss(st.bestSec)}</b>` : '') : m > 1 ? `<b class="num">${m}</b> / 11 戦目` : ''}</span>`;
      r.innerHTML = `<span class="node"></span><span class="tx"><span class="nm"><span class="n num">${k === 'ring' ? '' : k}</span><span class="t">${sc.t}</span><span class="tm">${sc.tm}</span></span><span class="inf">${info}</span></span>`;
      r.setAttribute('aria-label', (k === 'ring' ? '飆（つむじ）' : 'ステージ ' + posOf(k) + ' ' + sc.t) + (cl ? '（クリア）' : ''));
      press(r, () => pick(k), { snd: 'ui_move' });
      list.appendChild(r); rows[k] = r;
    });
    // 道の区間の長さ（流れる光が次の節まで届くように）
    requestAnimationFrame(() => { keys.forEach((k) => { const r = rows[k]; if (r) r.style.setProperty('--seg', r.offsetHeight + 'px'); }); });
    const det = $('div', 'detail rise'); det.style.setProperty('--i', 7); L.appendChild(det);
    const bar = $('div', 'kz-bar rise'); bar.style.setProperty('--i', 8); L.appendChild(bar);
    bar.appendChild(btn('back', '戻る', () => closeSelect(), { snd: 'ui_back' }));
    const goB = btn('go', `<i class="wind" aria-hidden="true"></i><span>${UI3 ? 'はじめる' : 'このステージへ'}</span>`, () => commit(), { h: 'heavy' }); bar.appendChild(goB);
    let tFront = tA;
    const pick = (k, first) => { if (!first && k === sel) return; sel = k; selCp = null; Object.keys(rows).forEach((x) => rows[x].classList.toggle('on', String(x) === String(k)));
      const back = tFront === tA ? tB : tA; back.style.background = tintCss(k); back.style.opacity = '1'; if (!first) tFront.style.opacity = '0'; else { tFront.style.background = tintCss(k); }
      tFront = first ? tFront : back; drawDetail(); };
    // 下の欄：どこから始めるか（着いた区切りが 2 つ以上ある時だけ）。記録は上の行にあるので、ここでは繰り返さない（docs/113 A-6、docs/125 §14）。着いていない区切りは並べない
    const drawDetail = () => { const k = sel, cl = k !== 'ring' && S && S.cleared(k);
      goB.querySelector('span').textContent = UI3 ? 'はじめる' : k === 'ring' ? '飆へ' : 'このステージへ';
      det.innerHTML = ''; const reach = k === 'ring' ? [0] : reachedCps(k);
      if (selCp === null) selCp = cl ? 0 : reach[reach.length - 1] || 0;
      if (CPON() && reach.length > 1) { const cps = $('div', 'cps'); reach.forEach((c) => cps.appendChild(btn(c === selCp ? 'on' : '', cpName(c), () => { selCp = c; drawDetail(); }, { snd: 'ui_move' }))); det.appendChild(cps); }
      det.hidden = !CPON() || reach.length < 2;
      Object.keys(rows).forEach((x) => rows[x].querySelectorAll('.ticks i').forEach((t, i) => t.classList.toggle('pick', String(x) === String(k) && k !== 'ring' && i === selCp))); };
    const commit = () => { const k = sel; if (!unlocked(k)) return;
      if (k === pageN() && k !== 'ring' && !(S && S.ring)) { const cp = selCp || 0; drop(L); if (prev) prev.remove(); homeEl = null; setTimeout(() => startHere(cp), 160); return; }   // 同じ景：読み直さずに始める
      leaveTo(urlFor(k, k === 'ring' ? 0 : selCp || 0), k); };
    const closeSelect = () => { drop(L); if (prev && prev.parentNode) { prev.style.visibility = ''; cur = prev; curKind = prev.dataset.kind; if (prev._refresh) prev._refresh(); requestAnimationFrame(() => prev.classList.add('in')); } };
    L._go = commit; L._back = closeSelect;
    pick(sel, true);
    host.appendChild(L); cur = L; curKind = 'select'; void L.offsetWidth; requestAnimationFrame(() => L.classList.add('in'));
    return L;
  }

  // ───────────────────────── 設定 ─────────────────────────
  function slider(val, onChange) {
    const s = $('div', 'kz-sl', '<i class="tr"></i><i class="fl"></i><i class="kn"></i>'); s.setAttribute('role', 'slider'); s.setAttribute('aria-valuemin', '0'); s.setAttribute('aria-valuemax', '100'); s.tabIndex = 0;
    const fl = s.querySelector('.fl'), kn = s.querySelector('.kn'); let v = val, lastStep = Math.round(v * 10);
    const draw = () => { fl.style.width = (v * 100).toFixed(1) + '%'; kn.style.left = (v * 100).toFixed(1) + '%'; s.classList.toggle('zero', v <= 0.001); s.setAttribute('aria-valuenow', String(Math.round(v * 100))); };
    const at = (e) => { const rc = s.getBoundingClientRect(); v = clamp((e.clientX - rc.left) / rc.width, 0, 1); if (v < 0.03) v = 0; draw(); const st = Math.round(v * 10); if (st !== lastStep) { lastStep = st; haptic(); } onChange(v, false); };
    s.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); s.classList.add('drag'); try { s.setPointerCapture(e.pointerId); } catch (er) { /* */ } at(e); });
    s.addEventListener('pointermove', (e) => { if (s.classList.contains('drag')) at(e); });
    const end = () => { if (!s.classList.contains('drag')) return; s.classList.remove('drag'); onChange(v, true); };
    s.addEventListener('pointerup', end); s.addEventListener('pointercancel', end);
    s.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { v = clamp(v + (e.key === 'ArrowRight' ? 0.1 : -0.1), 0, 1); draw(); onChange(v, true); } });
    draw(); return s;
  }
  function seg(items, get, set) { const d = $('div', 'kz-seg'); const draw = () => { d.innerHTML = ''; items.forEach(([v, lb]) => d.appendChild(btn(get() === v ? 'on' : '', lb, () => { set(v); draw(); }, { snd: 'ui_move' }))); }; draw(); return d; }
  // 項目：名前 → 選ぶ物 → 説明（説明は選ぶ物の下。ゴシック 13px・--t2＝docs/112 §3.6）
  const item = (lb, ctl, small) => { const r = $('div', 'kz-item' + (ctl && ctl.classList.contains('kz-seg') ? ' stack' : '')); r.appendChild($('div', 'lb', lb)); if (ctl) r.appendChild(ctl); if (small) r.appendChild($('p', 'ds', small)); return r; };
  const grp = (title, ...items) => { const g = $('section', 'grp'); g.appendChild($('h3', '', title)); items.forEach((x) => x && g.appendChild(x)); return g; };
  function sheet(kind, cls, head, from, o) {
    const prev = cur; if (prev) { prev.classList.remove('in'); prev.style.visibility = 'hidden'; }
    const L = layer(kind, 'kz-sheet ' + cls); L.appendChild($('div', 'kz-veil')); const body = $('div', 'body rise'); body.style.setProperty('--i', 1); L.appendChild(body);
    L.appendChild($('div', 'head vt rise', head));
    L.appendChild($('div', 'fade')); const bar = $('div', 'kz-bar rise'); bar.style.setProperty('--i', 3); L.appendChild(bar);
    const close = () => { drop(L); if (o && o.onClose) try { o.onClose(); } catch (e) { /* */ } if (prev && prev.parentNode) { prev.style.visibility = ''; cur = prev; curKind = prev.dataset.kind; if (prev._refresh) prev._refresh(); requestAnimationFrame(() => prev.classList.add('in')); } };
    bar.appendChild(btn('back', (o && o.back) || '閉じる', close, { snd: 'ui_back' }));
    L._back = close; L._go = close;
    host.appendChild(L); cur = L; curKind = kind; void L.offsetWidth; requestAnimationFrame(() => L.classList.add('in'));
    return { L, body, bar, close };
  }
  // 他の担当の画面（刀・鍛冶場・修練・玉鋼を買う）が同じ文法で作るための口：R.home.sheet(kind, cls, 見出し, from, { back: '戻る', onClose })→{ L, body, bar, close }。部品は R.home.kit
  H.sheet = sheet; H.kit = { $, btn, press, sfx, haptic, fmt, val };
  function openSettings(from) {
    const { body } = sheet('settings', 'kz-set', '設定', from);
    const MOT = (R.cfg && R.cfg.motion) || {};
    const NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
    const setMot = (k, v) => { MOT[k] = v; if (R.ui && R.ui.saveMotion) R.ui.saveMotion(); };
    // 選んだ強さを、その場で一度だけ見せる（docs/125 §14）：光＝弾きの閃き（金）が画面に差す／揺れ＝この一枚が揺れる。「なし」は何も起きない。説明の文の代わり
    const L0 = body.parentNode, REDUCE = !!(R.cfg && R.cfg.motion && R.cfg.motion.reduce);
    const tryFlash = (v) => { if (v === 'off') return; const f = $('div', 'kz-tryflash'); f.style.setProperty('--a', v === 'low' ? '.28' : '.62'); L0.appendChild(f); setTimeout(() => f.remove(), 700); };
    const tryShake = (v) => { if (v === 'off' || REDUCE) return; L0.classList.remove('shk', 'shk-low'); void L0.offsetWidth; L0.classList.add(v === 'low' ? 'shk-low' : 'shk'); setTimeout(() => L0.classList.remove('shk', 'shk-low'), 460); };
    const hapI = () => item('振動', seg([['on', UI4 ? 'オン' : '入'], ['off', UI4 ? 'オフ' : '切']], () => (PREF.haptic ? 'on' : 'off'), (v) => { PREF.haptic = v === 'on'; savePref(); if (PREF.haptic) haptic('heavy'); }));
    body.appendChild(grp(UI4 ? '音と振動' : '音',
      item(UI4 ? 'BGM' : '曲', slider(PREF.bgm, (v, end) => { PREF.bgm = v; applyVol(); if (end) savePref(); })),
      item('効果音', slider(PREF.sfx, (v, end) => { PREF.sfx = v; applyVol(); if (end) { savePref(); sfx('ui_ok'); } })), UI4 ? hapI() : null));
    body.appendChild(grp('画面',
      item('画質', seg([['auto', '自動'], ['low', '低'], ['mid', '中'], ['high', '高']], () => PREF.q, (v) => { PREF.q = v; savePref(); const L2 = window.__slice; if (L2 && L2.setQ && v !== 'auto') try { L2.setQ(v); if (L2.auto) L2.auto.on = false; } catch (e) { /* 次の起動で効く */ } }), UI4 ? '一部は次回の起動時に反映されます。' : UI3 ? '次の起動から変わります。' : '人物と街の細かさは、次の起動から変わります。'),
      item(UI4 ? '点滅効果' : '光の点滅', seg([['normal', '標準'], ['low', '弱め'], ['off', 'なし']], () => MOT.flash || 'normal', (v) => { setMot('flash', v); tryFlash(v); })),
      item('画面の揺れ', seg([['normal', '標準'], ['low', '弱め'], ['off', 'なし']], () => MOT.shake || 'normal', (v) => { setMot('shake', v); tryShake(v); })),
      item(UI4 ? 'ゲージ表示' : UI3 ? '体力のバー' : '頭上のバー', seg([['on', UI4 ? 'オン' : '表示'], ['off', UI4 ? 'オフ' : '非表示']], () => (PREF.hpbar ? 'on' : 'off'), (v) => { PREF.hpbar = v === 'on'; savePref(); }))));
    if (!UI4) body.appendChild(grp('操作',
      item('振動', seg([['on', UI4 ? 'オン' : '入'], ['off', UI4 ? 'オフ' : '切']], () => (PREF.haptic ? 'on' : 'off'), (v) => { PREF.haptic = v === 'on'; savePref(); if (PREF.haptic) haptic('heavy'); }), NATIVE ? '' : UI3 ? '端末によっては震えません。' : 'ブラウザでは、対応している端末でだけ震えます（iPhone は iOS 18 以降）。')));   // ui4（docs/131 S1）：振動は「音と振動」の欄へ。見出しの「操作」は技の一覧と同じ語なので無くす
    // 進行の消去：二度押し。一度目で下の行に確かめの文が出て（右の字の幅は変えない＝docs/113 A-10）、4 秒で戻る。消したら読み直す
    const warn = $('p', 'ds arm', UI4 ? 'もう一度押すと削除します。' : UI3 ? 'もう一度押すと消えます。' : 'もう一度「消す」を押すと消えます。'); warn.hidden = true;
    const er = btn('act warn', UI4 ? '削除する' : '消す', () => { if (!er._arm) { er._arm = setTimeout(() => { er._arm = 0; warn.hidden = true; }, 4000); warn.hidden = false; haptic('heavy'); return; }
      clearTimeout(er._arm); R.bus.emit('progress:erase'); try { localStorage.removeItem('kazekiri.progress.v1'); } catch (e) { /* */ } leaveTo(homeUrl(), 1); }, { snd: 'ui_back' });
    const erI = item(UI4 ? 'クリアの記録' : UI3 ? 'クリアの記録を消す' : '進行を消す', er, (UI4 ? '習得した技も削除されます。' : UI3 ? '覚えた技も消えます。' : 'クリアの記録と覚えた技を、すべて消します。') + (R.meta ? 'Lv・玉鋼・刀は残ります。' : '')); erI.appendChild(warn);
    // プライバシーポリシー（App Store 審査ガイドライン 5.1.1(i)：アプリの中から開けること）。Web 版は同じ場所の /privacy/（相対）、iOS アプリ（Capacitor）は www に写さないので公開している絶対の URL。
    //   行き先は window.KZ_LINKS.privacy（アプリの包みが差し替える口）→ 無ければ下の既定
    const pp = legalA('privacy', UI4 ? '表示' : '開く');
    // 言語（LC、docs/174）：選ぶ物は各言語の自分の名で出す（日本語・English）＝訳さない（data-i18n="keep"）。替えたら読み直す
    const I18 = R.i18n, langI = I18 ? item('言語', (() => { const d = seg([['ja', '日本語'], ['en', 'English']], () => I18.lang, (v) => { if (v === I18.lang) return; I18.set(v); leaveTo(homeUrl(), 1); }); d.setAttribute('data-i18n', 'keep'); return d; })()) : null;
    body.appendChild(grp(UI3 ? 'その他' : '記録', langI, UI3 ? null : erI,
      item('クレジット', btn('act', UI4 ? '表示' : '見る', () => openCredits(), { snd: 'ui_move' })),
      (SG() && SG().cleared(5) && R.s5 && R.s5.playEnding) ? item(UI3 ? 'エンディング' : '終幕', btn('act', UI4 ? '再生する' : '見る', () => { R.s5.playEnding(() => leaveTo(homeUrl()), { skip: true }); }, { snd: 'ui_move' })) : null,   // 最後のステージのクリアの後だけ。触れると飛ばせる。見終えたらホーム（S5 の場面でなければ ?stage=5&ending へ読み直して流す。docs/125 §16）。ホームを読み直す（曲を戻す）
      cloudItem(),   // iCloud に保存（docs/176 §4。アプリで旗 KZ_FLAGS.cloud が入の時だけ。状態だけを出す＝切り替えは置かない）
      item('プライバシーポリシー', pp),
      ...LEGAL.map(([k, lab]) => item(lab, legalA(k, '表示'))),   // 表示の頁（docs/171 §7、統括の割り振り 2026-12-14）：特定商取引法・資金決済法・配信
      UI3 ? erI : null));   // ui3：消す物は欄の最後に（docs/129 §8）
    body.appendChild($('div', 'kz-ver', '風切 <span class="num">1.0.0</span>'));
  }

  // iCloud に保存の 1 行（docs/176 §4）：app/web-native/kz-cloud.js が動いている時（アプリ・旗が入）だけ。「iCloud に保存中」／「iCloud に入っていません」
  function cloudItem() { const KC = window.__kzCloud; if (!KC) return null;
    const PL = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.KzCloud, r = $('div', 'cloud-wrap');
    const v = $('p', 'ds cloud-st', '確かめています'), warn = $('p', 'ds arm', 'もう一度押すと、iCloud の保存を削除します。この端末の保存は残ります。'); warn.hidden = true;
    const state = () => { if (KC.optedOut && KC.optedOut()) { v.textContent = 'この端末は iCloud に保存していません'; return; }
      try { if (PL && PL.available) PL.available().then((x) => { v.textContent = x && x.ok ? 'iCloud に保存中' : 'iCloud に入っていません'; }, () => { v.textContent = '確かめられません'; }); } catch (e) { v.textContent = '確かめられません'; } };
    // 「iCloud の保存を消す」（docs/176 §4）：二度押し（進行の削除と同じ型）。消した後は、この端末は雲を使わない。「保存する」で戻す
    const act = btn('act warn', '削除する', () => { const out = KC.optedOut && KC.optedOut();
      if (out) { KC.resume && KC.resume(); act.textContent = '削除する'; act.className = 'act warn press'; state(); return; }
      if (!act._arm) { act._arm = setTimeout(() => { act._arm = 0; warn.hidden = true; }, 4000); warn.hidden = false; haptic('heavy'); return; }
      clearTimeout(act._arm); act._arm = 0; warn.hidden = true; Promise.resolve(KC.clear && KC.clear()).then(() => { act.textContent = '保存する'; act.className = 'act press'; state(); }); }, { snd: 'ui_back' });
    if (KC.optedOut && KC.optedOut()) { act.textContent = '保存する'; act.className = 'act press'; }
    state(); const it = item('iCloud の保存', act); it.appendChild(v); it.appendChild(warn); return it; }
  // ───────────────────────── 表示の頁（プライバシー・特定商取引法・資金決済法・配信。docs/171 §7）─────────────────────────
  //   Web 版は同じ場所の相対（../../privacy/ など）、iOS アプリ（Capacitor）は www に写さないので公開している絶対の URL。window.KZ_LINKS[k]（アプリの包みが差し替える口）が先
  const LEGAL = [['tokusho', '特定商取引法に基づく表記'], ['shikin', '資金決済法に基づく表示'], ['haishin', '配信・動画について']];
  //   英語の画面（LC、docs/174 §11）：privacy と haishin は英語版（…/en/）へ。特商法・資金決済法は日本の法の表示なので日本語の頁のまま（口の名に Japanese only を添える＝lang_en.js）
  const legalUrl = (k) => { const L = window.KZ_LINKS || {}; if (L[k]) return L[k]; const p = (k === 'privacy' ? 'privacy/' : 'legal/' + k + '/') + (R.i18n && R.i18n.lang === 'en' && (k === 'privacy' || k === 'haishin') ? 'en/' : ''), NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
    return NATIVE || !/\/prototype\/slice2\//.test(location.pathname) ? 'https://odennopython.github.io/project_CLEF/' + p : '../../' + p + 'index.html'; };
  function legalA(k, label, cls) { const a = $('a', cls || 'act press', label); a.href = legalUrl(k); a.target = '_blank'; a.rel = 'noopener'; a.addEventListener('pointerdown', (e) => e.stopPropagation()); a.addEventListener('click', (e) => { e.stopPropagation(); sfx('ui_move'); }); return a; }
  H.LEGAL = LEGAL; H.legalUrl = legalUrl; H.legalA = legalA;   // 玉鋼の購入の画面（meta.js の openShop）も同じ口を使う

  // ───────────────────────── クレジット ─────────────────────────
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // 許諾の全文：assets/legal/licenses.json（tools/legal_build.py が元の文からまとめる）を読んで、アプリの中の一枚に出す。新しい窓（target=_blank）は開かない＝WKWebView でも読める（docs/114 §9.5）
  let legalP = null;
  const legal = () => (legalP = legalP || fetch('assets/legal/licenses.json').then((r) => (r.ok ? r.json() : Promise.reject(new Error('legal ' + r.status)))).catch((e) => { legalP = null; throw e; }));
  function openLegal(title, keys) {
    const { body } = sheet('legal', 'kz-cred kz-legal', '許諾の全文', 'credits', { back: '戻る' });
    body.innerHTML = `<div class="c"><div class="v">${esc(title)}</div></div><pre>読み込んでいます</pre>`; const pre = body.querySelector('pre');
    legal().then((j) => { pre.textContent = keys.map((k) => j[k] || '').filter(Boolean).join('\n\n────────\n\n') || '許諾の文を読み込めませんでした。'; }).catch(() => { pre.textContent = '許諾の文を読み込めませんでした。通信のできる所で、もう一度開いてください。'; });
  }
  // 1 つの項：役割（小さな見出し）・名前・著作権と許諾の名前・「許諾の全文」（押すと上の一枚）
  const cred = (r, v, m, keys) => `<div class="c"><div class="r">${r}</div><div class="v">${v}</div>${m ? `<div class="m">${m}</div>` : ''}${keys ? `<button type="button" class="lnk" data-legal="${keys}" data-title="${esc(v)}" aria-label="${esc(v)} の許諾の全文">全文</button>` : ''}</div>`;
  function openCredits() {
    const { body } = sheet('credits', 'kz-cred', 'クレジット');
    const NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
    body.innerHTML = '<div class="c ttl"><div class="v">風切<span>KAZAKIRI</span></div></div>' +   // 題は役割の見出しを付けない（docs/125 §14）
      cred('制作', 'CLEFLING', '') +
      cred('書体', 'Shippori Mincho', 'Copyright 2021 The Shippori Mincho Project Authors (FONTDASU). SIL Open Font License 1.1。', 'ofl-shippori') +
      cred('書体', 'Zen Kaku Gothic New', 'Copyright 2022 The Zen Kaku Gothic Project Authors. SIL Open Font License 1.1。<br>二つの書体とも、使用する文字だけを抜き出して収録しています。', 'ofl-zenkaku') +
      cred('3D', 'three.js r187', 'Copyright © 2010-2026 three.js authors. MIT License。', 'three') +
      cred(UI4 ? '3D モデル' : '人物の表示', '@pixiv/three-vrm 3.6.1', 'Copyright (c) 2019-2026 pixiv Inc. MIT License。', 'three-vrm') +
      cred(UI4 ? '画像' : '画像の読み込み', 'Basis Universal', 'Copyright (C) 2019-2026 Binomial LLC. Apache License 2.0。' + (UI3 ? '' : 'KTX2 の画像を端末に合う形へ変換するのに使用しています。'), 'basis') +
      cred(UI4 ? '画像' : '画像の読み込み', 'zstddec', 'Copyright (c) 2020 Don McCurdy. MIT License。Zstandard の部分は Copyright (c) 2016-present, Yann Collet, Facebook, Inc. BSD License。', 'zstddec') +
      cred(UI4 ? '画像' : '画像の読み込み', 'ktx-parse', 'Copyright (c) 2020 Don McCurdy. MIT License。', 'ktx-parse') +
      (NATIVE || Q.has('credall') ? cred(UI4 ? 'アプリ' : 'アプリの土台', 'Capacitor 8', 'Copyright (c) 2017-present Drifty Co. MIT License。保存の部品（@capacitor/preferences）と触覚の部品（@capacitor/haptics。許諾の文は preferences と同じ）は Copyright 2020-present Ionic. MIT License。', 'capacitor,capacitor-preferences') +
        cred('App 内課金', 'capacitor-plugin-cdv-purchase 13.20', 'MIT License。配布元は j3k0/cordova-plugin-purchase です。', 'mit') : '') +
      cred('人物のモデル', 'VRoid AvatarSample A・B・C', '© pixiv Inc. VRoid のサンプルモデルの利用条件に沿って使用しています（https://vroid.pixiv.help/hc/ja/articles/4402394424089）。形と色はプログラムで作り替えています。') +
      '<div class="c" data-audio><div class="r">音</div><div class="v">曲と効果音</div><div class="m">読み込んでいます</div></div>';
    { let pr = ''; body.querySelectorAll('.c').forEach((c) => { const r = c.querySelector('.r'), t = r ? r.textContent : ''; if (t && t === pr) c.classList.add('same'); pr = t; }); }   // 同じ役割が続く時は、見出しを 1 度だけ（docs/125 §6）
    body.querySelectorAll('[data-legal]').forEach((b) => press(b, () => openLegal(b.dataset.title, b.dataset.legal.split(',')), { snd: 'ui_move' }));
    // 音の出所（サウンド担当の assets/audio/licenses.json）。無い・読めない時は「コードで合成」
    const a = body.querySelector('[data-audio] .m');
    const A = R.audio || {}, src = A.licenses && typeof A.licenses === 'object' ? Promise.resolve(A.licenses) : fetch(typeof A.licenses === 'string' ? A.licenses : 'assets/audio/licenses.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null));   // サウンド担当が R.audio.licenses（中身か場所）を出していればそれを
    src.then((j) => {
      const list = Array.isArray(j) ? j : j && (j.items || j.assets || j.files || j.sounds) ? (j.items || j.assets || j.files || j.sounds) : j && typeof j === 'object' ? Object.entries(j).map(([k, v]) => Object.assign({ file: k }, typeof v === 'object' ? v : { license: v })) : null;
      if (!list || !list.length) { a.textContent = '曲と効果音は録音素材を使わず、すべてプログラムで鳴らしています。'; return; }
      a.innerHTML = '曲は、長さと音量を加工して使っています。<br><br>' + list.map((x) => esc([x.title || x.name || x.file, x.author || x.by || x.artist, x.license, x.url || x.source].filter(Boolean).join(' — '))).join('<br>');
    }).catch(() => { a.textContent = '曲と効果音は録音素材を使わず、すべてプログラムで鳴らしています。'; });
  }

  // ───────────────────────── 一時停止 ─────────────────────────
  function pause(cb) {
    if (cur && cur.dataset.kind === 'pause') return cur;
    const S = SG(), n = curN(), sc = SCENE[n] || SCENE[1], rs = R.state || {};
    const L = layer('pause', 'kz-pause'); L.appendChild($('div', 'kz-veil')); L.appendChild($('div', 'veil2'));
    L.appendChild($('div', 'head vt rise', '一時停止'));
    const set = rs.set | 0, C0 = R.combat, F = C0 && C0.FIGHTS, Sm0 = C0 && C0.sim && C0.sim(), ei0 = Sm0 ? Sm0.ei : 0;
    let t0 = 0; for (const c of (F && F.checkpoints) || [0]) if (c <= ei0 && c > t0) t0 = c; const cpSet = F && F[t0] ? F[t0].set | 0 : 0;   // やり直すと戻る組（combat.js の restartTarget と同じ決め方）
    const m = $('div', 'menu'); L.appendChild(m);
    // どこにいるか：ステージの名前と、11 戦のうち何戦目か（刻みには数字を添える＝docs/113 A-4）
    const over = $('div', 'kz-over rise', `<span class="n">${stageName(n)}</span><span class="t">${n === 'ring' ? '' : sc.t}</span>`); over.style.setProperty('--i', 0); m.appendChild(over);
    const pg = $('div', 'prog rise', n === 'ring' ? (UI4 ? `<span class="pn"><b class="num">${set + 1}</b> 戦目</span>` : `<span class="pn"><b class="num">${((set / 5) | 0) + 1}</b> 層目　<b class="num">${set + 1}</b> 戦目</span>`)
      : ticks(set + 1, cpsShown(n), -1) + `<span class="pn"><b class="num">${set + 1}</b> / 11 戦目${set >= 10 ? '　ボス戦' : UI3 ? '' : `　ボスまであと <b class="num">${10 - set}</b> 戦`}</span>`); pg.style.setProperty('--i', 0); m.appendChild(pg);
    const resume = () => { drop(L); if (R.ui && R.ui._pauseEnd) R.ui._pauseEnd(); cb && cb.onResume && cb.onResume(); };
    const pr = btn('primary rise', `<span>${UI4 ? '再開する' : 'つづける'}</span><i class="wind" aria-hidden="true"></i>`, resume, { h: 'heavy' }); pr.style.setProperty('--i', 1); m.appendChild(pr);
    const rows = $('div', 'rows rise'); rows.style.setProperty('--i', 2); m.appendChild(rows);
    const again = n === 'ring' ? (UI4 ? (cpSet + 1) + ' 戦目からやり直す' : cpSet ? (((cpSet / 5) | 0) + 1) + ' 層目からやり直す' : '1 層目からやり直す') : cpSet ? cpName(cpSet) + 'やり直す' : UI3 ? '1 戦目からやり直す' : 'ステージの初めからやり直す';
    rows.appendChild(btn('', again, () => {
      drop(L); if (R.ui && R.ui._pauseEnd) R.ui._pauseEnd(); const C = R.combat, Sm = C && C.sim && C.sim(); if (R.run) R.run.clear('redo');   // やり直す＝新しい挑戦（途中の続きは消す）
      const ei = Sm ? Sm.ei : 0, cps = (F && F.checkpoints) || [0]; let t = 0; for (const c of cps) if (c <= ei && c > t) t = c;
      C.setPaused(false); if (S && typeof S.prepare === 'function') S.prepare(t, () => (t ? C.gotoDuel(t) : C.start(1))); else (t ? C.gotoDuel(t) : C.start(1)); }, { snd: 'ui_back' }));
    rows.appendChild(btn('', UI4 ? 'ホーム' : 'ホームへ', () => { if (R.run) R.run.save('pause'); leaveTo(homeUrl(), S && S.next ? S.next() : 1, { here: true }); }, { snd: 'ui_back' }));   // 出ても、この組から続けられる（js/run.js、docs/159）
    rows.appendChild(btn('', '設定', () => openSettings('pause'), { snd: 'ui_move' }));
    if (R.dojo && R.dojo.help) rows.appendChild(btn('', UI4 ? '技' : UI3 ? '操作' : '操作の説明', () => R.dojo.help('pause'), { snd: 'ui_move' }));   // 監査 B-15：止めた人が操作を確かめる（dojo.js、docs/118）
    L._go = resume;
    return show(L, 'pause');
  }

  // ── 二本の指で軽く触れる＝一時停止（誤って押さない：二本目が 0.25 秒以内、どちらも 14px 以内で 0.45 秒以内に離す）。遊びの「はじき」は一本指なので重ならない ──
  //   時刻は指が触れた・離れた時（e.timeStamp）で測る。処理した時（now()）で測ると、重い時に本線が 0.45 秒詰まっただけで、速く離した指も「長押し」と見なされて止まらなかった（2026-12-11、qa_ui の pause がときどき落ちた原因）。
  //   timeStamp が無い・基準が違う（5 秒より離れる）時は now() に戻す。
  { const P = new Map(); let pair = null; const ts = (e) => { const t = e.timeStamp, n = now(); return (t > 0 && Math.abs(n - t) < 5000) ? t : n; };
    const reset = () => { P.clear(); pair = null; };
    window.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') return; P.set(e.pointerId, { x: e.clientX, y: e.clientY, t: ts(e), moved: false });
      if (P.size === 2) { const tv = [...P.values()].map((p) => p.t); pair = Math.abs(tv[0] - tv[1]) < 250 ? { t: ts(e), ok: true } : null; } else if (P.size > 2) pair = null; }, true);
    window.addEventListener('pointermove', (e) => { const p = P.get(e.pointerId); if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 14 && pair) pair.ok = false; }, true);
    const up = (e) => { if (!P.has(e.pointerId)) return; P.delete(e.pointerId); if (P.size === 0) { if (pair && pair.ok && ts(e) - pair.t < 450 && R.ui && R.ui.doPause) R.ui.doPause(); pair = null; } };
    window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', (e) => { P.delete(e.pointerId); if (!P.size) reset(); }, true);
    window.addEventListener('blur', reset); }

  // ───────────────────────── 負け・クリアの後の小さな出口（「ホームへ」）。主の動き（触れて続ける）は ui.js・main.js のまま ─────────────────────────
  let exitEl = null, exitAt = 0, exitOn = false;
  const exitShow = (delay) => { if (!host) return; if (!exitEl) { exitEl = btn('kz-exit', UI4 ? 'ホーム' : 'ホームへ', () => { const S = SG(); leaveTo(homeUrl(), S && S.next ? S.next() : 1, { here: true }); }, { snd: 'ui_back' }); exitEl.addEventListener('pointerdown', (e) => e.stopPropagation()); }
    host.appendChild(exitEl); exitEl.classList.remove('on'); exitAt = now() + delay; exitOn = true; };
  const exitHide = () => { exitOn = false; if (exitEl) { exitEl.classList.remove('on'); setTimeout(() => { if (!exitOn && exitEl) exitEl.remove(); }, 700); } };
  R.bus.on('stage:clear', () => { try { localStorage.removeItem('kazekiri.lose.v1'); } catch (e) { /* */ } exitShow(3600); const S = SG(); if (S && !S.ring && S.defs && (S.last ? (S.n | 0) === S.last() : !S.defs[(S.n | 0) + 1])) return;   /* 最後のステージの後は終幕からホームへ（章の札は出さない。docs/125 §14） */ try { sessionStorage.setItem('kz.card', '1'); } catch (e) { /* 札が出ないだけ */ } });   // 次の景へ読み直した先で章の札を出す（main.js の advance は ?stage=n だけを付ける）
  R.bus.on('duel:start', exitHide); R.bus.on('title', exitHide);
  H.defeatShown = () => exitShow(1600);

  // ───────────────────────── 負けの流れ（docs/100 §5、docs/110 §8 D-1〜D-3）：0.2 倍の落車 → 暗転 0.6 秒 →「敗北」→ 記録の一枚 →「もう一度」 ─────────────────────────
  //   時計は R.time.real（コマ送りの撮影でも同じに写る）。遊びの中の数えは R.bus の 'k' から：弾いた回数（一拍を含む）・一拍の回数・倒した相手（とどめ）・滑った距離（路面の流れ R.roll.v を足した m）。
  //   記録の主役は「どこまで行ったか」（11 戦のうち何戦目）。数は算用数字・横組み・左揃え（Lv・玉鋼と同じ文法）。最高は localStorage に数だけ（ステージごと）
  const LOSE2 = Q.get('lose2') !== '0';   // AU A3（docs/175、RV）：負けた一太刀の巻き戻しと相手の姿。字だけの「敗北」の間を無くし、記録と釦を早く出す。?lose2=0 で前
  const LOSE = LOSE2 ? { at: 0, dark: 0.6, darkDur: 0.3, chi: 99, rec: 0.9, skip: 0.5, skip2: 0.5 } : { at: 0, dark: 1.5, darkDur: 0.6, chi: 2.1, rec: 3.1, skip: 2.0, skip2: 0.6 };   // 秒（負けた瞬間から）。初回は 2 秒目から、2 回目からは 0.6 秒目から、触れれば記録の一枚へ飛ぶ（docs/113 D-4）
  const RUN = { w: 0, p: 0, pf: 0, m: 0, k: 0, live: false, fresh: true, last: 0 };
  const BKEY = 'kazekiri.best.v1';
  const bestAll = () => { try { const o = JSON.parse(localStorage.getItem(BKEY) || 'null'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
  const bestSave = (o) => { try { localStorage.setItem(BKEY, JSON.stringify(o)); } catch (e) { /* 覚えられなくても今回は見える */ } };
  const runReset = () => { RUN.w = 0; RUN.p = 0; RUN.pf = 0; RUN.m = 0; RUN.k = 0; RUN.live = true; RUN.fresh = false; RUN.last = R.time ? R.time.real : 0; };
  R.bus.on('k', (ev) => { if (!ev) return; const t = ev.type;
    if (t === 'fightStart') { if (RUN.fresh || ev.retry || ev.restart || !RUN.live) runReset(); return; }
    if (!RUN.live) return;
    if (t === 'parry') { RUN.w += 1; RUN.p += 1; } else if (t === 'perfect') { RUN.w += 3; RUN.p += 1; RUN.pf += 1; } else if (t === 'finish') RUN.k += 1; else if (t === 'defeat') RUN.live = false; });
  R.bus.on('title', () => { RUN.fresh = true; RUN.live = false; });
  const runTick = () => { const t = R.time ? R.time.real : 0, dt = clamp(t - RUN.last, 0, 0.1); RUN.last = t; const ph = R.state && R.state.phase;
    if (RUN.live && (ph === 'duel' || ph === 'intro') && !(R.state && R.state.paused) && R.roll && isFinite(R.roll.v)) RUN.m += Math.max(0, R.roll.v) * dt; };
  H.run = RUN;
  // 漢数字（十・百・千・万の位の字を入れる）：縦組の題に使う字。数える量には使わない（docs/112 §2.7）
  const kan = (v) => { v = Math.max(0, Math.round(v)); if (!v) return '〇'; const d = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
    const four = (n) => { let s = ''; for (const [u, c] of [[1000, '千'], [100, '百'], [10, '十']]) { const q = (n / u) | 0; if (q) s += (q === 1 ? '' : d[q]) + c; n %= u; } return s + d[n]; };
    return v >= 10000 ? four((v / 10000) | 0) + '万' + four(v % 10000) : four(v); };
  H.kan = kan;
  // 成長の担当の結果（経験値・Lv・玉鋼）をつなぐ場所：R.home.onLose((slot, info) => { … })。記録の一枚を作る時に、主役の数字と内訳の間の空の欄（slot）を渡す。
  //   info＝{ stage, at（何戦目）, of（全部で何戦）, run: { parry, perfect, kills, meters } }。欄に何も入れなければ、何も出ない
  const loseHooks = []; H.onLose = (f) => { if (typeof f === 'function') loseHooks.push(f); };
  // 負けた一太刀の巻き戻し（js/rewind.js の絵）と、負けた相手の姿（AU A3、docs/175）。文字は相手の名だけ。巻き戻しは倒れる直前の約 1.6 秒を半分の速さで繰り返す。
  //   予兆の始まりに相手へ黄の輪、斬られた所に主人公へ赤の輪（飆 end.js と同じ文法）。相手の姿は、斬られたコマ（無ければ最後のコマ）の相手の所を切り抜く
  const BOSSN = { banta: '番太', maneki: '招き', matoi: '纏持ち', muku: '椋', mufu: '無風', deshi: '招きの弟子' };
  function loseRp(box, Sm, F) { if (!box) return; const RW = R.rewind, fr = RW && RW.on ? RW.frames() : [], mk = RW && RW.marks ? RW.marks() : [], [W, Hh] = (RW && RW.size) || [240, 260];
    const f0 = F && Sm ? F[Sm.ei] : null, e = R.enemy, look = f0 && R.stages && R.stages.lookOf ? R.stages.lookOf(f0) : null, kk = e && e.kumi && e.kumi.key;
    const foe = $('div', 'foe'), pt = document.createElement('canvas'); pt.className = 'pt'; pt.width = 96; pt.height = 120; foe.appendChild(pt); const nm = $('div', 'nm', ''); foe.appendChild(nm);
    if (f0 && f0.boss && look && BOSSN[look]) nm.innerHTML = `<b>${BOSSN[look]}</b>`;
    else if (kk) import('./kumi.js').then((m) => { const T = m.TYPES && m.TYPES[kk]; if (T) nm.innerHTML = `<b>${T.name}</b>`; }).catch(() => {});   // 名は小さく 1 行だけ（勢力は出さない＝字を増やさない。統括 2026-12-14）
    if (fr.length) { const cv = document.createElement('canvas'); cv.className = 'rv'; cv.width = W; cv.height = Hh; box.appendChild(cv); box.appendChild(foe); box.classList.add('on');
      const toC = (p) => (p ? [p[0] * W, (p[1] - 0.25) / 0.5 * Hh] : [W / 2, Hh / 2]);
      const hitT = (mk.filter((m) => m.k === 'hit').pop() || {}).t, fh = hitT != null ? fr.reduce((a, f) => (Math.abs(f.t - hitT) < Math.abs(a.t - hitT) ? f : a), fr[0]) : fr[fr.length - 1];
      if (fh && fh.e && fh.c) { const [x, y] = toC(fh.e), cw = 84 * W / 240, ch = 105 * W / 240; pt.getContext('2d').drawImage(fh.c, x - cw / 2, y - ch * 0.42, cw, ch, 0, 0, pt.width, pt.height); }   // 相手の胸を上 4 割に
      const g = cv.getContext('2d'), lastT = fr[fr.length - 1].t; let i = 0, ex = 0, seen = false;   // ex：最後の絵の上で輪だけを進める数（斬られた時は寄せの画で写さないので、斬られの輪は最後の絵の上で割る）
      const fit = () => { const L = box.closest('.kz-lose'), bar = L && L.querySelector('.acts'), rc = box.closest('.rec'); if (!bar || !rc) return;   // 「もう一度」の釦に重ねない：記録の一枚の下端が釦の上 12px を越えたら、巻き戻しの絵を縮める（低い画面・結果の欄が埋まった時）。90px 未満なら絵は出さず相手の欄だけ
        const nat = box.clientWidth * Hh / W, h = cv.getBoundingClientRect().height, over = rc.getBoundingClientRect().bottom - (bar.getBoundingClientRect().top - 12), nh = Math.min(nat, h - over);
        if (Math.abs(nh - h) < 1) return; if (nh < 90) { cv.style.display = 'none'; box.classList.add('only'); return; } cv.style.height = nh.toFixed(0) + 'px'; cv.style.width = (nh * W / Hh).toFixed(0) + 'px'; };
      const step = () => { if (!box.isConnected) { if (seen) return; setTimeout(step, 50); return; } seen = true; const f = fr[i % fr.length], last = (i % fr.length) === fr.length - 1, ft = f.t + (last ? ex * 0.1 : 0); fit(); /* 層が画に付くまで待つ（作った時はまだ付いていない）。外れたら止める */ if (f.c) g.drawImage(f.c, 0, 0);
        for (const m of mk) { const mt = m.k === 'hit' ? Math.min(m.t, lastT) : m.t, d = Math.max(0, ft - mt); if (ft - mt < -0.02 || d > 0.7) continue; const hit = m.k === 'hit', [x, y] = toC(hit ? f.h : f.e), u = W / 240, tall = (hit ? f.hh : f.eh) / 0.5 * Hh, R0 = Math.max(30 * u, 0.6 * (tall || 0));   // 輪の大きさ＝その人の背丈の 1.2 倍（直径）以上
          const a = d < 0.4 ? 1 : 1 - (d - 0.4) / 0.3; g.lineCap = 'round';   // 0.4 秒は濃いまま残す
          if (hit) {   // 斬られ＝割れる輪：6 つの欠けが外へ散り、斜めの一筋（色に頼らない。形と動きで分かる）
            g.strokeStyle = `rgba(255,80,70,${a})`; g.lineWidth = 5 * u; const o = d * R0 * 0.5;
            for (let j = 0; j < 6; j++) { const c = j * Math.PI / 3 + 0.3, cx = x + Math.cos(c) * o, cy = y + Math.sin(c) * o; g.beginPath(); g.arc(cx, cy, R0, c - 0.36, c + 0.36); g.stroke(); }
            const s2 = R0 * 0.9 * Math.min(1, d / 0.12 + 0.3); g.lineWidth = 4 * u; g.beginPath(); g.moveTo(x - s2, y + s2 * 0.6); g.lineTo(x + s2, y - s2 * 0.6); g.stroke(); }
          else {   // 予兆＝広がる輪：切れ目のない輪が二重に外へ広がる（波紋）
            g.strokeStyle = `rgba(255,211,106,${a})`; for (const k of [0, 0.18]) { const dd = d - k; if (dd < 0) continue; g.lineWidth = Math.max(1.5, (4 - dd * 4) * u); g.beginPath(); g.arc(x, y, R0 * (1 + dd * 1.2), 0, Math.PI * 2); g.stroke(); } } }
        g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, Hh - 8, W, 8); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(0, Hh - 8, W * ((i % fr.length) + 1) / fr.length, 4);   // 輪の何処か（文字なし）
        if (last && ex < 5) { ex++; setTimeout(step, 160); return; } ex = 0; i++; setTimeout(step, last ? 300 : 200); };   // 0.1 秒の絵を 0.2 秒ずつ＝半分の速さ。最後の絵で輪を割り切ってから（約 1.1 秒）頭へ
      step(); }
    else if (kk || (f0 && f0.boss)) { box.appendChild(foe); box.classList.add('on', 'only'); }   // 巻き戻しの絵が無い時（倒れうる間が短い・WebGL2 が無い）は相手の姿の欄だけ（姿の絵は空）
  }
  let LS = null, loseCount = 0;   // 今の負けの流れ { L, t0, st, cb, rec, gone }
  const loseNow = () => (R.time ? R.time.real : 0) - (LS ? LS.t0 : 0);
  function lose(cb) {
    if (LS && LS.L.parentNode) LS.L.remove();
    loseCount++;
    const n = curN(), key = String(n), sc = SCENE[n] || SCENE[1], rs = R.state || {}, S = SG();
    const set = rs.set | 0, at = set + 1, ring = n === 'ring', of = ring ? 0 : 11;
    const C = R.combat, F = C && C.FIGHTS, Sm = C && C.sim && C.sim(), ei = Sm ? Sm.ei : 0; let t = 0; for (const c of (F && F.checkpoints) || [0]) if (c <= ei && c > t) t = c;
    if (Sm && Sm.restartTarget && S && S.rlHeal) t = Sm.restartTarget();   // ?rl=heal（docs/134 §7）：ボス戦の負けは 1 回だけボス戦から
    const backSet = F && F[t] ? F[t].set | 0 : 0;   // 「もう一度」で戻る組（combat.js の restartTarget と同じ決め方）
    const cur0 = { at, w: RUN.w, p: RUN.p, pf: RUN.pf, m: Math.round(RUN.m), k: RUN.k }, all = bestAll(), b0 = all[key] && typeof all[key] === 'object' ? all[key] : {};
    const prev = { at: +b0.at || 0, w: +b0.w || 0, p: +b0.p || 0, pf: +b0.pf || 0, m: +b0.m || 0, k: +b0.k || 0 }, has = !!(prev.w || prev.m || prev.k || prev.at);
    all[key] = {}; for (const k of Object.keys(prev)) all[key][k] = Math.max(prev[k], cur0[k]); bestSave(all);
    const L = layer('lose', 'kz-lose in'); L.innerHTML = '<div class="ink"></div><div class="chi"><span class="vt">敗北</span></div>';
    const RPON = LOSE2 && !!(R.rewind && R.rewind.on);   // 巻き戻しの絵があるか（2026-12-15 から既定は切＝?rew=1 の時だけ）。無い時は記録だけの前の並び（空きや枠を残さない）
    const rec = $('div', RPON ? 'rec rp2' : 'rec');   // rp2：上の半分に負けた一太刀の巻き戻し（loseRp）、記録（何戦目・刻み）はその下に詰める
    const row = (lb, v, unit, pv) => `<div class="r"><span class="lb">${lb}</span><span class="v"><b class="num">${fmt(v)}</b>${unit}</span><span class="pv">${has && pv != null ? `最高 <b class="num">${fmt(Math.max(pv, v))}</b>` : ''}</span></div>`;
    rec.innerHTML = (RPON ? '<div class="rp"></div>' : '') + `<div class="where"><span class="n">${stageName(n)}</span><span class="t">${ring ? '' : sc.t}</span></div>`
      + `<div class="hero${prev.at && at > prev.at ? ' new' : ''}">${R.icons && R.icons.on ? R.icons.tag('fight') : ''}<b>${at}</b><span class="u">${R.icons && R.icons.on ? (ring ? '' : '/ 11') : ring ? '戦目' : '/ 11 戦目'}</span></div>`
      + (ring && UI4 ? (S && S.ringReach && S.ringReach() ? `<div class="prog"><span class="pn">最高 <b class="num">${S.ringReach()}</b> 戦目</span></div>` : '') : ring ? `<div class="prog"><span class="pn"><b class="num">${((set / 5) | 0) + 1}</b> 層目${S && S.ringBest() ? `　最高${UI3 ? '' : ' 到達'} <b class="num">${S.ringBest()}</b> 層` : ''}</span></div>`
        : `<div class="prog">${ticks(at, cpsShown(n), -1)}<span class="pn">${UI3 ? (prev.at ? `最高 <b class="num">${Math.max(prev.at, at)}</b> 戦目` : '') : `${set >= 10 ? 'ボス戦で負けました' : `ボスまであと <b class="num">${11 - at}</b> 戦`}${prev.at ? `　最高 <b class="num">${Math.max(prev.at, at)}</b> 戦目` : ''}`}</span></div>`)
      + '<div class="slot" data-slot="result" data-meta-slot></div>'   // data-meta-slot：meta.js が結果（経験値・Lv・玉鋼）をこの欄の中へ置く
      + (UI3 ? '' : `<div class="tbl">${row('弾いた回数', cur0.p, ' 回', prev.p)}${row('うち、一拍', cur0.pf, ' 回', prev.pf)}${row('倒した相手', cur0.k, ' 人', prev.k)}${row('滑った距離', cur0.m, ' m', prev.m)}</div>`);   // 数の表は出さない（統括の判断、docs/129）
    L.appendChild(rec); if (RPON) loseRp(rec.querySelector('.rp'), Sm, F);
    const bar = $('div', 'acts');
    const again = btn('again', `<span>もう一度</span><i class="wind" aria-hidden="true"></i><small>${ring ? (UI4 ? (backSet + 1) + ' 戦目から' : (((backSet / 5) | 0) + 1) + ' 層目から') : backSet ? cpName(backSet) : '1 戦目から'}</small>`, () => loseRetry(), { h: 'heavy', snd: false });
    bar.appendChild(again);
    // 続きの品（js/cont.js、docs/134）：持っていて、この挑戦でまだ使っていなければ、副の操作で 1 つ。負けたその戦いから、体力を満たしてすぐ続ける。主は「もう一度」（1 戦目から）のまま
    { const CT = R.cont, k = CT && CT.n ? CT.n() : 0; if (k > 0 && C && C.canCont && C.canCont()) { const cb2 = btn('cont', `${CT.icon}<span>${UI4 ? '復活する' : '続ける'}</span><b class="num">×${CT.count ? CT.count() : k}</b>`, () => loseCont(), { h: 'heavy', snd: false }); cb2.setAttribute('aria-label', UI4 ? '復活の札を 1 枚使い、この戦いから再開します。残り ' + (CT.free ? '無制限' : k + ' 枚') : '続きの品を 1 つ使って、この戦いから続ける。残り ' + (CT.free ? '無制限' : k)); bar.appendChild(cb2); } }
    // 導き（docs/125 §15）：同じ所（ステージと組）で 2 回続けて負けたら、副に「修練」を出す（弾けていなければ弾きの、弾けていれば斬りの手本へ直に）。主は「もう一度」のまま
    { let lc = null; try { lc = JSON.parse(localStorage.getItem('kazekiri.lose.v1') || 'null'); } catch (e) { lc = null; } const here = key + ':' + at; lc = lc && lc.k === here ? { k: here, c: (lc.c | 0) + 1 } : { k: here, c: 1 }; try { localStorage.setItem('kazekiri.lose.v1', JSON.stringify(lc)); } catch (e) { /* */ }
      if (lc.c >= 2 && !ring && R.dojo) { const id = cur0.p ? 'kiri' : 'hajiki', u = new URLSearchParams(); u.set('stage', '1'); u.set('dojo', id); u.set('dm', 'watch'); u.set('autostart', '1'); for (const k2 of ['q', 'dpr', 'stats', 'seed']) if (Q.has(k2)) u.set(k2, Q.get(k2));   /* seed も引き継ぐ（dojo.js の urlDojo と同じ、docs/154 §30） */
        bar.appendChild(btn('home dojo', UI4 ? '練習' : '修練', () => leaveTo(location.pathname + '?' + u.toString(), 1), { snd: 'ui_move' })); } }
    bar.appendChild(btn('home', UI4 ? 'ホーム' : 'ホームへ', () => { leaveTo(homeUrl(), S && S.next ? S.next() : 1, { here: true }); }, { snd: 'ui_back' }));
    L.appendChild(bar);
    LS = { L, t0: R.time ? R.time.real : 0, st: 0, cb, rec, bar, chi: L.querySelector('.chi'), ink: L.querySelector('.ink'), skipAt: -1, gone: false, cur: cur0, prev, skip: loseCount > 1 ? LOSE.skip2 : LOSE.skip };
    const info = { stage: n, at, of, run: { parry: cur0.p, perfect: cur0.pf, kills: cur0.k, meters: cur0.m } }, slot = rec.querySelector('.slot');
    for (const f of loseHooks) { try { f(slot, info); } catch (e) { console.error('[home.onLose]', e); } }
    R.bus.emit('lose:rec', info);
    L.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); if (loseNow() < loseRecT()) loseGo(); });   // 記録の前：触れたら記録へ飛ぶ。記録が出たら「もう一度」を押す（画面のどこでも、ではない＝読んでいる間に始まらない）
    L._go = loseGo;
    host.appendChild(L); cur = L; curKind = 'lose';   // 一時停止などの層は今は無い（負けの間は休止の印を出さない＝ui.js）
    loseDraw();
    return L;
  }
  const loseRecT = () => (LS && LS.skipAt >= 0 ? Math.min(LS.skipAt, LOSE.rec) : LOSE.rec);
  // 「もう一度」：区切りの戦いへ（combat.js の retry、救済なし）
  function loseCont() { if (!LS || LS.gone) return false; const C = R.combat; if (!(C && C.canCont && C.canCont() && R.cont && R.cont.n() > 0)) return false; LS.gone = true; sfx('ui_ok'); haptic('heavy'); const cb = LS.cb; LS.cb = null; if (cb && cb.onRetry) cb.onRetry(true); return true; }
  H.loseCont = loseCont;   // 検査の道具（tools/qa_*.js）も使う
  function loseRetry() { if (!LS || LS.gone) return false; LS.gone = true; sfx('ui_ok'); haptic('heavy'); const cb = LS.cb; LS.cb = null; if (cb && cb.onRetry) cb.onRetry(); return true; }
  // 進める（キー・検査の道具・自動で遊ぶ道具が使う口）：記録の前なら記録へ飛ぶ。記録が見えて 0.4 秒からは「もう一度」と同じ
  function loseGo() { if (!LS || LS.gone) return false; const t = loseNow();
    if (t < LS.skip) return false;
    const recT = loseRecT();
    if (t < recT) { LS.skipAt = t; sfx('ui_move'); haptic(); loseDraw(); return true; }
    if (t < recT + 0.4) return false;
    return loseRetry(); }
  // 毎コマ（UI.update → H.frame）：暗転・「敗北」・記録の濃さを時計で決める
  function loseDraw() { if (!LS) return; const t = loseNow(), sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    if (LS.out != null) { const k = 1 - clamp(((R.time ? R.time.real : 0) - LS.out) / 0.35, 0, 1); LS.L.style.opacity = k.toFixed(3); if (k <= 0) { LS.L.remove(); if (cur === LS.L) { cur = null; curKind = ''; } LS = null; } return; }
    const recT = loseRecT(), fast = LS.skipAt >= 0 && LS.skipAt < LOSE.rec;
    const dk = Math.max(sm((t - LOSE.dark) / LOSE.darkDur), fast ? sm((t - recT + 0.05) / 0.25) : 0), chiIn = sm((t - LOSE.chi) / 0.45), recIn = sm((t - recT) / (fast ? 0.25 : 0.45)), chiOut = sm((t - recT) / (fast ? 0.15 : 0.35));
    LS.ink.style.opacity = (dk * (1 - 0.1 * recIn)).toFixed(3);   // 記録の一枚では、負けた場所の景色をわずかに透かす（docs/112 §3.8：幕で全部隠さない）
    LS.chi.style.opacity = (chiIn * (1 - chiOut)).toFixed(3); LS.chi.style.transform = `translateY(${(1 - chiIn) * -6 + chiOut * -10}px)`;
    LS.rec.style.opacity = recIn.toFixed(3); LS.rec.style.transform = `translateX(${(1 - recIn) * -8}px)`;
    const bIn = sm((t - recT - 0.25) / 0.4); LS.bar.style.opacity = bIn.toFixed(3); LS.bar.style.pointerEvents = bIn > 0.5 ? 'auto' : 'none'; }
  const loseOut = () => { if (LS && LS.out == null) { LS.out = R.time ? R.time.real : 0; exitHide(); } };
  R.bus.on('duel:start', loseOut); R.bus.on('title', () => { if (LS) { LS.L.remove(); if (cur === LS.L) { cur = null; curKind = ''; } LS = null; } });
  H.lose = lose; H.loseState = () => (LS ? { t: +loseNow().toFixed(2), skip: LS.skipAt, gone: LS.gone, cur: LS.cur, prev: LS.prev } : null);
  { const f0 = H.frame; H.frame = () => { f0(); runTick(); loseDraw(); }; }

  // ───────────────────────── 墨の点（docs/100 §6.3：軽い HUD）─────────────────────────
  //   画の上端に 10 個の小さな墨の点＋主の点（大きめ）。済んだ組は墨が濃く、今の組は紅の一点。**セットの切れ目（勝った直後〜次の相手が構えるまで）にだけ約 2 秒出て、消える**。
  //   戦いの最中（相手が打ってくる間）・一時停止・負けの流れでは出さない。文字は無い（docs/01「言葉を出さない」の例外は記号だけ）。時計は R.time.real（コマ送りの撮影でも同じに写る）
  const rt = () => (R.time ? R.time.real : 0);
  const DOTS2 = (() => { try { return new URLSearchParams(location.search).get('dots2') === '1'; } catch (e) { return false; } })();   // 飆の点が 12 を越える時に 2 段に折る案（オーナーが見比べる用、docs/132 §33）
  const DOT = { el: null, dots: [], at: -9, done: 0, of: 11, fresh: -1, hold: 2.0 };
  const dotsShow = (done, of, fresh, delay) => { if (!host) return; of = Math.max(2, Math.min(24, of | 0 || 11)); done = clamp(done | 0, 0, of);
    if (!DOT.el || DOT.of !== of) { if (DOT.el) DOT.el.remove(); DOT.el = $('div', 'kz-dots' + (of > 12 ? ' many' + (DOTS2 ? ' two' : '') : '')); DOT.el.setAttribute('aria-hidden', 'true');   /* many：飆など点が多い時（左上の Lv に重なった。docs/132 §31） */ DOT.dots = [];
      for (let i = 0; i < of; i++) { const d = $('i', i === of - 1 ? 'boss' : ''); DOT.el.appendChild(d); DOT.dots.push(d); } }
    if (!DOT.el.parentNode) host.appendChild(DOT.el);
    DOT.of = of; DOT.done = done; DOT.fresh = fresh; DOT.at = rt() + (delay || 0); DOT.dots.forEach((d, i) => { d.className = (i === of - 1 ? 'boss ' : '') + (i < done ? 'ink' : i === done ? 'now' : ''); }); dotsDraw(); };
  const dotsDraw = () => { if (!DOT.el) return; const t = rt() - DOT.at, sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, st = R.state || {}, en = st.enemy;
    const fight = !!(en && /^(attack|stalk|retreat|staggered|open|broken)$/.test(en.st || '')) && st.phase === 'duel', stop = st.paused || curKind === 'lose' || curKind === 'pause';
    if (t > -0.01 && t < DOT.hold + 0.5 && (fight || stop) && !DOT.cut) DOT.cut = rt();   // 打ち合いが始まった・止めた：すぐ引く
    const out = DOT.cut ? sm((rt() - DOT.cut) / 0.2) : sm((t - DOT.hold) / 0.45), a = t < 0 ? 0 : sm(t / 0.35) * (1 - out);
    DOT.el.style.opacity = a.toFixed(3); DOT.el.style.transform = `translateY(${((1 - sm(t / 0.5)) * -4).toFixed(1)}px)`;
    DOT.dots.forEach((d, i) => { let k = 1, sc = 1;
      if (i === DOT.fresh) { const u = sm((t - 0.2) / 0.5); k = 0.35 + 0.65 * u; sc = 1.9 - 0.9 * u; }   // 今倒した組の点：墨が落ちて沁みる
      if (i === DOT.done) { const u = sm((t - (DOT.fresh >= 0 ? 0.6 : 0.15)) / 0.35); k = u; sc = 0.6 + 0.4 * u; }   // 次の組の紅は、墨のあとに灯る
      d.style.opacity = k.toFixed(3); d.style.transform = sc === 1 ? '' : `scale(${sc.toFixed(3)})`; });
    if (a <= 0 && (t > DOT.hold + 0.5 || DOT.cut)) { DOT.el.remove(); DOT.cut = 0; DOT.at = -99; } };
  R.bus.on('set:clear', (d) => { if (!d || !Number.isFinite(+d.set) || d.boss) return; DOT.cut = 0; dotsShow(+d.set + 1, +d.of || 11, +d.set, 0.7); });   // とどめの止めが明けてから（主を倒した時はステージの終わりの画なので出さない）
  R.bus.on('duel:start', (d) => { if (!d || !(SG() && SG().current) || !(d.n === 0 || d.restart || d.retry) || d.foe) return; const rs = R.state || {}; DOT.cut = 0; dotsShow(+d.set || 0, rs.sets || 11, -1, 0.3); });   // ステージの始め・区切りからのやり直し：どこから始まるか
  R.bus.on('title', () => { if (DOT.el) { DOT.el.remove(); DOT.at = -99; } });
  { const f0 = H.frame; H.frame = () => { f0(); dotsDraw(); }; }
  H.dots = DOT;

  // ───────────────────────── 縦に持つ案内 ─────────────────────────
  const rotInit = () => { if (document.querySelector('.kz-rot')) return; const r = $('div', 'kz-rot', '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="22" y="8" width="20" height="48" rx="4"/><path d="M29 51h6"/></svg><p>' + (UI4 ? '縦に持ってください' : '縦に持って、続きへ') + '</p>'); r.setAttribute('role', 'status'); document.body.appendChild(r); };

  // ───────────────────────── 口（ui.js から） ─────────────────────────
  H.init = (h) => { host = h; rotInit(); };
  let cardDone = false;
  { let f = false; try { f = sessionStorage.getItem('kz.card') === '1'; sessionStorage.removeItem('kz.card'); } catch (e) { /* */ } if (f && /[?&]stage=/.test(location.search) && !Q.has('card')) Q.set('card', '1'); }   // 印は ?stage= の付いた読み直し先（次のステージ）だけで使う。ホームの URL（stage 無し。stages.js が Q に stage を足す）では使わない＝クリアの後の「ホーム」で章の札が出ていた（docs/156 §2）
  // 初めての人（docs/125 §15 案 B）：ホームを開いた印が無く、どのステージもクリアしていなければ、起動の一枚目の後はホームではなく章の札から（起動から戦いまで、選ぶ物が 0）
  const homeOk = () => { if (Q.has('dojolist') || Q.has('dojo') || Q.has('ring') || Q.has('allent')) return true; try { if (localStorage.getItem(HKEY) === '1') return true; } catch (e) { return true; } const S = SG(); return !S || Object.keys(S.progress.cleared).length > 0; };
  if (!homeOk() && SG() && SG().n === 1 && !Q.has('card')) { Q.set('card', '1'); H.firstRun = true; }
  H.title = (cb) => {
    if (Q.has('ending') && Q.get('stage') === '5') {   // 設定の「終幕を見る」の読み直し先（docs/125 §16）：ホームも章の札も出さず、起動の一枚目が退く時に終幕（3D）を流し、終えたらホームへ。戦いは始めない＝進み・玉鋼・経験値・記録は変わらない
      const go = () => { const s5 = R.s5; if (s5 && s5.playEnding) s5.playEnding(() => leaveTo(homeUrl()), { skip: true, replay: true }); else leaveTo(homeUrl()); };
      if (SP.done) go(); else H._afterSplash = go; return layer('ending', 'kz-endrep');
    }
    const L =(Q.has('card') && !cardDone) ? (cardDone = true, card(cb)) : (homeEl = home(cb));
    if (!SP.done) { L.classList.remove('in'); const f = () => requestAnimationFrame(() => L.classList.add('in')); H._afterSplash = f; }   // 起動の一枚目が退く時に、題名の下へ操作が入る
    return L;
  };
  H.pause = pause;
  R.bus.on('pause', (d) => { if (d && !d.on && cur && cur.dataset.kind === 'pause') drop(cur); });   // キー（Esc・p）で戻った時も幕を下ろす
  H.closeAll = () => { if (cur) drop(cur, true); homeEl = null; };
  H.go = () => { if (cur && cur._go) { return cur._go() !== false; } return false; };
  H.back = () => { if (cur && cur._back) { cur._back(); return true; } return false; };
  H.waiting = () => (curKind === 'home' || curKind === 'card' ? 'title' : curKind);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && cur && cur._back) { e.stopPropagation(); cur._back(); } }, true);
})();
