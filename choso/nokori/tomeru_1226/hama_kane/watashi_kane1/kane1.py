# 最初の鐘を素通りさせない：python3 kane1.py <choso>　二度当てても同じ。浜の束（watashi_hama43/ateru.py）の後に
#  まだどの鐘にも跪いていない間、光の行き先は浜の鐘で終わる。4m より近づくと、光は鐘のまわりを回って待つ。跪いたら干潟へ。
#  鐘のそば（12m）まで来た後で、25m 離れた人には、もう指さず、前へ付いて行く（引き戻さない）
#  変わる物：js/michishirube.js、js/guide.js（回る光・鐘で終わる筋）、js/hama_michi.js（鐘へ向かう表を、鐘の北 2130 まで広げた）、tools/yaku_hama.mjs
import sys, os, shutil
O = os.path.dirname(os.path.abspath(__file__)) + '/'; C = sys.argv[1].rstrip('/'); out = []
def naosu(f, L):
    p = C + f; s = open(p).read()
    for a, b in L:
        if b in s: continue
        if s.count(a) != 1: sys.exit(f'当たらない（{s.count(a)}）：{a[:70]}。何も書いていない')
        s = s.replace(a, b)
    out.append((p, s))
naosu('/game/js/michishirube.js', [
 ("if (d < 2.4) yotta.add('shima_0'); /* 浜の鐘は道から東へ 9m の寄り道。そばを通るまでは、鐘へ寄せる */ const mae = p.z >= HAMA.z1 && (kane || !S.bells?.includes('shima_0') && !yotta.has('shima_0'));",
  "if (S.bells?.length) kane1 = 0; else if (d < 12) kane1 ||= 1; else if (kane1 === 1 && d > 25) kane1 = 2; /* 最初の鐘は、倒れた時の戻り所。跪くまで、光はここで終わる（どの鐘にも跪いていない間だけ）。そばまで来た後で 25m 離れた人には、もう指さない */ const saisho = !S.bells?.length && kane1 < 2, mae = p.z >= HAMA.z1 && (kane || saisho); const kita = p.z < k[1]; if (mae && d < (kita ? 12 : 5) && Math.abs(p.y - W.ground(k[0], k[1], p.y + 3)) < (kita ? 7 : 2.5)) return Object.assign([k[0], k[1], p.y], { owari: d, machi: d < 4 ? k : null });"),
 ("z = p.z + Math.cos(a) * 10; return [x, z, W.ground(x, z, p.y + 2)]; };",
  "z = p.z + Math.cos(a) * 10, v = [x, z, W.ground(x, z, p.y + 2)]; if (mae) { const f = (k[0] - p.x) * Math.sin(a) + (k[1] - p.z) * Math.cos(a); if (f > 0 && Math.abs((k[0] - p.x) * Math.cos(a) - (k[1] - p.z) * Math.sin(a)) < 3) v.owari = f; } return v; };"),
 ("let HM = null, HA = null;", "let HM = null, HA = null, kane1 = 0;")])
naosu('/game/js/guide.js', [
 ("tm: { value: 1 }", "tm: { value: 1 }, mw: { value: new THREE.Vector4(0, 0, 1.9, 0) } /* 待つ所の真ん中・半径・効き。筋が、そこを回る輪になる */"),
 ("uniform vec3 o,d; varying vec4 q;", "uniform vec3 o,d; uniform vec4 mw; varying vec4 q;"),
 ("vec3 at(float u){ vec3 r=", "vec3 at0(float u){ vec3 r="),
 ("      void main(){ float u=fract(s.x+t*(.13+.05*s.y)), l=", "      vec3 at(float u){ if(mw.w<.002) return at0(u); float n=floor(s.z*6.)/6., a=u*10.4+n*6.283+t*.15, R=mw.z*(1.-.30*u)*(.92+.16*fract(n*3.7+s.z)); vec3 c=vec3(mw.x+cos(a)*R,o.y+.15+3.9*u+.10*sin(a*2.+n*9.-t*.5),mw.y+sin(a)*R); return mix(at0(u),c,mw.w); } /* 鐘を巻いて昇りながら待つ */\n      void main(){ float u=fract(s.x+t*(.13+.05*s.y)), l="),
 ("/* 歩いて登れない壁の手前で、薄れて終わる */*(.62", "/* 歩いて登れない壁の手前で、薄れて終わる */*(1.+.9*mw.w)*(.62"),
 ("(g.via?.[1] ?? g.z) - p.z).normalize(); this._ashi(p, dt); }", "(g.via?.[1] ?? g.z) - p.z).normalize(); this._ashi(p, dt); const m = !this.yb && g.via?.machi, w = this.su.mw.value; if (m) { w.x = m[0]; w.y = m[1]; } w.w += ((m ? 1 : 0) - w.w) * (1 - Math.exp(-dt * 2.2)); if (m) this.su.tm.value += (1.2 - this.su.tm.value) * (1 - Math.exp(-dt * 3)); else if (!this.yb && g.via?.owari) this.su.tm.value = Math.min(this.su.tm.value, Math.max(.2, g.via.owari / 26 + .06)); /* 筋は、鐘の所で終わる */ }")])
for n, q in [('hama_michi.js', C + '/game/js/hama_michi.js'), ('yaku_hama.mjs', C + '/tools/yaku_hama.mjs')]:
    if os.path.exists(O + n): out.append((q, open(O + n).read()))
for p, s in out: open(p + '.t', 'w').write(s); os.replace(p + '.t', p)
print('鐘', C)
