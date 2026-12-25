# 目が段の土の中に入った時、段の上に立つ物を描かない（docs/33 §18-7）：python3 kasane.py <choso> [--tameshi]
import sys
C = sys.argv[1]; S = {}; bad = 0
def kae(f, a, b):
    global bad; t = S.setdefault(f, open(f'{C}/game/js/{f}').read())
    if t.count(a) != 1: print(f'× {f}：文が {t.count(a)} 個：{a[:80]}'); bad = 1; return
    S[f] = t.replace(a, b)
if 'uUra' in open(f'{C}/game/js/engine.js').read(): print('もう当たっている'); sys.exit(1)
E_ = 'engine.js'
kae(E_, "export const G = { uShade: { value: null },", "export const G = { uUra: { value: Array.from({ length: 16 }, () => new THREE.Vector4()) }, uUraK: { value: 0 }, /* 目が土の中に居る時、まわり64方向の、土が目より高く続いている距離（game.js の ura） */ uShade: { value: null },")
URA = "// 目が土の中に居る時：目の高さから上へ、途切れずに続く土の上に立つ物は描かない（地面は裏からは写らないので、草と板だけが宙に浮いて見えていた）\nexport const URA = /* glsl */`uniform vec4 uUra[16]; uniform float uUraK; void uraCut(vec3 w){ if(uUraK<.004) return; vec2 e=w.xz-cameraPosition.xz; float r=length(e); if(r>16.||w.y<cameraPosition.y-.5) return; float a=fract(atan(e.x,e.y)/6.2831853+1.)*64.; int i=int(a)&63, j=(i+1)&63; float R=mix(uUra[i>>2][i&3],uUra[j>>2][j&3],fract(a)); if(uUraK*smoothstep(R+.25,R-.15,r)>fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; }`;\n"
kae(E_, "export const HERO = /* glsl */`uniform vec4 uHero; void heroCut(vec3 w){ ", URA + "export const HERO = URA + /* glsl */`uniform vec4 uHero; void heroCut(vec3 w){ uraCut(w); ")
kae(E_, "s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\\nuniform highp sampler2DArray tC,tN,tR; uniform vec3 tint; uniform float lay,bmp,soil,leaf,dl,ds;", "s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\\n' + (cut ? URA : '') + 'uniform highp sampler2DArray tC,tN,tR; uniform vec3 tint; uniform float lay,bmp,soil,leaf,dl,ds;") # 葉・網など、もともと画素を捨てている材質だけ
kae(E_, "gO=1.;${cut ? ' float ca", "gO=1.;${cut ? ' uraCut(vFogW); float ca")
kae('flora.js', "import { THREE, G, feetOf } from './engine.js';", "import { THREE, G, URA, feetOf } from './engine.js';")
kae('flora.js', "'#include <common>\\nvarying vec4 vCo; varying vec3 vT;')", "'#include <common>\\nvarying vec4 vCo; varying vec3 vT;' + URA)")
kae('flora.js', ".replace('#include <map_fragment>', '/* カメラに触れるほど近い葉は消す", ".replace('#include <map_fragment>', 'uraCut(vFogW); /* カメラに触れるほど近い葉は消す")
# 抜ける材質へ替えるのは、目が土の中に居る間の、近い部品だけ（普段の描く重さは変わらない）
kae('world.js', "P.hero || now - (P.nr ?? -1e9) < 350 ? this.kitH", "P.hero || G.uUraK.value > 0 || now - (P.nr ?? -1e9) < 350 ? this.kitH")
kae('props.js', "this.clear(m) && this.hits(c, p) ? this.hero", "this.clear(m) && (G.uUraK.value > 0 && c.d < 16 || this.hits(c, p)) ? this.hero")
kae('game.js', "  const lk = at.clone().addScaledVector(dir, 6);", "  ura(c, dt); const lk = at.clone().addScaledVector(dir, 6);")
kae('game.js', "function camera(dt) {\n", '''// 目が段の土の中に入った時：目から64方向へ、土が目より高く続いている所までの距離を描画へ渡す。その上に立つ草・板・家の部品だけを消す。目の距離と向きは変えない
const URA = { t: -9, on: 0 };
function ura(c, dt) {
  const { x, y, z } = c.position, k = G.uUraK, on = W.raw(x, z) > y + .02 && Math.abs(W.raw(P.pos.x, P.pos.z) - P.pos.y) < 4 ? 1 : 0; if (on) URA.on = T; k.value = clamp(k.value + (T - URA.on < .12 ? 8 : -5) * dt, 0, 1); if (!on || T - URA.t < .05) return; URA.t = T;
  const U = G.uUra.value; for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2, s = Math.sin(a), q = Math.cos(a); let r = .4; while (r < 15 && W.raw(x + s * r, z + q * r) > y + .02) r += .4; U[i >> 2].setComponent(i & 3, r); }
}
function camera(dt) {
''')
kae('props.js', "import { THREE, kitMat, geoJob,", "import { THREE, G, kitMat, geoJob,")
if bad: print('何も書いていない'); sys.exit(1)
if '--tameshi' not in sys.argv:
    for f, t in S.items(): open(f'{C}/game/js/{f}', 'w').write(t)
print('文は全部合う' if '--tameshi' in sys.argv else '書いた')
