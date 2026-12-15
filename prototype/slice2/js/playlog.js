// playlog.js（docs/161 §15 (D)、担当 EB、統括の決め 2026-12-14）：遊ぶ人の読みの記録。bot の腕の仮定（反応の秒・押す時刻の揺れ・読み違い）を、人の遊びで合わせるための材料。
//   記録するのは戦いの出来事だけ（予兆の長さ・弾きのずれ・斬られた手段・欲張りの返し・偽の崩れ・一拍の取りこぼし）。名前や端末の情報は持たない。
//   保存：この端末の localStorage 'kazekiri.playlog.v1' だけ（外へは送らない）。最大 6000 件で古い物から捨てる。
//   ?playlog=0 で記録しない。?playlog=show で記録を JSON の窓に出す（写して渡す用）。R.playlog.export()・clear() もある。
//   クラシックのスクリプト：combat.js の後に読む（R.bus の 'k'＝模擬の出来事を聞くだけ。遊びには触れない）。
(() => {
  'use strict';
  const R = window.RIDE = window.RIDE || {}, Q = R.query || new URLSearchParams(location.search);
  const KEY = 'kazekiri.playlog.v1', MAX = 6000, ON = Q.get('playlog') !== '0';
  const KEEP = { tell: 1, parry: 1, perfect: 1, block: 1, hit: 1, dodge: 1, mikiri: 1, deflected: 1, greed: 1, fakeGap: 1, fakeRead: 1, ichiMiss: 1, pairTell: 1, henka: 1, finish: 1, defeat: 1 };
  let buf = null, dirty = false;
  const load = () => { if (buf) return buf; try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); buf = v && Array.isArray(v.ev) ? v : { v: 1, ev: [] }; } catch (e) { buf = { v: 1, ev: [] }; } return buf; };
  const save = () => { if (!dirty) return; dirty = false; try { localStorage.setItem(KEY, JSON.stringify(buf)); } catch (e) { /* 保存できなくても遊びは続く */ } };
  const num = (v) => (typeof v === 'number' && isFinite(v) ? +v.toFixed(3) : undefined);
  const rec = (ev) => {
    if (!ON || !ev || !KEEP[ev.type]) return;
    const S = R.combat && R.combat.sim ? R.combat.sim() : null, st = R.state || {};
    const r = { k: ev.type, t: S ? num(S.rt) : undefined, st: st.stage || undefined, ei: S ? S.ei : undefined };
    for (const f of ['off', 'dur', 'vis', 'name', 'why', 'cause', 'henka', 'ichi', 'pair', 'chain']) if (ev[f] !== undefined && ev[f] !== '' && ev[f] !== false) r[f] = typeof ev[f] === 'number' ? num(ev[f]) : ev[f];
    const b = load(); b.ev.push(r); if (b.ev.length > MAX) b.ev.splice(0, b.ev.length - MAX); dirty = true;
  };
  if (R.bus && R.bus.on) R.bus.on('k', rec);
  setInterval(save, 5000); addEventListener('pagehide', save);
  const show = () => { const t = document.createElement('textarea'), bt = document.createElement('button'); t.value = JSON.stringify(load()); t.readOnly = true;
    t.style.cssText = 'position:fixed;inset:12% 4% 6%;z-index:99999;font:11px monospace;background:#111;color:#eee;padding:8px';
    const sel = () => { t.focus(); t.setSelectionRange(0, t.value.length); }; t.onclick = sel;   /* iOS は select() だけでは選ばれない */
    bt.textContent = '記録を写す（' + load().ev.length + ' 件）'; bt.style.cssText = 'position:fixed;top:4%;left:4%;right:4%;z-index:99999;font:16px sans-serif;padding:10px;background:#f0e0b0;color:#111;border:0;border-radius:8px';
    bt.onclick = () => { sel(); const ok = () => { bt.textContent = '写しました。貼り付けて渡してください'; }; try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t.value).then(ok, () => { document.execCommand('copy'); ok(); }); else { document.execCommand('copy'); ok(); } } catch (e) { /* 選んだ状態のまま：長押しで写せる */ } };
    document.body.appendChild(t); document.body.appendChild(bt); };
  R.playlog = { export: () => JSON.stringify(load()), clear: () => { buf = { v: 1, ev: [] }; dirty = true; save(); }, size: () => load().ev.length, show };
  if (Q.get('playlog') === 'show') addEventListener('load', () => setTimeout(show, 500));
})();
