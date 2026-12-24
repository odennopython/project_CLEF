import json
P=[]
def r(a,b): P.append([a,b])
# 海面は場所で違う（裂け目）
r("if (c.position.y < W.tide + .25) c.position.y = W.tide + .25;","{ const wy = W.waterLevel(c.position.x, c.position.z) + .25; if (c.position.y < wy) c.position.y = wy; }")
r("hid = f.home.y < W.tide - .35 && W.tide > 0;","wl = W.waterLevel(f.home.x, f.home.z), hid = f.home.y < wl - .35 && W.tideTo > 1;")
r("if (W.raw(f.pos.x + vx * .3, f.pos.z + vz * .3) < W.tide - .7) vx = vz = 0;","if (W.ground(f.pos.x + vx * .3, f.pos.z + vz * .3, f.pos.y) < W.waterLevel(f.pos.x, f.pos.z) - .7) vx = vz = 0;")
# 表題の視点
r("const a = -2.86 + Math.sin(t * .05) * .06; R.cam.position.set(9.5, 7.2 + Math.sin(t * .3) * .05, 199); R.cam.lookAt(9.5 + Math.sin(a) * 40, 13.5, 199 + Math.cos(a) * 40);","const a = -2.86 + Math.sin(t * .05) * .06, x = O.x + 9.5, z = O.z + 199; R.cam.position.set(x, 7.2 + Math.sin(t * .3) * .05, z); R.cam.lookAt(x + Math.sin(a) * 40, 13.5, z + Math.cos(a) * 40);")
# 解像度調整
r("if (!TEST && ++warm > 40) { acc += raw; if (++cnt === 45) { const m = acc / 45; if (m > 20.5) R.setScale(clamp(R.scale * .88, .5, 1)); else if (m < 17.2 && R.scale < 1 && !g.low) { g.up = (g.up ?? 0) + 1; if (g.up > 6) { R.setScale(Math.min(1, R.scale * 1.08)); g.up = 0; } } acc = cnt = 0; } }","if (!TEST && ++warm > 40) R.adapt(raw);")
# 使わなくなった1MBを読まない
r("const [env, lv, tr] = await Promise.all([loadEnv().then(tick), get('assets/level.json', 'json'), get('assets/terrain.bin', 'arrayBuffer'), ","const [env] = await Promise.all([loadEnv().then(tick), ")
r("W = new World(R, env, lv, tr);","W = new World(R, env);")
C=[]
def c(a,b): C.append([a,b])
c("import { THREE, SUN } from './engine.js';","import { THREE, SUN, loadTex } from './engine.js';")
c("const L = (k, c) => new THREE.TextureLoader().loadAsync(`assets/chars/${n}_${k}.webp`).then(t => { t.flipY = true; t.anisotropy = 4; t.colorSpace = c ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t; }); const [c, r, nn] = await Promise.all([L('color', 1), L('orm'), L('normal')]); assets[n] = { j, g, c, r, nn };","const L = (k, q) => loadTex(`assets/chars/${n}_${k}.webp`, q); const [c, [r, mt], nn] = await Promise.all([L('color', 'c'), L('orm', 'orm'), L('normal', 'n')]); assets[n] = { j, g, c, r, mt, nn };")
c("roughnessMap: A.r, metalnessMap: A.r, aoMap: A.r,","roughnessMap: A.r, metalnessMap: A.mt, aoMap: A.r,")
c("if(ho<fray) discard; if(ed<.006+.010*cn(vec2(vC.y*40.,vC.x>.5?5.:17.))*vC.y) discard;","float e1=ho-fray, e2=ed-.006-.010*cn(vec2(vC.y*40.,vC.x>.5?5.:17.))*vC.y; float al=min(clamp(e1/max(fwidth(e1),1e-4)+.5,0.,1.),clamp(e2/max(fwidth(e2),1e-4)+.5,0.,1.)); if(al<.02) discard; diffuseColor.a=al;")
c("side: THREE.DoubleSide, roughness: .95 });","side: THREE.DoubleSide, roughness: .95, alphaToCoverage: true });")
json.dump(C,open(__file__.replace('patch.py','patchc.json'),'w'),ensure_ascii=False)
json.dump(P,open(__file__.replace('patch.py','patch.json'),'w'),ensure_ascii=False)
