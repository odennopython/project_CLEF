# 重ねの試作（検査用の写しだけ）。yose.py の後に当てる。python3 taau.py <js>
import sys,shutil,os
d=sys.argv[1]; shutil.copy(os.path.dirname(os.path.abspath(__file__))+'/ta/kasane.js',d+'/kasane.js')
p=f'{d}/engine.js';s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,(a[:90],s.count(a)); s=s.replace(a,b)
r("    // ---- 画の出口：mEnd","    this.mk = mk;\n    // ---- 画の出口：mEnd")
r("r.setRenderTarget(this.rt); r.render(this.scene, c); this.scene.matrixWorldAutoUpdate = true;","r.setRenderTarget(this.rt); const ks = this.kasa ? (this.ks ??= new Kasane(this, this.mk)) : (this.ks?.drop(), this.ks = null); ks?.pre(c, this.rt.width, this.rt.height); r.render(this.scene, c); ks?.post(c); this.scene.matrixWorldAutoUpdate = true;")
r("this.pass(this.mEnd, this.ld[0]); this.mFx.uniforms.a.value = this.ld[0].texture;","this.pass(this.mEnd, this.ld[0]); if (ks) { const o = ks.run(this, this.ld[0], c, this.hero), Z = this.mSh.uniforms; Z.a.value = o.texture; Z.t.value = this.time.value % 10; this.pass(this.mSh, null); return; } this.mFx.uniforms.a.value = this.ld[0].texture;")
i=s.index("\nimport ")+1 if "\nimport " in s else 0
s=s[:i]+"import { Kasane } from './kasane.js';\n"+s[i:]
open(p,'w').write(s)
