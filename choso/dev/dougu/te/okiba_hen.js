// 読み込みの届く順を、起動ごとに乱す（HEN に渡す）。置き場が届く順に頼っていれば、二回の起動で違う所に立つ
(() => { const f = window.fetch; window.fetch = async (...a) => { const r = await f(...a); await new Promise(o => setTimeout(o, Math.random() ** 2 * 350)); return r; }; const W = window.Worker; window.Worker = class extends W { set onmessage(h) { super.onmessage = e => setTimeout(() => h.call(this, e), Math.random() ** 2 * 250); } }; })();
