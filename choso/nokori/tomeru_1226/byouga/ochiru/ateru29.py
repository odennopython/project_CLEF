# iPhone（ANGLE の Metal）で遅い書き方をやめる（docs/50）
import sys,re; D=sys.argv[1]
def R(f,L):
    s=open(D+'/'+f,encoding='utf8').read()
    for a,b,*n in L: assert s.count(a)==(n[0] if n else 1),(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(D+'/'+f,'w',encoding='utf8').write(s)
R('engine.js',[
# 材質の表：式の値（8KB）でなく絵で渡す。4KB を超える値の束は、描くたびに丸ごと写される
("export function matTable(D) { for (const [n, i] of MID) {","const TT = new Float32Array(NM * 12), TTx = { value: null }; let TTn = 0; /* 表の絵：横は材質の番号、縦は T0・T1・T2 */\nconst ttPut = () => { let k = 0, d = TTn === 0; for (const L of [T0, T1, T2]) for (const v of L) { if (TT[k] !== Math.fround(v.x) || TT[k + 1] !== Math.fround(v.y) || TT[k + 2] !== Math.fround(v.z) || TT[k + 3] !== Math.fround(v.w)) { d = true; TT[k] = v.x; TT[k + 1] = v.y; TT[k + 2] = v.z; TT[k + 3] = v.w; } k += 4; } if (!TTx.value) { const t = TTx.value = new THREE.DataTexture(TT, NM, 3, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; } if (d) { TTn++; TTx.value.needsUpdate = true; } };\nexport function matTable(D) { matTable0(D); ttPut(); }\nfunction matTable0(D) { for (const [n, i] of MID) {"),
(", T0: { value: T0 }, T1: { value: T1 }, T2: { value: T2 } };",", uTT: TTx }; if (!TTx.value) ttPut();"),
("uniform vec4 T0[${NM}],T1[${NM}],T2[${NM}];","uniform highp sampler2D uTT;"),
("m0=T0[id]; m1=T1[id]; m2=T2[id];","m0=texelFetch(uTT,ivec2(id,0),0); m1=texelFetch(uTT,ivec2(id,1),0); m2=texelFetch(uTT,ivec2(id,2),0);",2),
("flat varying vec4","varying vec4",4),
("powerPreference: 'high-performance'","powerPreference: 'high-performance'"),
("{ const gl = r.getContext(), b = gl.blendFuncSeparate.bind(gl);","{ const gl = r.getContext(), pv = gl.getExtension('WEBGL_provoking_vertex'); try { pv?.provokingVertexWEBGL(pv.FIRST_VERTEX_CONVENTION_WEBGL); } catch { } /* flat の値を三角の最初の点から取る。Metal はこの決まりなので、描くたびの番号表の作り直しが要らなくなる */ }\n    { const gl = r.getContext(), b = gl.blendFuncSeparate.bind(gl);"),
])
