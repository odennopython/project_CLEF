# 霧の戸を、水の戸に。札の字も変え、字を見ている検査（<js>/../../tools がある時）も一緒に直す。python3 tobira.py <js>
import sys,pathlib,shutil
D=pathlib.Path(sys.argv[1]); shutil.copy(pathlib.Path(__file__).parent/'mizuto.js',D/'mizuto.js')
p=D/'world.js'; s=p.read_text()
i=s.index("this.fogGate = new THREE.Mesh(new THREE.PlaneGeometry("); j=s.index("this.gateCol = { x, z,",i)
s=s[:i]+"const gz = z - 1.92; this.fogGate = new Mizuto(this.R, this.scene.fog.density, IRO[s.region]); /* 面は、枠の部品 iwa_waku のいちばん狭い所（奥の1段）に合わせる。手前の段は広いので、そこに置くと石との間が空く。当たりは gateCol のまま */ this.fogGate.position.set(x, this.raw(x + 3, z + 1), gz); this.scene.add(this.fogGate); "+s[j:]
a="this.gateCol = { x, z, w: f.w ?? 3.4, l: .4, c: 1, s: 0, R2: 40, top: ay + 18, bot: ay - 22, thin: 1 };"; b="this.gateCol = { x, z: gz, w: 4.9, l: .34, c: 1, s: 0, R2: 48, top: ay + 18, bot: ay - 22, noclimb: 2 }; /* 戸が開いているので、水の面が中と外を止める。脇の隙間が無い幅。カメラもここで止まる（外の側から水ごしに撮らない） */"
if s.count(a)!=1: sys.exit('水の当たりの所が無い')
s=s.replace(a,b)
a="if (this.fogGate) { const u = this.fogGate.material.uniforms.k; u.value += ((this.gateOff ? 0 : 1) - u.value) * Math.min(1, dt * 2); this.fogGate.visible = u.value > .02 && this.fogGate.position.distanceTo(c) < 400; }"
if s.count(a)!=1: sys.exit('毎コマの所が無い')
s=s.replace(a,"this.fogGate?.tick(dt, p, c, this.gateOff);")
i=s.index("\nimport "); s=s[:i]+"\nimport { Mizuto, IRO } from './mizuto.js';"+s[i:]; p.write_text(s)
p=D/'game.js'; s=p.read_text(); a="function kuguru() { if (cam.ki) return; cam.ki = 1; lock = null;"
if s.count(a)!=1: sys.exit('くぐる所が無い')
s=s.replace(a,a+" W.fogGate?.wareru?.(P.pos);"); 
if s.count("{ s: '霧の中へ', f: kuguru }")!=1: sys.exit('札の所が無い')
s=s.replace("{ s: '霧の中へ', f: kuguru }","{ s: '水をくぐる', f: kuguru }").replace('// 霧の戸をくぐる：','// 水の戸をくぐる：'); p.write_text(s)
# 板戸は、いつも内側へ開いている（水の在る間も、引いた後も）
p=D/'stream.js'; s=p.read_text(); a="dv.getInt16(o + 14, true)).normalize();"
if s.count(a)!=1 or 'HIRAKU' in s: sys.exit('置き物を読む所が無い')
s=s.replace(a,a+" const hk = HIRAKU[idx.kinds[k]]; if (hk) q.set(0, Math.sin(hk / 2), 0, Math.cos(hk / 2));")
a="export class Tiles {"
if s.count(a)!=1: sys.exit('Tiles が無い')
s=s.replace(a,"// 聖堂の板戸2枚は、内側へ開いたまま（表の釘と帯が通り道を向く）。置き場所の一覧の向きに依らず、ここで決める。足の下は 2.3m の段なので、当たりは戸の裾から上だけ\nexport const HIRAKU = { iwa_tobira_l: 1.63, iwa_tobira_r: -1.63 };\n"+a)
a="this.kit = idx.kit; this.live = new Map();"
if s.count(a)!=1: sys.exit('kit の所が無い')
s=s.replace(a,a+" for (const n in HIRAKU) for (const c of idx.kit[n]?.col ?? []) c.b = 0;"); p.write_text(s)
p=D/'game.js'; s=p.read_text()
for a,b in (("'扉を押して入る'","'中へ降りる'"),("'扉を押して出る'","'外へ上がる'")):
    if s.count(a)!=1: sys.exit('札の所が無い '+a)
    s=s.replace(a,b)
a="P.pos.z - O.z > -68.6) return"
if s.count(a)!=1: sys.exit('札の奥行きの所が無い')
s=s.replace(a,"P.pos.z - O.z > -70.6) return")
a="A.gate ? A.gate(new V3(O.x, P.pos.y + 1, O.z - 70.9), 0) : A.noise(1.2, 200, 500, .3, .5);"
if s.count(a)!=1: sys.exit('出る音の所が無い')
s=s.replace(a,"A.noise(.5, 260, 700, .16, .2); /* 開いた戸口の段を上がる。扉の音は無い */"); p.write_text(s)
TL=(D/'../../tools').resolve(); n=0
if (TL/'check_tobira.cjs').exists():
    for f in ('honpen_sekai.mjs','check_toushi.mjs','check_oseru.mjs','check_deiri.mjs'):
        q=TL/f; t=q.read_text(); c=t.count('霧の中へ')
        if not c: sys.exit(f+' に札の字が無い')
        q.write_text(t.replace('霧の中へ','水をくぐる')); n+=c
    q=TL/'honpen_sekai.mjs'; t=q.read_text(); a="W.gateCol = { x, z, w: f.w ?? 3.4, l: .4, c: 1, s: 0, R2: 40, top: ay + 18, bot: ay - 22, thin: 1 }"
    if t.count(a)!=1: sys.exit('honpen_sekai の水の当たりが無い')
    q.write_text(t.replace(a,"W.gateCol = { x, z: z - 1.92, w: 4.9, l: .34, c: 1, s: 0, R2: 48, top: ay + 18, bot: ay - 22, noclimb: 2 }")); n+=1
    for f,L in (('check_oseru.mjs',(('扉を押して出る|拾う','外へ上がる|拾う'),('水をくぐる|扉を押して)/','水をくぐる|外へ上がる|中へ降りる)/'),('/^扉を押して入る/','/^中へ降りる/'))),('check_toushi.mjs',(('扉を押して出る|拾う','外へ上がる|拾う'),)),('check_deiri.mjs',(("'扉を押して出る'","'外へ上がる'"),("'扉を押して入る'","'中へ降りる'"),("'霧が晴れる'","'水が引く'")))):
        q=TL/f; t=q.read_text()
        for a,b in L:
            if t.count(a)!=1: sys.exit(f+' の札 '+a+' が '+str(t.count(a)))
            t=t.replace(a,b); n+=1
        q.write_text(t)
    q=TL/'check_deiri.mjs'; t=q.read_text(); a="for (const f of g.foes) if (f.boss) {"
    if t.count(a)!=1: sys.exit('check_deiri の形が変わった')
    q.write_text(t.replace(a,"for (const [x, z, y, yaw] of [[-1145.9, 1887.6, 105.5, 0], [-1154.1, 1887.6, 105.5, 0], [-1145.9, 1892.4, 105.5, Math.PI]]) { await g.at(x, z, y); for (const f of g.foes) f.calm = 99; await walk(yaw, 1.4); L(yaw ? P.pos.z > 1889.7 : P.pos.z < 1889, yaw ? '主が居る間、外から歩いて抜けられない' : '主が居る間、中から歩いて抜けられない', at()); P.cl = null; }\n"+a,1).replace('歩いて扉は抜けられない事','主が居る間は水を歩いて抜けられない事')); n+=1
    q=TL/'chikei.mjs'; t=q.read_text(); a="q=q.map(v=>v/l);"
    if t.count(a)!=1: sys.exit('chikei の向きの所が無い')
    q.write_text(t.replace(a,a+"{const hk={iwa_tobira_l:1.63,iwa_tobira_r:-1.63}[kind[u(16)]];if(hk){q=[0,Math.sin(hk/2),0,Math.cos(hk/2)];for(const c of idx.kit[kind[u(16)]].col)c.b=0}}/* 開いた板戸。本編の stream.js の HIRAKU と同じ */")); n+=1
    q=TL/'check_tobira.cjs'; t=q.read_text()
    if t.count('/霧/.test(nb.s)')!=1: sys.exit('check_tobira の形が変わった')
    q.write_text(t.replace('/霧/.test(nb.s)','/水をくぐる/.test(nb.s)').replace('大聖堂の霧の戸','大聖堂の水の戸')); n+=1
print('できた 水の戸　検査の字',n,'か所')
