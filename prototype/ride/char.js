// char.js：主人公（少女「ナギ」）と敵ライダー。担当B。docs/59 の契約：createHero()／createEnemy(kind)、play(anim,opts)、update(dt)、root、tip()。
// ここは土台の版（0.1 の人物をクラス化しただけ）。担当が全面的に作り直す。
(() => {
  const R = window.RIDE, T = THREE, G = R.gfx, Ch = R.char, V = G.V, UP = V(0, 1, 0);
  class Rider {
    constructor(pal, opt) {
      opt = opt || {}; this.pal = pal; this.root = new T.Group(); this.anim = 'ride'; this.animT = 0; this.animDur = 1; this.animOpts = {}; this.facing = 1; this.t = 0; this.lean = 0; this.P = {};
      const g = this.root, m = G.mesh, S = G.GEO.sph, acc = G.C.acc;
      this.deck = m(S, pal.deck); this.deck.scale.set(0.12, 0.028, 0.46); this.deck.position.set(0, 0.1, 0); g.add(this.deck);
      [[-1, -0.28], [1, -0.28], [-1, 0.28], [1, 0.28]].forEach(([sx, z]) => { const w = m(S, acc, { ink: 'thin' }); w.scale.set(0.04, 0.045, 0.045); w.position.set(sx * 0.075, 0.045, z); g.add(w); });
      this.thighF = G.seg(0.062, pal.shorts); this.shinF = G.seg(0.045, pal.skin); this.thighB = G.seg(0.062, pal.shorts); this.shinB = G.seg(0.045, pal.skin);
      this.shoeF = m(S, pal.shoe); this.shoeB = m(S, pal.shoe); this.shoeF.scale.set(0.13, 0.06, 0.075); this.shoeB.scale.set(0.13, 0.06, 0.075);
      this.torso = G.seg(0.2, pal.top); this.pelvis = m(S, pal.shorts); this.pelvis.scale.set(0.15, 0.12, 0.17);
      this.uArmF = G.seg(0.075, pal.top); this.fArmF = G.seg(0.04, pal.skin); this.uArmB = G.seg(0.075, pal.top); this.fArmB = G.seg(0.04, pal.skin);
      this.handF = m(S, pal.skin); this.handB = m(S, pal.skin); this.handF.scale.setScalar(0.05); this.handB.scale.setScalar(0.05);
      this.head = m(S, pal.skin); this.head.scale.set(0.17, 0.18, 0.17);
      this.cap = m(new T.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), pal.hair); this.cap.scale.set(0.188, 0.2, 0.188);
      this.eyes = [0, 1].map(() => { const e = m(S, '#1b1c4a', { ink: 0 }); e.scale.set(0.03, 0.045, 0.02); return e; });
      this.katana = new T.Group(); const blade = m(G.GEO.cyl, '#e9f3ff', { flat: 0.2, ink: 'thin' }), grip = m(G.GEO.cyl, '#3a2a24', { ink: 'thin' }), tsuba = m(G.GEO.cyl, acc, { ink: 'thin' });
      blade.scale.set(0.024, 1.0, 0.024); blade.position.y = 0.62; grip.scale.set(0.02, 0.26, 0.02); grip.position.y = -0.1; tsuba.scale.set(0.05, 0.012, 0.05); tsuba.position.y = 0.04; this.katana.add(blade, grip, tsuba);
      g.add(this.thighF, this.shinF, this.thighB, this.shinB, this.shoeF, this.shoeB, this.torso, this.pelvis, this.uArmF, this.fArmF, this.uArmB, this.fArmB, this.handF, this.handB, this.head, this.cap, ...this.eyes, this.katana);
    }
    play(name, o) { this.anim = name; this.animT = 0; this.animDur = (o && o.dur) || 0.4; this.animOpts = o || {}; }
    setFacing(s) { this.facing = s; this.root.scale.x = s; }
    pose(tt) {
      const a = this.anim, k = Math.min(1, this.animT / this.animDur), P = this.P;
      let crouch = 0.05 + 0.035 * Math.sin(tt * 3.1), lean = 0.55 + 0.1 * Math.sin(tt * 1.7), sw = Math.sin(tt * 2.3), bladeUp = 0, lunge = 0;
      if (a === 'ready' || a.startsWith('tell')) crouch += 0.06; if (a === 'parry') bladeUp = Math.sin(k * Math.PI); if (a === 'slash' || a.startsWith('strike')) lunge = Math.sin(k * Math.PI); if (a === 'duck') crouch += 0.2 * Math.sin(k * Math.PI); if (a === 'ollie') crouch -= 0.12 * Math.sin(k * Math.PI);
      const F = V(0.02, 0.15, -0.24), B = V(0.02, 0.15, 0.22), H = V(0, 0.64 - crouch, -0.01), Hf = H.clone().add(V(0, 0, -0.09)), Hb = H.clone().add(V(0, 0, 0.09));
      const Kf = G.ik2(Hf, F, 0.31, 0.31, V(1, 0.1, 0)), Kb = G.ik2(Hb, B, 0.31, 0.31, V(1, 0.1, 0));
      const N = H.clone().add(V(0.02, 0.5, -0.12 * lean)), Sf = N.clone().add(V(0, -0.05, -0.19)), Sb = N.clone().add(V(0, -0.05, 0.19));
      const hf = Sf.clone().add(V(0.16 + 0.3 * lunge, -0.3 + 0.04 * sw + 0.3 * bladeUp, -0.3)), hb = Sb.clone().add(V(0.2 + 0.4 * lunge, -0.26 + 0.35 * bladeUp, 0.14 - 0.3 * lunge));
      const Ef = G.ik2(Sf, hf, 0.27, 0.26, V(0.6, -0.5, 0)), Eb = G.ik2(Sb, hb, 0.27, 0.26, V(0.6, -0.5, 0)), hd = N.clone().add(V(0, 0.25, -0.05));
      this.thighF.set(Hf, Kf); this.shinF.set(Kf, F); this.thighB.set(Hb, Kb); this.shinB.set(Kb, B);
      this.shoeF.position.copy(F).add(V(0.07, -0.045, 0)); this.shoeB.position.copy(B).add(V(0.07, -0.045, 0));
      this.pelvis.position.copy(H); this.torso.set(H.clone().add(V(0, 0.05, 0)), N.clone().add(V(0, -0.03, 0)), 0.15);
      this.uArmF.set(Sf, Ef, 0.045); this.fArmF.set(Ef, hf); this.uArmB.set(Sb, Eb, 0.045); this.fArmB.set(Eb, hb); this.handF.position.copy(hf); this.handB.position.copy(hb);
      this.head.position.copy(hd); this.cap.position.copy(hd).add(V(0, 0.02, 0)); this.cap.rotation.x = -0.12;
      this.eyes[0].position.copy(hd).add(V(0.055, -0.005, -0.16)); this.eyes[1].position.copy(hd).add(V(-0.055, -0.005, -0.16));
      this.katana.position.copy(hb); this.katana.quaternion.setFromUnitVectors(UP, V(0.22 + 0.6 * bladeUp, 0.38 + 0.4 * bladeUp, 0.9 - 0.8 * lunge).normalize());
      P.tip = hb.clone().add(V(0.22, 0.38, 0.9).normalize().multiplyScalar(1.1));
    }
    update(dt) {
      this.t += dt; this.animT += dt; if (this.animT >= this.animDur && this.animOpts.loop !== true && this.anim !== 'ride') { const cb = this.animOpts.onEnd; this.anim = 'ride'; this.animT = 0; if (cb) cb(); }
      this.pose(Math.floor(this.t / R.time.hold) * R.time.hold);   // 姿勢だけコマ打ち
    }
    tip(out) { out = out || V(0, 0, 0); out.copy(this.P.tip || V(0, 1, 0)); this.root.localToWorld(out); return out; }
    trailAnchor(out) { out = out || V(0, 0, 0); out.set(0.02, 0.1, 0.5); this.root.localToWorld(out); return out; }
    chest(out) { out = out || V(0, 0, 0); out.set(0, 1.0, 0); this.root.localToWorld(out); return out; }
  }
  Ch.Rider = Rider;
  Ch.createHero = () => new Rider({ deck: '#2b2f6f', shorts: '#243063', skin: '#f3c9a4', top: '#f4f1e8', shoe: '#fbfbfb', hair: '#2a2f6b' });
  const EN = { grunt: { deck: '#7a2f3a', shorts: '#3a2430', skin: '#e8b48f', top: '#c8453c', shoe: '#e8e0d0', hair: '#1b1c2a' }, ranger: { deck: '#2f6a5a', shorts: '#1f3a38', skin: '#e8b48f', top: '#3aa58e', shoe: '#e8e0d0', hair: '#1b1c2a' }, boss: { deck: '#1b1c4a', shorts: '#111233', skin: '#e0a984', top: '#ffd21f', shoe: '#ffffff', hair: '#0e0e20' } };
  Ch.createEnemy = (kind) => new Rider(EN[kind] || EN.grunt);
})();
