# 巨大な石像（docs/57）
import sys,shutil,os,json; D=sys.argv[1]; H=os.path.dirname(os.path.abspath(__file__))
def R(f,L):
    s=open(D+'/'+f,encoding='utf8').read()
    for a,b,*n in L: assert s.count(a)==(n[0] if n else 1),(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(D+'/'+f,'w',encoding='utf8').write(s)
shutil.copy(H+'/kyozou.js',D+'/kyozou.js')
T={m['id']:[m['tx'],m['tz']] for m in json.load(open(H+'/zou/zou.json'))}
R('terrain.js',[
("  raw(x, z) { const X0 = x, Z0 = z;","  raw(x, z) { const y = Terrain.prototype.raw9.call(this, x, z); return this.zou ? kasane(this.zou, x, z, y) : y; } // 石像の面を重ねた高さ\n  raw9(x, z) { const X0 = x, Z0 = z;"),
("this.dan = null; const h = this.raw(x, z); this.dan = d; return h;","this.dan = null; const h = Terrain.prototype.raw9.call(this, x, z); this.dan = d; return h;"),
])
s=open(D+'/terrain.js',encoding='utf8').read(); i=s.index('import '); s=s[:i]+"import { kasane } from './kyozou.js';\n"+s[i:]; open(D+'/terrain.js','w',encoding='utf8').write(s)
R('game.js',[
("import { Arasoi, kaobure } from './arasoi.js';","import { Arasoi, kaobure } from './arasoi.js';\nimport { Kyozou, narabe } from './kyozou.js';"),
("let AR = null, KW = null;","let KY = null; /* 巨大な石像 */ let AR = null, KW = null;"),
("else if (!globalThis.HITORI) W.kao9 = kaobure(W.sites);","else if (!globalThis.HITORI) { W.kao9 = kaobure(W.sites); narabe(W, "+json.dumps(T)+"); KY = new Kyozou(W, R); if (S.at && KY.near({ x: S.at[0], z: S.at[2] })) await KY.load().catch(e => console.warn('石像', e.message)); }"),
("if (mode === 'play') AR?.tick(dt);","if (mode === 'play') AR?.tick(dt); if (KY && (KY.t9 = (KY.t9 ?? 0) + 1) % 20 === 1) KY.tick(P.pos);"),
("window.__g = { get AR()","window.__g = { get KY() { return KY; }, get AR()"),
])
# 石像の見晴らしは、登り切った時だけ
R('yorimichi.js',[("|| P.gl || P.inAir) continue;","|| P.gl || P.inAir || s.zou && !(P.pos.y > W.raw(s.x, s.z) - 3 && this.c.zouOk())) continue;")])
R('game.js',[("ok: shioOk, chika:","ok: shioOk, zouOk: () => !!KY?.ok, chika:")])
