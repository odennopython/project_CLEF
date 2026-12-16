// core.js：全モジュール共通の土台（名前空間・イベント・時間・道具）。docs/59 の契約を参照。
window.RIDE = window.RIDE || {};
(() => {
  const R = window.RIDE, subs = {};
  R.query = new URLSearchParams(location.search);
  // 場面の切り替えを継ぎ目なく（P2、docs/128）：?seam=0 で前の切り替え（払い・暗転の板・空色の板）へ戻す。読み直しの先へも持ち越す（このタブの間）
  // 既定は使わない（オーナー 2026-12-16「単純に重いしイライラするからやめてほしい」、docs/01・docs/178）：場面の切り替えは単純で速い暗転。?seam=1 で継ぎ目なくへ戻す（比べる用）。
  //   保存（sessionStorage の kz.seam、鍵名は同じ）は新しい値 'on2'／'off2' だけを読む＝既定を変える前の '1'／'0' で戻らない
  R.seamOn = (() => { try { const q = R.query.get('seam'); if (q === '0' || q === '1') sessionStorage.setItem('kz.seam', q === '1' ? 'on2' : 'off2'); return q === '1' || (q !== '0' && sessionStorage.getItem('kz.seam') === 'on2'); } catch (e) { return R.query.get('seam') === '1'; } })();
  R.bus = {
    on(e, f) { (subs[e] = subs[e] || []).push(f); return f; },
    off(e, f) { subs[e] = (subs[e] || []).filter((x) => x !== f); },
    emit(e, d) { (subs[e] || []).slice().forEach((f) => { try { f(d); } catch (err) { console.error('[bus ' + e + ']', err); } }); },
  };
  // 時間：t=ゲーム時間（ヒットストップ中は止まる）、real=実時間。dt／rdt はそのコマの経過（秒）
  R.time = { t: 0, real: 0, dt: 0, rdt: 0, scale: 1, hold: 1 / 12 };
  R.cfg = { speed: 14, debug: R.query.has('debug'), shakeK: R.query.has('shake') && isFinite(+R.query.get('shake')) ? +R.query.get('shake') : 1 };   // shakeK：揺れの強さ（docs/101 §9。?dev のつまみ）
  // ゲームの状態（combat.js が更新、ui.js・main.js が読む）
  R.state = { phase: 'boot', stage: 1, duel: 0, duels: 3, score: 0, combo: 0, maxCombo: 0, perfects: 0, hero: { hp: 100, maxHp: 100 }, enemy: null, paused: false };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
  R.util = {
    clamp, lerp, smooth: (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); },
    rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); },
    ease: { outCubic: (t) => 1 - Math.pow(1 - t, 3), inCubic: (t) => t * t * t, inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), outBack: (t) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }, outExpo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)) },
  };
  // 残っている非同期の用意の数（TR、docs/156 §18）：実時間で進む用意（相手の組み立て・見た目の絵の描き直し＝読み込み・Worker・絵の解き）を R.pend(promise, 名) で数える。
  //   検査の道具（tools/qa_lib.js）は R.det（window.KZ_DET か ?det=1）の時、毎コマ R.pending が 0 になるまで次のコマへ進まない＝用意が明けるコマが機械の速さで変わらない。
  //   遊びの動きは変えない（数えるだけ）。R.det の時だけ、組み立てを 1 コマの予算（budget.js）で切らない（コマで進む部分を残さない）
  R.det = (() => { try { return window.KZ_DET === 1 || R.query.get('det') === '1'; } catch (e) { return false; } })();
  R.pending = 0; R.pendBy = {};
  R.pend = (p, tag = '?') => { if (!p || typeof p.then !== 'function') return p; R.pending++; R.pendBy[tag] = (R.pendBy[tag] || 0) + 1; const done = () => { R.pending--; R.pendBy[tag]--; }; p.then(done, done); return p; };
  // 空のモジュール（各担当が上書きする）。未実装でも起動できるようにする
  ['gfx', 'world', 'char', 'combat', 'ui', 'audio'].forEach((n) => { R[n] = R[n] || {}; });
})();
