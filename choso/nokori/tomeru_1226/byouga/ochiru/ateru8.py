import sys
p=sys.argv[1]+'/engine.js'; s=open(p,encoding='utf8').read()
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:70]); s=s.replace(a,b)
one("this.scale = SAVE ? .85 : 1; this.fx","this.scale = .85 /* 始まりは .85。60枚が1分続いた端末だけ、adapt が 1 へ上げる */; this.fx")
one("if (this.scale < 1 && P === 0 && !a.n && now - (a.t ?? 0) > 600000) {","if (this.scale < 1 && P === 0 && !SAVE && !a.n && a.ok > 80 && (!a.t || now - a.t > 600000)) {")
one("  //  1. 細かさ 1 で60枚に届くか → 2. 届かなければ .85（縁は mBig が立て直す。画素は 28% 減る）で60枚 → 3.","  //  1. 細かさ .85（縁は mBig が立て直す。画素は 28% 少ない）で始め、60枚が1分続いたら一度だけ 1 へ → 2. 60枚に届かなくなれば .85 へ戻し、以後上げない → 3.")
one("細かさを戻すのは、60枚が10分続いた後に一度だけ","上げるのは一度だけ（始まりの忙しい時に、作り直しを重ねない）")
one("    this.time.value += dt; const c = this.cam, r = this.r, R = this.shadowR; r.info.reset();","    if (!this.sakiP && this.big) { this.sakiP = 1; for (const m of [this.mBig, this.mSh, this.mEnd, this.mFx]) r9(this, m); } /* 仕上げの式は、使う前に裏で組む */\n    this.time.value += dt; const c = this.cam, r = this.r, R = this.shadowR; r.info.reset();")
one("export class Renderer {","const r9 = (R, m) => R.r.compileAsync(new THREE.Mesh(R.quad.geometry, m), R.qc, R.qs).catch(() => { });\nexport class Renderer {")
open(p,'w',encoding='utf8').write(s)
