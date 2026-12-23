"""game.js と char.js への直しを当てる（描画・配信の班から。持ち主はディレクター）。
使い方: python3 tools/apply_world_patch.py         当たるか確かめるだけ
        python3 tools/apply_world_patch.py --write 書き込む。当て済みの所は飛ばす"""
import sys,os
R=os.path.dirname(os.path.abspath(__file__))+"/../game/js/"
P={
 'game.js':[
  # 裂け目では海面の高さが違う。視点を海の高さへ引き上げない
  ('if (c.position.y < W.tide + .25) c.position.y = W.tide + .25;',
   '{ const wy = W.waterLevel(c.position.x, c.position.z) + .25; if (c.position.y < wy) c.position.y = wy; }'),
  # 敵が沈む判定を、その場の水位で行う
  ('hid = f.home.y < W.tide - .35 && W.tide > 0;',
   'wl = W.waterLevel(f.home.x, f.home.z), hid = f.home.y < wl - .35 && W.tideTo > 1;'),
  # 敵が深みへ入らない判定を、歩ける面とその場の水位で行う
  ('if (W.raw(f.pos.x + vx * .3, f.pos.z + vz * .3) < W.tide - .7) vx = vz = 0;',
   'if (W.ground(f.pos.x + vx * .3, f.pos.z + vz * .3, f.pos.y) < W.waterLevel(f.pos.x, f.pos.z) - .7) vx = vz = 0;'),
  # 表題の視点を最初の島の座標へ
  ('const a = -2.86 + Math.sin(t * .05) * .06; R.cam.position.set(9.5, 7.2 + Math.sin(t * .3) * .05, 199); R.cam.lookAt(9.5 + Math.sin(a) * 40, 13.5, 199 + Math.cos(a) * 40);',
   'const a = -2.86 + Math.sin(t * .05) * .06, x = O.x + 9.5, z = O.z + 199; R.cam.position.set(x, 7.2 + Math.sin(t * .3) * .05, z); R.cam.lookAt(x + Math.sin(a) * 40, 13.5, z + Math.cos(a) * 40);'),
  # 低電力の30Hzで画質が落ち続けない解像度調整（engine.js の adapt）
  ('if (!TEST && ++warm > 40) { acc += raw; if (++cnt === 45) { const m = acc / 45; if (m > 20.5) R.setScale(clamp(R.scale * .88, .5, 1)); else if (m < 17.2 && R.scale < 1 && !g.low) { g.up = (g.up ?? 0) + 1; if (g.up > 6) { R.setScale(Math.min(1, R.scale * 1.08)); g.up = 0; } } acc = cnt = 0; } }',
   'if (!TEST && ++warm > 40) R.adapt(raw);'),
  # 使わない 1MB を読まない
  ("const [env, lv, tr] = await Promise.all([loadEnv().then(tick), get('assets/level.json', 'json'), get('assets/terrain.bin', 'arrayBuffer'), ",
   'const [env] = await Promise.all([loadEnv().then(tick), '),
  # 同上
  ('W = new World(R, env, lv, tr);',
   'W = new World(R, env);'),
 ],
 'char.js':[
  # 人物の画像を端末の中で圧縮する（1体あたり約64MB→約21MB）
  ("import { THREE, SUN } from './engine.js';",
   "import { THREE, SUN, loadTex } from './engine.js';"),
  # 同上
  ("const L = (k, c) => new THREE.TextureLoader().loadAsync(`assets/chars/${j.tex ?? n}_${k}.webp`).then(t => { t.flipY = true; t.anisotropy = 4; t.colorSpace = c ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t; }); const [c, r, nn] = await Promise.all([L('color', 1), L('orm'), L('normal')]); assets[n] = { j, g, c, r, nn };",
   "const L = (k, q) => loadTex(`assets/chars/${j.tex ?? n}_${k}.webp`, q); const [c, [r, mt], nn] = await Promise.all([L('color', 'c'), L('orm', 'orm'), L('normal', 'n')]); assets[n] = { j, g, c, r, mt, nn };"),
  # 同上
  ('roughnessMap: A.r, metalnessMap: A.r, aoMap: A.r,',
   'roughnessMap: A.r, metalnessMap: A.mt, aoMap: A.r,'),
  # マントの縁を MSAA の覆いで滑らかに
  ('if(ho<fray) discard; if(ed<.006+.010*cn(vec2(vC.y*40.,vC.x>.5?5.:17.))*vC.y) discard;',
   'float e1=ho-fray, e2=ed-.006-.010*cn(vec2(vC.y*40.,vC.x>.5?5.:17.))*vC.y; float al=min(clamp(e1/max(fwidth(e1),1e-4)+.5,0.,1.),clamp(e2/max(fwidth(e2),1e-4)+.5,0.,1.)); if(al<.02) discard; diffuseColor.a=al;'),
  # 同上
  ('side: THREE.DoubleSide, roughness: .95 });',
   'side: THREE.DoubleSide, roughness: .95, alphaToCoverage: true });'),
 ],
}
bad=0
for f,L in P.items():
    s=open(R+f).read()
    for a,b in L:
        if b in s: print('済み',f,a[:60])
        elif s.count(a)==1: s=s.replace(a,b); print('当たる',f,a[:60])
        else: bad+=1; print('合わない',f,a[:100])
    if '--write' in sys.argv: open(R+f,'w').write(s)
sys.exit(1 if bad else 0)
