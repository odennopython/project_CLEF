// hero.js（P5、docs/130 §3）：主人公の画面。ホームの左上の Lv（と主人公の姿）に触れて開く。?ui4=0 で無し（前と同じく Lv は飾り）
//   見せる物：主人公の姿（組み立ての時に焼いた assets/hero/nagi.webp、tools/p5_hero_bake.js）・Lv と経験値の線・体力・威力（攻撃力）・装備の刀（刃の絵と段の色・名・研ぎ・能力）。
//   数の出どころ（コードの事実。勝手に作らない）：
//     威力＝刀の威力 R.swords.power(id)（研ぎ込み。相手の構えを崩す量に掛かる倍率。combat.js の SWm().pow）。Lv は威力に効かない
//     体力＝Lv の倍率 R.meta.stats().life ×100（受ける傷を割る。combat.js の metaK('life')。構え（崩されにくさ）も同じ倍率なので出さない）
//   説明の文は書かない。刀を替えるのは刀の札に触れて刀の一覧へ（R.forge.openSwords）
(() => {
  'use strict';
  const R = window.RIDE, Q = R.query || new URLSearchParams(location.search);
  const UI4 = Q.get('ui4') !== '0';
  if (!UI4) return;
  const fmt = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  function open(from) {
    const H = R.home, M = R.meta, W = R.swords; if (!H || !H.sheet || !M) return null;
    const K = H.kit, $ = K.$;
    const { L, body } = H.sheet('hero', 'kz-hero', 'ナギ', from || 'home', { back: '戻る' });
    const lv = M.lv(), rate = M.xpRate ? M.xpRate() : 0, life = Math.round(M.stats().life * 100);
    const eq = W && W.equipped ? W.equipped() : null, togi = eq ? W.togi(eq.id) : 0, pow = eq ? W.power(eq.id) : 1, tier = eq && W.TIERS ? W.TIERS[eq.tier] : null;
    const ab = eq && W.AB ? W.AB[eq.ab] : null, abv = eq ? (W.abShort(eq.id) || '').replace(ab ? ab.name : '', '').trim() : '';
    body.innerHTML = `<div class="fig"><img src="assets/hero/nagi.webp" alt="" decoding="async"></div>
      <div class="nums">
        <div class="n lv"><span class="k">Lv</span><b class="num">${lv}</b><i class="g"><i style="transform:scaleX(${Math.max(0, Math.min(1, rate)).toFixed(3)})"></i></i></div>
        <div class="n hp"><span class="k">体力</span><b class="num">${fmt(life)}</b><i class="g from"><i style="transform:scaleX(${Math.max(0.02, Math.min(1, (life - 100) / 60)).toFixed(3)})"></i></i></div>
        <div class="n pw"><span class="k">威力</span><b class="num">×${pow.toFixed(2)}</b></div>
      </div>`;
    if (eq) { const card = K.btn('swd t' + eq.tier, '', () => { if (R.forge && R.forge.openSwords) R.forge.openSwords(); }, { snd: 'ui_move' });
      const cv = document.createElement('canvas'), dpr = Math.min(3, window.devicePixelRatio || 1), CW = 330, CH = 64; cv.width = CW * dpr; cv.height = CH * dpr; cv.style.width = CW + 'px'; cv.style.height = CH + 'px';
      const x = cv.getContext('2d'); x.scale(dpr, dpr); try { W.drawSword(x, eq, CW * 0.7, CH * 0.5, 210, { drawn: 0.42, glow: 0, glint: 0.5 }); } catch (e) { /* 絵が無くても札は出す */ }
      card.appendChild(cv);
      card.appendChild($('div', 'tx', `<span class="tier">${tier ? tier.name : ''}</span><span class="nm">${eq.name}</span>${togi ? `<span class="tg">研ぎ ＋${togi}</span>` : ''}${ab ? `<span class="ab">${ab.name}<b>${abv}</b></span>` : ''}`));
      card.setAttribute('aria-label', eq.name); body.appendChild(card); }
    return L;
  }
  // ホームの主人公に触れても開く：主人公が立つ辺り（ホームの画の左下寄り）に、見えない押せる所を置く（遊びの 3D の上の層なので、絵には触らない）
  const addHit = () => { const L = document.querySelector('.kz-home'); if (!L || L.querySelector('.hero-hit')) return; const H = R.home; if (!H || !H.kit) return;
    const b = H.kit.btn('hero-hit', '', () => open('home'), { snd: 'ui_move' }); b.setAttribute('aria-label', '主人公'); L.appendChild(b); };
  if (R.bus) R.bus.on('title', () => setTimeout(addHit, 0));
  const iv = setInterval(() => { addHit(); if (document.querySelector('.kz-home .hero-hit')) clearInterval(iv); }, 500); setTimeout(() => clearInterval(iv), 20000);
  R.heroScreen = { open };   // R.hero は main.js の主人公の人物（3D）なので、別の名
})();
