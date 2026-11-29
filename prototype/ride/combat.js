// combat.js：戦闘（敵の予兆・入力判定・体幹・とどめ・進行）。担当C。docs/59 の契約。ここは最小の土台（敵が横に並ぶだけ）。
(() => {
  const R = window.RIDE, Cm = R.combat, G = R.gfx;
  Cm.init = () => {};
  Cm.start = (stage) => {
    R.hero = R.char.createHero(); R.enemy = R.char.createEnemy('grunt'); G.scene.add(R.hero.root); G.scene.add(R.enemy.root);
    R.hero.setFacing(1); R.enemy.setFacing(-1); R.enemy.root.position.set(1.9, 0, -0.4); R.state.phase = 'duel'; G.rig.go('duel', { side: 1 });
  };
  Cm.update = (dt, rdt) => { if (R.hero) { R.hero.update(dt); R.enemy.update(dt); } };
})();
