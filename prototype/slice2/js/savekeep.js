// savekeep.js：保存の鍵ごとの「読めて検めに通った最後の値」の控え（QA Q5、docs/154 §6.3・docs/155）。
//   前：保存（進み・成長・刀）が 1 つでも読めない形だと、何も言わずに初めの値（Lv 1・玉鋼 0・無銘だけ）に戻り、次の書きで壊れた保存は消えた。
//   今：keepRead(鍵, 検め) で読む。(1) 読めて検めに通れば、その値を返し、控え（鍵 + '.ok'）も同じ値にする。
//       (2) 読めない・検めに通らない時は、壊れた生の文字を 鍵 + '.bad' に写し、控えが読めて検めに通れば、控えを本体へ戻して返す。
//       (3) 控えも無い・壊れている時だけ null（呼ぶ側が初めの値にする）。(2)(3) は記録 'kazekiri.recover.log'（最新 20 件）と R.bus 'save:recover' に残す。画面に文字は出さない。
//   keepWrite(鍵, 文字)：本体と控えの両方へ書く。書く値は遊びの中の検め済みの状態から作った物なので、控えを壊れた値で上書きしない。
//   ?fresh（初めから）の時は呼ばれない（呼ぶ側のまま）。window.KZKEEP がまだ無い時（古い index.html）は、呼ぶ側は前の読み方のまま
(() => {
'use strict';
const LOG = 'kazekiri.recover.log', ls = () => { try { return window.localStorage; } catch (e) { return null; } };
const parse = (raw) => { if (typeof raw !== 'string' || !raw) return null; try { return JSON.parse(raw); } catch (e) { return null; } };
function note(key, how, why) {
  const L = ls(), ent = { t: Date.now(), key, how, why };
  try { const a = parse(L && L.getItem(LOG)); const arr = Array.isArray(a) ? a : []; arr.push(ent); while (arr.length > 20) arr.shift(); L.setItem(LOG, JSON.stringify(arr)); } catch (e) { /* 記録できなくても進む */ }
  try { console.info('[savekeep] ' + key + '：' + (how === 'ok' ? '読めない保存を、最後に読めた控えから戻した' : '読めない保存。控えも無いので初めから') + '（' + why + '）'); } catch (e) { /* */ }
  try { const R = window.RIDE; if (R && R.bus) R.bus.emit('save:recover', ent); } catch (e) { /* */ }
}
// ok(o)：読めた値を検める。通れば真
function keepRead(key, ok) {
  const L = ls(); if (!L) return null; let raw = null; try { raw = L.getItem(key); } catch (e) { return null; }
  if (raw == null || raw === '') return null;   // 保存が無い＝初めて（控えから戻さない。消す操作の後もここ）
  const o = parse(raw);
  if (o != null && ok(o)) { try { if (L.getItem(key + '.ok') !== raw) L.setItem(key + '.ok', raw); } catch (e) { /* */ } return o; }
  const why = o == null ? '読めない' : '検めに通らない';
  try { L.setItem(key + '.bad', String(raw).slice(0, 4000)); } catch (e) { /* 写しを残せなくても進む */ }
  let bk = null; try { bk = L.getItem(key + '.ok'); } catch (e) { bk = null; }
  const b = parse(bk);
  if (b != null && ok(b)) { try { L.setItem(key, bk); } catch (e) { /* */ } note(key, 'ok', why); return b; }
  note(key, 'fresh', why); return null;
}
function keepWrite(key, s) { const L = ls(); if (!L) return false; L.setItem(key, s); try { L.setItem(key + '.ok', s); } catch (e) { /* 控えを書けなくても本体は書けた */ } return true; }
// 消す操作（進行を消す・成長の初め直し）：控えも一緒に消す（消した後に控えから戻らない）
function keepRemove(key) { const L = ls(); if (!L) return; try { L.removeItem(key); L.removeItem(key + '.ok'); } catch (e) { /* */ } }
window.KZKEEP = { read: keepRead, write: keepWrite, remove: keepRemove, LOG };   // 古典の script（stages.js・meta.js・swords.js が読む。index.html で stages.js の前）
})();
