// 式の控え：遊びの全部で使う式（影も仕上げも）を、題名の間と幕の裏で先に組んでおく。遊びの最中に組む式を 0 にするための物（docs/88 §63）
//  ・iPhone は、式を一本組むと 46ms 止まる（docs/109 §0）。前は、その土地の部品や敵が届いてから、その材の式を組んでいた
//  ・控え（assets/shiki.json）は、組んだ式の元の文そのもの。行の辞書と、行の番号の並び。dougu/shiki_hikae.cjs が、全部の鐘と全部の敵を巡って取る
//  ・材が届いて three が式を求めた時は、文も作らずに、組んであった物を渡す（vendor/three.module.js の acquireProgram）。合わせる鍵は、文の元（材の文・印・設定）の指紋。three の下敷き（ShaderChunk）が控えと違う版なら、控えは一切使わない
//  ・組むだけでは足りない見込み：Metal は、点の並び・混ぜ方・描く先の型ごとの最後の組み立てを、初めて描く時にする。控えはその組み合わせも持ち、4×4 の見えない板へ、潰れた三角を一度ずつ描いて済ませる
//  ・題名・幕・休みの間に進む。遊びの最中は、間隔が 20ms より短いコマの後に一本だけ（戦い・滑空・走りの間は組まない。game.js の YU9）
const SAM = { 35678: 19, 36289: 20, 35682: 21, 36292: 22, 35679: 23, 35680: 24, 36298: 25, 36306: 26, 36303: 27, 36311: 28, 36299: 29, 36307: 30, 36293: 31 }; // 絵の口の型ごとに、別の番号を当てる（同じ番号に違う型が居ると、描く命令が捨てられる）。three が使わない後ろの方で
const KATA = { '16.16.16.16.f': 34842, '16.16.0.0.f': 33327, '16.0.0.0.f': 33325, '11.11.10.0.f': 35898, '8.8.8.8.n': 32856, '10.10.10.2.n': 32857 }, OKU = { 16: 33189, 24: 33190, 32: 36012 };
const TSUKERU = 0 /* 1 にすると、番地に何も付けなくても使う（出す版で替える。docs/88 §63） */, BAN = 1 /* 安全弁で切れた端末を、直した版でもう一度入れる時に増やす */;
/** 使うか。?hikae=0 で切る、=1 で必ず入れる。安全弁：控えを入れた起動が二回続けて落ちたら、次からは切る（落ちずに開いた起動を挟めば、数え直す） */
export const hikaeIru = () => {
  if (globalThis.KOU1 === 1) return false; /* ?kou=1：uniform をまとめて送る形は、式の文が控えと違う（docs/88 §87） */
  const q = /[?&]hikae=([01])/.exec(location.search)?.[1]; if (q) { globalThis.HIKAE9 = () => q === '1' ? '' : '　控え切'; return q === '1'; } if (!TSUKERU) return false;
  try { const L = localStorage, K = 'choso.hikae', ochi = /^(画の置き場が消えた|［頁ごと落ちた］)/.test(L.getItem('choso.was') ?? ''); let k = JSON.parse(L.getItem(K) ?? '{}'); if (k.ban !== BAN) k = { ban: BAN, n: 0 }; k.n = ochi ? k.on ? k.n + 1 : k.n : 0; if (k.n >= 2) k.kiru = 1; k.on = k.kiru ? 0 : 1; L.setItem(K, JSON.stringify(k)); if (k.kiru) globalThis.HIKAE9 = () => '　控え切（二度続けて落ちたため）'; return !!k.on; } catch { return true; }
};
const MAKU = 20;
export class Hikae {
  /** hima()：いま使ってよい時間（ms）。0 なら何もしない */
  constructor(r, hima) { this.r = r; this.gl = r.getContext(); this.hima = hima; this.TORU = /[?&]torushiki\b/.test(location.search); this.M = new Map(); this.L = []; this.i = 0; this.mn = 0; this.tobi = []; this.kazu = { zen: 0, sumi: 0, atari: 0, sono: 0, asobi: 0, isogi: 0 /* 番が来る前に要ると言われ、その場で組み始めた数 */ }; this.LS = []; this.par = this.gl.getExtension('KHR_parallel_shader_compile'); r.hikae9 = this; this.ok = 0; this.t0 = performance.now(); this.ug = -1e9; globalThis.HIKAE9 = () => `　控え${this.kazu.sumi}/${this.kazu.zen}${performance.now() - this.ug < 3000 ? '（組んでいた）' : ''}`; /* 落ちた記録に入る（kioku.js の saigo） */ }
  /** まだ組む物が在るか */
  get mada() { return !!this.ok && !this.owari && (this.i < this.L.length || this.tobi.length > 0); }
  async yomu(url) {
    try { const j = await (await fetch(url)).json(); if (j.shita !== this.shita()) { console.warn('式の控え：下敷きが違う。使わない'); return; } this.T = j.T; this.Z = j.Z; this.L = j.P; this.Q = new Map(j.P.flatMap(q => q[0].map(k => [k, q]))); this.kazu.zen = j.P.length; this.ok = 1; this.mawaru(); } catch (e) { console.warn('式の控えなし', e.message); }
  }
  shita() { const D = this.r.dougu9, C = D.ShaderChunk; let s = ''; for (const k in C) s += D.moji9(C[k]); return D.moji9(s); }
  /** 三つの段：組み始める（八本まで並べる）→ 組み上がったら口の番号を尋ねる → 見えない板へ一度描く */
  mawaru() {
    clearTimeout(this.tm); if (this.owari || globalThis.SARI9 || this.gl.isContextLost()) return; const ms = this.hima(); if (ms >= 0 && ms !== 12) this.mn = 0; /* 幕が明けた */ this.mk = ms === 12 && !globalThis.YUZU0; if (ms > 0) { const t1 = performance.now() + (ms === 1 ? 3 : ms); try { this.susumeru(t1, ms === 1 ? 1 : 1e9); if (ms === 1) globalThis.YU9 = 0; } catch (e) { console.warn('式の控え', e.message); this.L = []; this.tobi = []; } }
    if (this.i >= this.L.length && !this.tobi.length) { this.owari = 1; this.T = this.Q = null; this.L = []; this.kata(); this.kazu.ms = performance.now() - this.t0 | 0; this.mochi?.(); return; } this.tm = setTimeout(() => this.mawaru(), ms > 1 ? 4 : ms ? 34 : 120);
  }
  /** hon：一度に進めてよい本数 */
  susumeru(t1, hon) {
    const now = () => performance.now(); let kaita = 0;
    for (let n = this.tobi.length; n-- > 0 && now() < t1 && hon > 0;) { const h = this.tobi.shift(); if (h.kieta) continue; if (!h.ready() || !h.susumu(t1)) { this.tobi.push(h); continue; } if (h.S.length && !h.tsukatta /* three が先に使い始めた物は触らない（口の番号を替えると、three の覚えと食い違う） */) { this.atatameru(h); kaita = 1; } h.S = null; this.kazu.sumi++; this.ug = now(); hon--; }
    while (this.i < this.L.length && this.tobi.length < (hon > 1 ? 8 : 2) && now() < t1 && !(this.mk && this.mn >= MAKU)) { const q = this.L[this.i++]; if (!this.M.has(q[0][0])) { this.dasu(q); this.mn++; } } /* 一つの幕で先に組むのは MAKU 本まで。残りは次の幕と、題名・休みの間へ（docs/88 §100） */
    if (kaita) this.modosu();
  }
  dasu(q) { this.ug = performance.now(); const h = this.kumu(q); for (const k of q[0]) this.M.set(k, h); /* 鍵が違っても文が同じなら、一つの式を分け合う */ this.tobi.push(h); return h; }
  bun(a) { const T = this.T, o = []; for (let i = 0; i < a.length; i += 2) for (let k = a[i], e = k + a[i + 1]; k <= e; k++) o.push(T[k]); return o.join('\n'); }
  kumu([, v, f, a0, S]) { const g = this.gl, D = this.r.dougu9, par = this.par, kz = this.kazu, p = g.createProgram(), sh = (t, s) => { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); g.attachShader(p, h); return h; }, vs = sh(g.VERTEX_SHADER, this.bun(v)), fs = sh(g.FRAGMENT_SHADER, this.bun(f)), t0 = performance.now(); if (a0) g.bindAttribLocation(p, 0, a0); g.linkProgram(p); let r = 0, b = null;
    const h = { program: p, vs, fs, S, sumi: false, u: null, a: null, ready() { return r ||= par ? !!g.getProgramParameter(p, par.COMPLETION_STATUS_KHR) : performance.now() - t0 > 400; }, susumu(until) { if (h.sumi) return true; b ??= { u: new D.WebGLUniforms(g, p, true), n: g.getProgramParameter(p, g.ACTIVE_UNIFORMS), i: 0 }; while (b.i < b.n) { b.u.hitotsu9(g, p, b.i++); if (performance.now() > until) return false; } h.a = D.fetchAttributeLocations(g, p); for (const x of [h.vs, h.fs]) { g.detachShader(p, x); g.deleteShader(x); } h.vs = h.fs = null; /* 組んだ後は、元の文を手放す */ b.u.tojiru9(g); h.u = b.u; b = null; h.sumi = true; return true; }, tsukau: 0, suteru: () => { if (--h.tsukau > 0) return; g.deleteProgram(p); h.kieta = 1; for (const [q, x] of this.M) if (x === h) this.M.delete(q); } }; return h; }
  // 点の並び（場所:数.型.正規化.間.増え方.整数.ずれ）と、描く先の型ごとに、潰れた三角を一つ描く
  atatameru(h) {
    const g = this.gl; g.useProgram(h.program); this.karae(); const sam = (u, on) => { for (const q of u.seq) { if (q.seq) sam(q, on); else if (q.type in SAM) { const n = on ? SAM[q.type] : 0; q.size ? g.uniform1iv(q.addr, new Int32Array(q.size).fill(n)) : g.uniform1i(q.addr, n); } } }; sam(h.u, 1);
    for (const i of h.S) { const [fb, bl, cm, mode, at] = this.Z[i].split('|'); if (fb === 'C') continue; { const k = /^c(\d+\.\d+\.\d+\.\d+\.[fn])/.exec(fb)?.[1]; if (k && !KATA[k]) continue; } /* 知らない型の描く先（一度に三枚書く 32bit の式）は、下描きだけ飛ばす。前は、型の無い絵を作ろうとして GL の誤りを出した */ this.saki(fb); if (bl === '0') g.disable(g.BLEND); else { const b = bl.split('.').map(Number); g.enable(g.BLEND); g.blendFuncSeparate(b[0], b[1], b[2], b[3]); g.blendEquationSeparate(b[4], b[5]); } g.colorMask(!!(cm & 1), !!(cm & 2), !!(cm & 4), !!(cm & 8)); g.bindVertexArray(this.narabi(at)); g.drawArraysInstanced(+mode, 0, 3, 1); } sam(h.u, 0); /* 組んだままの 0 へ戻す。three が値を入れない口が、違う型の絵を指したままになる */
  }
  // 整数の口と影の口は、型の合う絵が付いていないと、描く命令が捨てられる
  karae() { const g = this.gl; if (!this.kara) { const T = (i, t, F, f, ty, hi) => { const x = g.createTexture(); g.activeTexture(g.TEXTURE0 + i); g.bindTexture(t, x); t === g.TEXTURE_2D ? g.texStorage2D(t, 1, F, 1, 1) : g.texStorage3D(t, 1, F, 1, 1, 1); g.texParameteri(t, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(t, g.TEXTURE_MAG_FILTER, g.NEAREST); if (hi) g.texParameteri(t, g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE); return [i, t, x]; }; this.kara = [T(21, g.TEXTURE_2D, g.DEPTH_COMPONENT16, 0, 0, 1), T(22, g.TEXTURE_2D_ARRAY, g.DEPTH_COMPONENT16, 0, 0, 1), T(25, g.TEXTURE_2D, g.RGBA32I), T(26, g.TEXTURE_2D, g.RGBA32UI), T(27, g.TEXTURE_2D_ARRAY, g.RGBA32I), T(28, g.TEXTURE_2D_ARRAY, g.RGBA32UI)]; } for (const [i, t, x] of this.kara) { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(t, x); } g.activeTexture(g.TEXTURE0); }
  narabi(at) { const g = this.gl; let v = (this.VA ??= new Map()).get(at); if (v) return v; v = g.createVertexArray(); g.bindVertexArray(v); if (!this.B) { this.B = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, this.B); g.bufferData(g.ARRAY_BUFFER, 4096, g.STATIC_DRAW); } g.bindBuffer(g.ARRAY_BUFFER, this.B); for (const q of at.split(' ')) { const [l, z] = q.split(':'); if (!z || z === 'x') continue; const [n, t, no, st, dv, it, of] = z.split('.').map(Number); g.enableVertexAttribArray(+l); it ? g.vertexAttribIPointer(+l, n, t, st, of) : g.vertexAttribPointer(+l, n, t, !!no, st, of); g.vertexAttribDivisor(+l, dv); } this.VA.set(at, v); return v; }
  saki(k) { const g = this.gl, F = this.FB ??= new Map(); let f = F.get(k); if (!f) { f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); f.T9 = []; const T = (F9, at) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, F9, 4, 4); g.framebufferTexture2D(g.FRAMEBUFFER, at, g.TEXTURE_2D, t, 0); f.T9.push(t); }, m = /^(?:c(\d+\.\d+\.\d+\.\d+\.[fn]))?(?:d(\d+))?$/.exec(k); if (m?.[1]) T(KATA[m[1]], g.COLOR_ATTACHMENT0); else { g.drawBuffers([g.NONE]); g.readBuffer(g.NONE); } if (m?.[2]) T(OKU[m[2]], g.DEPTH_ATTACHMENT); g.bindTexture(g.TEXTURE_2D, null); F.set(k, f); } g.bindFramebuffer(g.FRAMEBUFFER, f); g.viewport(0, 0, 4, 4); }
  modosu() { const g = this.gl, r = this.r, t = r.getRenderTarget(); g.bindVertexArray(null); for (const [i, t] of this.kara) { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(t, null); } g.colorMask(true, true, true, true); r.resetState(); r.setRenderTarget(t); }
  kata() { const g = this.gl; for (const v of this.VA?.values() ?? []) g.deleteVertexArray(v); for (const f of this.FB?.values() ?? []) { f.T9.forEach(t => g.deleteTexture(t)); g.deleteFramebuffer(f); } for (const q of this.kara ?? []) g.deleteTexture(q[2]); if (this.B) g.deleteBuffer(this.B); this.VA = this.FB = this.B = this.kara = null; }
  // three から
  toru(k) { let h = this.M.get(k); if (!h) { const q = this.Q?.get(k); if (q) { h = this.dasu(q); this.kazu.isogi++; } /* まだ番が来ていない物は、いま組み始める。二重に組まない */ } if (!h || h.kieta) return null; h.tsukau++; this.kazu.atari++; return h; }
  sonoba(p, asobi) { this.kazu.sono++; if (asobi) this.kazu.asobi++; if (this.LS.length < 200) this.LS.push([p.k9, p.type || p.name, asobi ? 1 : 0, p.cacheKey.split(',').filter(x => x.length < 40 && /[a-z]{3}/i.test(x)).slice(0, 3).join()]); if (!this.TORU) p.moto9 = null; }
}
