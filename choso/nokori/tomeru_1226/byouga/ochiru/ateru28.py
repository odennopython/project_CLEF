# 時間の超解像（chou.js）を組み込む
import sys,os,shutil; D=sys.argv[1]; Q=os.path.dirname(os.path.abspath(__file__)); shutil.copy(Q+'/chou.js',D+'/chou.js')
def R(f,L):
    s=open(D+'/'+f,encoding='utf8').read()
    for a,b,*n in L: assert s.count(a)==(n[0] if n else 1),(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(D+'/'+f,'w',encoding='utf8').write(s)
R('engine.js',[
("uNz: { value: null }, uNq: { value: null } };","uNz: { value: null }, uNq: { value: null }, uLb: { value: 1 }, uTa: { value: -1 } }; /* uLb：絵の細かさを、描く画素でなく端末の画素に合わせる率。uTa：時間の超解像のコマの番号（-1 は切） */"),
("if (this.isMeshStandardMaterial && !this.world) s.fragmentShader = '#define FIG\\n' + s.fragmentShader; };","if (this.isMeshStandardMaterial && !s.fragmentShader.includes(LB9)) s.fragmentShader = (this.world ? '' : '#define FIG\\n') + LB9 + s.fragmentShader; };"),
("// どの材質にも上の値を渡す","// 絵の細かい段と、画素の幅から決める物（ちらつき止め・ひび）を、出来上がりの画素の幅で選ぶ\nconst LB9 = 'uniform float uLb,uTa;\\n#define dFdx(x) (dFdx(x)*uLb)\\n#define dFdy(x) (dFdy(x)*uLb)\\n#define fwidth(x) (fwidth(x)*uLb)\\n#define texture(s,c) texture(s,c,log2(uLb))\\n';\n// どの材質にも上の値を渡す"),
("if(al<.04) discard; diffuseColor.a=al;","if(uTa<0.?al<.04:al<=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*uTa,vec2(.06711056,.00583715))))) discard; diffuseColor.a=al;"),
("    this._sky(); this._post(); this._ao();\n","    this._sky(); this._post(); this._ao(); if (!/[?&]taa=0/.test(location.search)) { this.chou = new Chou(this); this.msaa = 0; this.mSh.uniforms.k.value = 1; }\n"),
("  render(focus, dt) {\n","  // 時間の超解像の式が組めない端末では、前の方式（MSAA）へ戻す。真っ黒なまま遊ばせない\n  _chouOK() { const h = this.chou; if (!h || h.ok9) return; h.n9 = (h.n9 ?? 0) + 1; if (h.n9 < 4) return; const gl = this.r.getContext(), P = this.r.properties, t = m => { const q = P.get(m).currentProgram?.program; return !q || gl.getProgramParameter(q, gl.LINK_STATUS) !== false; }; if (t(h.m) && t(this.mSh) && t(this.mEnd)) { if (P.get(h.m).currentProgram) h.ok9 = 1; return; } console.error('時間の超解像を切った'); this.chou = null; this.msaa = 4; G.uLb.value = 1; G.uTa.value = -1; this.mSh.uniforms.k.value = .55; this.mSh.uniforms.vz.value = 0; this.setScale(this.scale, true); }\n  render(focus, dt) {\n    if (this.chou && !this.chou.ok9) this._chouOK();\n"),
("this.scale = s; const W = Math.round(this.w * this.dpr * s), H = Math.round(this.h * this.dpr * s);","this.scale = s; const z9 = s * (this.chou ? this.sk ?? .9 : 1), W = Math.round(this.w * this.dpr * z9), H = Math.round(this.h * this.dpr * z9);"),
("if (!this.big || this.big.width !== this.oW","if (this.chou) { this.big?.dispose(); this.big = null; } else if (!this.big || this.big.width !== this.oW"),
("samples: this.msaa ?? 4 }); this.rt.depthTexture","samples: this.chou ? 0 : this.msaa ?? 4 }); this.rt.depthTexture"),
("this.aoT = [0, 1].map(() => new THREE.WebGLRenderTarget(Math.max(2, W >> 1)","this.aoT = (this.chou ? [0, 1, 2] : [0, 1]).map(() => new THREE.WebGLRenderTarget(Math.max(2, W >> 1)"),
("float vg=1.-dot(q,q)*.44; c*=vg;","float vg=1.-dot(q,q)*.44; if(vz<.5) c*=vg; /* 時間の超解像では、重ねた後（mSh）で周りを暗くする。前だと、端へ動いた画が別の色に見えて捨てられる */"),
("uniform vec2 apx,sun,hd; uniform float ray,","uniform vec2 apx,sun,hd; uniform float vz,ray,"),
("asp: { value: 1 }, low: { value: 0 }","asp: { value: 1 }, vz: { value: 0 }, low: { value: 0 }"),
("this.mSh = mk(`uniform sampler2D a; uniform float t,k;","this.mSh = mk(`uniform sampler2D a; uniform float t,k,vz;"),
("c+=(hh(gl_FragCoord.xy+t)-.5)*.010; gl_FragColor=vec4(c,1.); }`, { a: T(), t: { value: 0 },","if(vz>0.){ vec3 l9=min(mn,e), h9=max(mxx,e), g9=min((h9-l9)*.18,vec3(.03)); c=clamp(c,l9-g9,h9+g9); /* 輪郭に白い縁を出さない */ vec2 q9=(v-.5)*vec2(min(vz,1.6),1.); c*=1.-dot(q9,q9)*.44; } c+=(hh(gl_FragCoord.xy+t)-.5)*.010; gl_FragColor=vec4(c,1.); }`, { a: T(), t: { value: 0 }, vz: { value: 0 },"),
("vec3 e=texelFetch(a,min(p,mx),0).rgb,","vec4 e4=texelFetch(a,min(p,mx),0); vec3 e=e4.rgb,"),
("float l=max(-.1875,min(max(q.r,max(q.g,q.b)),0.))*k;","float l=max(-.1875,min(max(q.r,max(q.g,q.b)),0.))*k*mix(.25,1.,e4.a); /* 重ねた数が少ない所は、強めない */"),
("if (!this.sakiP && this.big) { this.sakiP = 1; for (const m of [this.mBig, this.mSh, this.mEnd, this.mFx]) r9(this, m); }","if (!this.sakiP && (this.big || this.chou)) { this.sakiP = 1; for (const m of this.chou ? [this.chou.m, this.mSh, this.mEnd] : [this.mBig, this.mSh, this.mEnd, this.mFx]) r9(this, m); }"),
("r.render(this.scene, c); r.matazu = false;","this.chou?.yure(c, this.rt.width, this.rt.height, this.oW); r.render(this.scene, c); this.chou?.modosu(c); r.matazu = false;"),
("this.scene.matrixWorldAutoUpdate = true; this.crowd.done();","if (this.chou) { const n = c.near, f = c.far, t = Math.tan(c.fov * Math.PI / 360); this.aoU.P.value.set(-f * n / (f - n), f / (f - n), t * c.aspect, t); this._try('体の動き', () => this.chou.ugoki(this.rt, this.aoU.P.value)); } this.scene.matrixWorldAutoUpdate = true; this.crowd.done();"),
("this.pass(this.mEnd, this.ld[0]); this.mFx.uniforms","E.vz.value = this.chou ? 1 : 0; this.pass(this.mEnd, this.ld[0]); if (this.chou) { const h = this.chou.kasaneru(this.ld[0], this.rt, this.aoU.P.value, this.time.value), Z = this.mSh.uniforms; Z.a.value = h.texture; Z.t.value = this.time.value % 10; Z.vz.value = c.aspect; this.pass(this.mSh, null); return; } this.mFx.uniforms"),
])
s=open(D+'/engine.js',encoding='utf8').read(); i=s.index("import"); s=s[:i]+"import { Chou } from './chou.js';\n"+s[i:]; open(D+'/engine.js','w',encoding='utf8').write(s)
# 地面：使わない時まで毎画素読んでいた絵を、要る時だけ読む（答えは同じ）
R('terrain.js',[
("vec3 pt=textureGrad(tC,vec3(vW.xz*.5,${L('peat')}.),dX.xz*.5,dY.xz*.5).rgb;","vec3 pt=vec3(0.); if(so>.001||(Bg>.02&&(r==5||r==3)&&cd==0)) pt=textureGrad(tC,vec3(vW.xz*.5,${L('peat')}.),dX.xz*.5,dY.xz*.5).rgb;"),
("vec3 so=textureGrad(tC,vec3(nq*.19,${L('mud')}.),(st?dX.xy:dX.xz)*.19,(st?dY.xy:dY.xz)*.19).rgb*(r==5?vec3(.75,.80,.88):r==3?vec3(.45):vec3(.92,.80,.62)); c=mix(","vec3 so=vec3(0.); if(gu>.001) so=textureGrad(tC,vec3(nq*.19,${L('mud')}.),(st?dX.xy:dX.xz)*.19,(st?dY.xy:dY.xz)*.19).rgb*(r==5?vec3(.75,.80,.88):r==3?vec3(.45):vec3(.92,.80,.62)); c=mix("),
])
# 測る画面：縁の標本の代わりに、前の方式と比べる
R('hakaru.js',[
("await go('縁の標本2', () => { R.msaa = 2; size(); }, () => { R.msaa = M0; size(); });","{ const h = R.chou, u = R.mSh.uniforms, k0 = u.k.value; if (h) await go('前の方式（超解像なし）', () => { R.chou = null; R.msaa = 4; u.k.value = .55; u.vz.value = 0; h.kiru(1); size(); }, () => { R.chou = h; R.msaa = M0; u.k.value = k0; h.kiru(0); h.ok = 0; R.big = null; size(); }); }"),
("    await go('縁の標本0', () => { R.msaa = 0; size(); }, () => { R.msaa = M0; size(); });\n",""),
])
