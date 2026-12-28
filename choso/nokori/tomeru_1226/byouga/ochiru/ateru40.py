# 音の門：武器・自然・足音だけを通す（docs/58）。オーナー「ビチビチと気持ち悪い音」「剣戟のような武器の音や、自然のサウンドと足音のような自然音以外はいらない」
import sys; D=sys.argv[1]
def R(f,L):
    s=open(D+'/'+f,encoding='utf8').read()
    for a,b,*n in L: assert s.count(a)==(n[0] if n else 1),(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(D+'/'+f,'w',encoding='utf8').write(s)
R('audio.js',[
("export class Audio {\n","""// ---------- 音の門 ----------
//  鳴らすのは三つだけ：武器が当たる・風を切る・弾く音／海・風・火・水／足音。ほかに、打った鐘（bell が自分で鳴らす）と、主の戦いの曲。
//  声・息・革や布の擦れ・仕掛けの噴き出し・泡・画面の合図は、呼ばれても鳴らさない。通す物を足す時は、ここにだけ書く
const TOORU = /^(swing\\/|guard\\/|impact\\/((flesh|metal|stone|wood)_|(crit|crit_out|stagger|slam)$)|step\\/(grass|gravel|iron|land|mud|salt|sand|snow|stone|wade|wood)$|water\\/(wave|splash|plunge)$|world\\/(fire|arrow_by|arrow_hit|bow_draw|bow_loose)$|amb\\/tide_(rise|fall)$|work\\/keys$)/;
const KAWARI = { 'koka/uke_kara': 'guard/metal', 'koka/haji_ki': 'guard/wood', 'koka/haji_tsuyo': 'guard/parry', 'koka/haji_kara': 'guard/parry' }; // 相手ごとに作り分けていた弾きの音は、元の録音へ
const NAI = /^(v_|koka|naga|uta|nushi|ato|pf_|l_|body|ashi|arms|world|place)/; // 鳴らさない束は、読みもしない
export class Audio {
"""),
("  play(n, o = {}) {\n","  play(n, o = {}) {\n    n = KAWARI[n] ?? n; if (!TOORU.test(n)) return null;\n"),
("  _pack(p) { const q","  _pack(p) { if (NAI.test(p)) return Promise.resolve(); const q"),
("Promise.all(['body', 'ashi', 'arms', 'world']","Promise.all(['nama']"),
("  noise(d, f0, f1, g = .1, q = 1, type, w = 0) { if (!this.ok) return;","  noise(d, f0, f1, g = .1, q = 1, type, w = 0) { return; if (!this.ok) return;"),
("  tone(f, f1 = f, d = .1, g = .05, type, w = 0) { if (!this.ok) return;","  tone(f, f1 = f, d = .1, g = .05, type, w = 0) { return; if (!this.ok) return;"),
('get mu() { return this.A.ok !== false; }','get mu() { return true; /* 計算で作る音は、録音が届く前でも鳴らさない */ }'),
("  bellHold(k, o) { if (!this.c) return;","  bellHold(k, o) { return; if (!this.c) return;"),
("  voices(n = 0) { const c = this.c; if (!c) return;","  voices(n = 0) { return; const c = this.c; if (!c) return; /* 海鳴りを細い共鳴で和音に濾していた。自然に聞こえないのでやめた */"),
("  track(id, o = {}) {\n","  track(id, o = {}) {\n    if (!/_p\\d$/.test(id)) return null; // 曲は、主の戦いだけ\n"),
("  sting(id) { const m","  sting(id) { if (!/_end$|^victory$/.test(id)) return false; const m"),
("  _fushi(x, now, teki) { const p","  _fushi(x, now, teki) { return; const p"),
("  title() { if (!this.ok) { this.ready?.then(() => this.ok && this.track('title')); return; } this.track('title', { in: 1.2 }); }","  title() { if (!this.ok) { this.ready?.then(() => this.ok && this.title()); return; } for (const [n, v] of [['sea', .5], ['wind', .45]]) if (this.bedI[n]) (this.beds[n] ??= new Bed(this, this.bedI[n], this.amb_)).set(v * this.vol.amb, 9000, 0, 1.6); } // 題名は、海と風だけ"),
("b.set(v * this.vol.amb, fc, pan); }","b.set(v * this.vol.amb * 1.7, fc, pan); }"),
("shio: { bed: [['wind', 1], ['hiss', .5]]","shio: { bed: [['wind', 1.05]]"),("shimo: { bed: [['wind', 1.1], ['hiss', .6]]","shimo: { bed: [['wind', 1.2]]"), # 高いサーッという音だけの下地はやめる
("ashi: { bed: [['marsh', 1], ['wind', .35]]","ashi: { bed: [['marsh', 2.4], ['wind', .9]]"),
("kuro: { bed: [['wind', .8], ['ember', .7], ['deep', .8]]","kuro: { bed: [['wind', .95], ['deep', .6]]"),
])
