"""写っている物の質感を、早く本物へ：python3 hon.py <js フォルダ>（engine.js の 質感の所と world.js だけ）"""
import sys,os,shutil
J=sys.argv[1].rstrip('/'); O={}
def ed(f,rs):
    s=O.get(f) or open(f'{J}/{f}').read()
    for a,b in rs:
        if s.count(a)!=1: raise SystemExit(f'当たらない {f} {s.count(a)}か所：{a[:120]}')
        s=s.replace(a,b)
    O[f]=s
ed('engine.js',[
("const texCap = () => Math.min(LS.booted && !LS.fast || LITE ? 1 : 2,","const texCap = () => Math.min(LS.booted && !LS.fast && !LS.see || LITE ? 1 : 2,"),
("NET?.hold && j.pri >= 1 || n && j.pri >= 2)","NET?.hold && j.pri >= 1 || n && j.pri >= (LS.trav ? .55 : 2) /* 渡った後は、質感の本物を裏方一本に一つまで。次に渡る時、終わるのを待たせない */)"),
("n >= (LITE || LS.booted && !LS.fast && !LS.go ? 1 : 3)","n >= (LITE ? 1 : LS.booted && !LS.fast ? 2 : 3)"),
# 写っている物は、列に並べず、すぐに、間を空けず
("// 足もとの質感を本物へ替え始める。替え終わるまで待つ\n","""// 題名に着いたら、すぐ、間を空けずに：主人公の本物の絵と、写っている物の本物の質感（近い順）。この間だけ、変換の裏方を2本にする。並びの後の仕事（遠景など）は、これが済んでから
const see = async f => { LS.see = (LS.see ?? 0) + 1; texNext(); try { await Promise.all([f?.(), (async () => { for (let i = 0; i < 200; i++) { await nap(100); if (!LS.fast && ![...LS.half].some(k => layD(k) < SEEN)) break; } })()]); for (let i = 0; i < 80 && FIG.near; i++) await nap(100); } catch (e) { console.warn('写っている物の本物', e?.message ?? e); } finally { LS.see--; } };
export const lineNow = f => { LS.line = 1; return LINE = LINE.then(() => see(f)); };
// 鐘で渡った直後も同じ（列は待たない）
export const texSee = () => { if (LS.line) { LS.trav = 1; see(); } };
// 残りの質感を本物へ替える。替え終わるまで待つ
"""),
("i < 300 && (LS.later.length || LS.lb); i++","i < 300 && LS.half.size; i++"),
("miss: new Set(), later: [] };\nexport const layerFar = m => { LS.far = m; };","miss: new Set(), later: [], half: new Set(), gr: new Set(), lb: 0 };\n// half：半分の写しで出している質感（いちばん細かい段には、写しを2倍に延ばした物が入っている。tex-worker.js の nobasu）。どの層のどの段にも必ず中身が在るので、本物が届いた質感から一枚ずつ、その場で細かくなる\nconst NEARL = 12, SEEN = 45, layD = k => LS.gr.has(k) ? 0 : LS.far.get(k) ?? (k in LAYERS ? 20 : 1e9) /* 表に無い土台は、近くに在るとみなす */;\n// ground：足もとの地面の質感の名\nexport const layerFar = (m, ground) => { LS.far = m; if (ground) LS.gr = ground; };"),
("texJob([{ kind: 'c', src: [f('c')] }, { kind: 'n', src: [f('n')], a: 0, b: 1 }, { kind: 'r', src: [f('n')], a: 2 }], LS.comp, half && LS.bl ? 512 : 1024, pri, tag); };","texJob([{ kind: 'c', src: [f('c')], up: half ? 1 : 0 }, { kind: 'n', src: [f('n')], a: 0, b: 1, up: half ? 1 : 0 }, { kind: 'r', src: [f('n')], a: 2, up: half ? 1 : 0 }], LS.comp, half ? 512 : 1024, pri, tag); };"),
("  baseLevel(1);\n",""),
])
s=O['engine.js']; a=s.index('// 始める前は、どの段の絵も半分の大きさ'); b=s.index('export function texLater() {'); s=s[:a]+s[b:]; a=s.index("export function texLater() {"); b=s.index("export function layerNeed(",a)
s=s[:a]+"""export function texLater() {
  if (LS.fast || !LS.booted) return; const now = performance.now(); 
  // 仮の色で出している土台のうち、写る所の物を先に読む
  if (!(now - LS.tg < 500)) { LS.tg = now; for (const k in LAYERS) if (!LS.used.has(k) && layD(k) < SEEN) layerNeed(k, .6).catch(() => { }); }
  while (LS.later.length && LS.lb < (LS.see ? LS.trav ? 2 : 4 : 1)) { LS.later.sort((a, b) => layD(b) - layD(a)); const k = LS.later.at(-1), D = layD(k); if (D >= SEEN && !LS.go) return; LS.later.pop(); whole(k, D < NEARL ? LS.trav ? .55 : .45 : /* 渡った後は、敵の体（.5）が先 */ D < SEEN ? .7 : 2); }
}
// 質感 k の本物を読んで、入れ替える
function whole(k, pri) {
  const u = LS.used.get(k); if (!u || !LS.half.has(k)) return; LS.lb++;
  layerJob(k, false, pri).then(res => new Promise(ok => { if (LS.used.get(k) !== u) return ok(); PUMP.push({ l: u.l, res, i: 0, m: 0, ok: () => { LS.half.delete(k); ok(); } }); })).catch(e => { console.warn('本物の質感を後で読み直す', k, e.message); setTimeout(() => LS.later.push(k), 8000); }).finally(() => { LS.lb--; });
}
// 始める前の、仕上げの間（質感の裏方は、写しを変え終えて手が空いている）に、足もとと周り 12m の本物を先に始めておく。題名を待たせない
export function texEarly() { const L = LS.later.filter(k => layD(k) < NEARL).sort((a, b) => layD(a) - layD(b)); LS.later = LS.later.filter(k => !L.includes(k)); for (const k of L) whole(k, .9); }
"""+s[b:]
O['engine.js']=s
ed('engine.js',[
# 渡る時は、前の所のために列に居た土台の本物を後ろへ回す（着く所の物と取り合わない）
("if (keep.has(j.tag)) j.pri = 0; /*","if (keep.has(j.tag)) j.pri = 0; else if (j.tag in LAYERS) j.pri = 2; /*"),
("LS.used.delete(old[0]); LS.miss.add(old[0]);","LS.used.delete(old[0]); LS.half.delete(old[0]); LS.miss.add(old[0]);"),
# 渡る時も、幕の間は写しで出す（どの段にも中身が在るので、画は壊れない）。幕が上がった後、近い順に本物へ

("if (half && q === k) LS.later.push(k);","if (half && q === k) { LS.later.push(k); LS.half.add(k); }"),
("const figNext = () => { if (FIG.fb || LS.fast || globalThis.NET?.hold || TW.q.some(j => j.pri < 1)) return;","const figNext = () => { FIG.near = 0; for (const e of FIG.on.values()) if (e.full && e.job !== e.full && !e.out && e.d < 25) FIG.near = 1; if ((FIG.fb ?? 0) >= (LS.see ? 2 : 1) || LS.fast || globalThis.NET?.hold || TW.q.some(j => j.pri < .55)) return;"),
("!e.out && !e.p && !(e.ng > performance.now()) && e.d < (LS.go ? 25 : 10) &&","!e.out && !e.p && !e.fl && !(e.ng > performance.now()) && e.d < 25 &&"),
("if (!b) return; FIG.fb = 1;","if (!b) return; FIG.fb = (FIG.fb ?? 0) + 1; b.fl = 1;"),
("b.d < 10 ? .9 : 1).then(([q])","b.d < 10 ? .6 : .8).then(([q])"),
("finally(() => { FIG.fb = 0; figNext();","finally(() => { FIG.fb--; b.fl = 0; figNext();"),
("続けて次の一枚へ */ }); };","続けて次の一枚へ */ }); if (LS.see) figNext(); };"),
])
ed('world.js',[
("lineUp, texGo,","lineUp, lineNow, texSee, texEarly, texGo,"),
("finally { texFast(0); this.load = 0; netHold(0); }","finally { texFast(0); this.load = 0; netHold(0); texSee(); }"),
("F = new Map(); for (const [k, [, d]] of M) for (const c of this.pools[k].sc ??= this.scanOf(this.pools[k].kind)) if (!(F.get(c) <= d)) F.set(c, d); layerFar(F);","F = this._farOf(M); layerFar(F, this._ground(p));"),
("  // 一度に取り寄せるのは 24 種まで。","  // 質感ごとの、いちばん近い使い手までの距離（走査の絵も、土台の質感も）と、足もとの地面の質感\n  _farOf(M) { const F = new Map(); for (const [k, [, d]] of M) { const P = this.pools[k]; for (const c of P.tx ??= this._texAll(P)) if (!(F.get(c) <= d)) F.set(c, d); } return F; }\n  // 始めから在る部品（遅れて届く物でない）は、形の材の一覧から\n  _texAll(P) { const k = P.key ?? P.kind, o = this.texOf(k); if (!o.size) { const e = this.env[k]; for (const m of e?.mats ?? (e?.mat ? [e.mat] : [])) { const d = this.idx.materials[m], c = d?.uvtex, b = c ? d.detail : d?.tex ?? m; if (c) o.add(c); if (b in LAYERS) o.add(b); } } return [...o]; }\n  _ground(p) { const G0 = new Set(['thatch', 'stone']); /* 寄せた土の、草の束と欠片 */ for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) for (const k of groundTex(this.region(p.x + i * 12, p.z + j * 12), this.t.code(p.x + i * 12, p.z + j * 12))) G0.add(k); return G0; }\n  // 一度に取り寄せるのは 24 種まで。"),
("const t0 = performance.now(); layerFar(new Map()); while","const t0 = performance.now(); while"),
("const [want, ground] = this._stage0(x, z, more); // 始めるのに要る物だけを待つ。","const [want, ground] = this._stage0(x, z, more); layerFar(this._farOf(this._rank({ x, z }, 420)), this._ground({ x, z })); // 始めるのに要る物だけを待つ。"),
("mark('焼いた光'); this.okN","mark('焼いた光'); if (!this.rest) texEarly(); this.okN"),
("lineUp('主人公の本物の絵', () => this.before?.());","lineNow(() => this.before?.());"),
])
ed('engine.js',[("export function texPump(budget = 700e3) { if (!PUMP.length) return;","export function texPump(budget = 700e3) { if (!PUMP.length) return; if (LS.see) budget = Math.max(budget, 1.6e6);")])
ed('tex-worker.js',[
("let line = Promise.resolve();\nonmessage","""// 半分の写しから、いちばん細かい段（2倍）を作る。圧縮の升の、端の色はそのまま、4×4 の重みだけを四つに分けて2倍に延ばす（圧縮し直さないので、1枚 数ミリ秒）。これで、読み終えた層には、どの段にも必ず中身が在る。空の段が画に出る（紫になる）事が無い
const TB = [0, 1].map(q => { const t = new Uint16Array(4096); for (let i = 0; i < 4096; i++) { const a = i >> (q ? 3 : 9) & 7, b = i >> (q ? 0 : 6) & 7; t[i] = a << 9 | a << 6 | b << 3 | b; } return t; });
function nobasu(S, w, h, kind, comp) {
  if (!comp) { const c = kind === 'c' ? 4 : kind === 'r' ? 1 : 2, D = new Uint8Array(w * h * 4 * c); for (let y = 0; y < h * 2; y++) for (let x = 0; x < w * 2; x++) for (let k = 0; k < c; k++) D[(y * w * 2 + x) * c + k] = S[((y >> 1) * w + (x >> 1)) * c + k]; return D; }
  const bw = w >> 2, bh = h >> 2, B = kind === 'r' ? 8 : 16, D = new Uint8Array(S.length * 4), W = bw * 2; A = kind === 'c', E = A ? 16 : 8;
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) for (let e = 0; e < B; e += E) { const s = (y * bw + x) * B + e, f = A ? s + 15 : s + 2, n = A ? -1 : 1, h0 = S[f], h1 = S[f + n], h2 = S[f + 2 * n], h3 = S[f + 3 * n], h4 = S[f + 4 * n], h5 = S[f + 5 * n], c0 = h0 << 4 | h1 >> 4, c1 = (h1 & 15) << 8 | h2, c2 = h3 << 4 | h4 >> 4, c3 = (h4 & 15) << 8 | h5;
    for (let v = 0; v < 2; v++) for (let u = 0; u < 2; u++) { const o = ((y * 2 + v) * W + x * 2 + u) * B + e, r = A ? v : u, t = TB[A ? u : v], a = t[r ? c2 : c0], b = t[r ? c3 : c1], g = A ? o + 15 : o + 2; for (let i = A ? 9 : 1; i >= 0; i--) D[o + i] = S[s + i]; D[g] = a >> 4; D[g + n] = (a & 15) << 4 | a >> 8; D[g + 2 * n] = a & 255; D[g + 3 * n] = b >> 4; D[g + 4 * n] = (b & 15) << 4 | b >> 8; D[g + 5 * n] = b & 255; } }
  return D;
}
let line = Promise.resolve();\nonmessage"""),
("      res.push({ kind: j.kind, L, w, h }); }","      if (j.up) { L = [nobasu(L[0], w, h, j.kind, comp), ...L]; w *= 2; h *= 2; } res.push({ kind: j.kind, L, w, h }); }"),
])
for f,s in O.items(): open(f'{J}/{f}.t','w').write(s); shutil.copymode(f'{J}/{f}',f'{J}/{f}.t'); os.replace(f'{J}/{f}.t',f'{J}/{f}')
print('当てた')
