// audio.js：音楽と効果音（全部コードで合成）。担当D。docs/59 の契約。ここは何もしない土台。
(() => { const R = window.RIDE, A = R.audio; A.unlock = A.unlock || (() => {}); A.setMood = A.setMood || (() => {}); A.sfx = A.sfx || (() => {}); A.setVolume = A.setVolume || (() => {}); })();
