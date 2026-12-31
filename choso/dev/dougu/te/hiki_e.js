// 画
// 始まりの島の「骸を引く墓掘り」を、遊ぶ人が実際に寄れる一番近い所から写す（docs/105）。後ろ・横・手を離した直後。出力は hiki_番.png
async () => { const { g, P, W, dt, nap } = TE, out = []; delete g.S.hiki; await TE.go(-1168, 2200); const F = () => g.foes.find(q => q.def?.koto === 'mk_hiki'); for (let i = 0; i < 80 && !F(); i++) { await nap(80); g.step(dt); }
  const f = F(); if (!f) return '居ない ' + g.foes.length; let n = 0; const toru = async (kyori, a, na) => { /* 引く者から見て、背の向き＋a、kyori m に立ち、カメラを向ける */ const th = f.face + Math.PI + a; P.pos.x = f.pos.x + Math.sin(th) * kyori; P.pos.z = f.pos.z + Math.cos(th) * kyori; P.pos.y = W.ground(P.pos.x, P.pos.z, f.pos.y + 2); g.cam.f = null; g.cam.yaw = Math.atan2(f.pos.x - P.pos.x, f.pos.z - P.pos.z) + .22; g.cam.pitch = .12; P.hp = 99; g.step(dt); };
  const e = async na => { KARA = 0; for (let i = 0; i < 3; i++) g.R.render(P.pos, .016); await nap(300); await utsusu('hiki_' + n++); KARA = 1; out.push(`${na} 隔${Math.hypot(P.pos.x - f.pos.x, P.pos.z - f.pos.z).toFixed(1)} 型${f.cn} t${(f.t ?? 0).toFixed(2)}`); };
  // 目覚めの所から始めさせ、歩かせる
  P.pos.set(-1161, W.ground(-1161, 2199, 9), 2199); for (let i = 0; i < 90; i++) { P.hp = 99; g.step(dt); if (i % 20 === 0) await nap(5); } await toru(9.5, 0); await e('取る所'); for (let i = 0; i < 60 * 9; i++) { const th = f.face + Math.PI; P.pos.x = f.pos.x + Math.sin(th) * 7.3; P.pos.z = f.pos.z + Math.cos(th) * 7.3; P.pos.y = W.ground(P.pos.x, P.pos.z, f.pos.y + 2); P.hp = 99; g.step(dt); if (i % 30 === 0) await nap(5); }
  for (const [k, a, na] of [[5.4, 0, '真後ろ'], [5.4, .9, '斜め'], [5.4, 1.6, '横']]) { for (let i = 0; i < 24; i++) await toru(k, a); await e(na); }
  for (const w of [1, 10, 24, 50]) { for (let i = 0; i < w; i++) await toru(4.4, .7); await e('離した後'); } return out.join('\n'); }
