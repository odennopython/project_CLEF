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
("miss: new Set(), later: [] };\nexport const layerFar = m => { LS.far = m; };","miss: new Set(), later: [], half: new Set(), gr: new Set(), lb: 0 };\n// half：いちばん細かい段がまだ無い（半分の写しで出している）質感。NEARL より近くで使う物に一つでも在る間だけ、細かい段を使わせない（その段には、前の中身か空が入っている。1024 の段が画に出るのは、およそ 7m まで）\nconst NEARL = 12, SEEN = 45, layD = k => LS.gr.has(k) ? 0 : LS.far.get(k) ?? (k in LAYERS ? 400 : 1e9);\n// ground：足もとの地面の質感の名\nexport const layerFar = (m, ground) => { LS.far = m; if (ground) LS.gr = ground; };"),
("half && LS.bl ? 512 : 1024, pri, tag); };","half ? 512 : 1024, pri, tag); };"),
])
s=O['engine.js']; a=s.index("export function texLater() {"); b=s.index("export function layerNeed(",a)
s=s[:a]+"""export function texLater() {
  if (LS.fast || !LS.booted) return; const now = performance.now(); if (!(now - LS.tk < 200)) { LS.tk = now; let near = 0; for (const k of LS.half) if (layD(k) < NEARL) near = 1; if (near !== LS.bl) baseLevel(near); }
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
# 渡る時、着いた所のすぐ周りは、はじめから本物で
("const half = !LS.booted || LS.fast; try","const half = !LS.booted || LS.fast && layD(q) >= NEARL; try"),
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
("  // 一度に取り寄せるのは 24 種まで。","  // 質感ごとの、いちばん近い使い手までの距離（走査の絵も、土台の質感も）と、足もとの地面の質感\n  _farOf(M) { const F = new Map(); for (const [k, [, d]] of M) { const P = this.pools[k]; for (const c of P.tx ??= [...this.texOf(P.key ?? P.kind)]) if (!(F.get(c) <= d)) F.set(c, d); } return F; }\n  _ground(p) { const G0 = new Set(); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) for (const k of groundTex(this.region(p.x + i * 12, p.z + j * 12), this.t.code(p.x + i * 12, p.z + j * 12))) G0.add(k); return G0; }\n  // 一度に取り寄せるのは 24 種まで。"),
("const t0 = performance.now(); layerFar(new Map()); while","const t0 = performance.now(); while"),
("const [want, ground] = this._stage0(x, z, more); // 始めるのに要る物だけを待つ。","const [want, ground] = this._stage0(x, z, more); layerFar(this._farOf(this._rank({ x, z }, 420)), this._ground({ x, z })); // 始めるのに要る物だけを待つ。"),
("mark('部品と質感'); pf.種類","mark('部品と質感'); if (!this.rest) texEarly(); pf.種類"),
("lineUp('主人公の本物の絵', () => this.before?.());","lineNow(() => this.before?.());"),
])
ed('engine.js',[("export function texPump(budget = 700e3) { if (!PUMP.length) return;","export function texPump(budget = 700e3) { if (!PUMP.length) return; if (LS.see) budget = Math.max(budget, 1.6e6);")])
for f,s in O.items(): open(f'{J}/{f}.t','w').write(s); shutil.copymode(f'{J}/{f}',f'{J}/{f}.t'); os.replace(f'{J}/{f}.t',f'{J}/{f}')
print('当てた')
