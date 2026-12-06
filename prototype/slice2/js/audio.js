// audio.js：音楽と効果音（全部 WebAudio で合成。外部素材なし）。docs/59 の契約。音の方針は docs/75 §10（新海調：夕方の街の空気を床に、透明な響きの曲、手応えは澄んだ金属・風・布）。
// 構成：床＝環境音（風・街のざわめき・遠い踏切・カラス・遠い電車）。曲＝ピアノ風の減衰音（1音ごとのノード）＋常駐の楽器（パッド・弦・低音・軽い打ち物・笛）を 16分の格子で自動化。
// 勢いの段で層が増える（鈍＝パッドとピアノだけ → 閃＝全部 → 凪＝低域を抜いた高い所だけ）。入力の音は即時（格子へは寄せない）。音程はその時の和音の音から選ぶ。
(() => {
  const R = window.RIDE, A = R.audio;
  let ctx = null, master = null, outNode = null, musicBus = null, musicLP = null, musicHP = null, duckG = null, mIn = null, mSend = null, sfxBus = null, cerG = null, ambG = null, ambSend = null;
  let ambSendV = null, delayIn = null, noiseBuf = null, brownBuf = null, pianoWave = null, timer = null;
  let vol = { music: 0.7, sfx: 0.9 }, hidden = false, unlocked = false;
  const live = () => !!ctx && (ctx.state === 'running' || !!A._offline);   // A._offline＝試験（OfflineAudioContext で刻みながら描く）
  const ROOT = 50;                                   // D3。調は ニ長調（D E F# G A B C#）
  const PENT = [0, 2, 4, 7, 9];                      // 長調ペンタトニック（D E F# A B）＝笛の旋律
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const pd = (d) => PENT[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5);
  const _ = null, rnd = (a, b) => a + Math.random() * (b - a);
  // ステージ1（凪の坂、docs/78 §26、docs/87 §7.3）：床に 蝉・遠い工事・風鈴を足し、風の強さ（R.windLevel、wind_state.js）で床を動かす。全部 ambG → sfxBus（効果音の音量と消音スイッチに従う）
  const S1 = ((R.query || new URLSearchParams(location.search)).get('stage') || '') === '1';
  // ステージ2（西日の通り、docs/78 §33、docs/87 §7.3）：祭り前のざわめき（準備の声と物音）・遠い太鼓・蝉（アブラゼミ）からひぐらしへ（夕→かたわれ時の進み R.s2.dusk、stage2.js）。風鈴は風の強さで。ボスの戦いでは太鼓は鳴らない（町の人は空を見上げている）
  const S2 = ((R.query || new URLSearchParams(location.search)).get('stage') || '') === '2';
  // ステージ4（灯の消える街、docs/78 §36、docs/87 §7.3）：夜の雨（屋根・シート・金物に当たる雨の床）・強い風の唸り（細い帯が高く鳴る）・シートのはためき・足場の金物の軋み・遠い雷（稲光の後、控えめに）。全部 ambG → sfxBus。風の強さ R.windLevel は 0.6〜1
  const S4 = ((R.query || new URLSearchParams(location.search)).get('stage') || '') === '4';
  // ステージ3（河川敷と鉄橋、docs/78 §35、docs/87 §7.3）：川の流れ（低い帯＋瀬の高い帯）・虫（高い帯を細かく震わせる。宵に進むと鈴虫の高さへ）・遠い電車（鉄橋を渡る低い唸りと継ぎ目の音。bus 's3:train'）・踏切の警報（電車の前後）
  const S3 = ((R.query || new URLSearchParams(location.search)).get('stage') || '') === '3';
  const windL = () => ((S1 || S2 || S3 || S4) && typeof R.windLevel === 'number' ? R.windLevel : 0);
  const duskL = () => (S2 && R.s2 ? R.s2.dusk : 0), bossNow = () => !!(S2 && R.s2 && R.s2.set >= 10);
  let tellT = -9;   // 予兆の音（ガラスの一音）を鳴らした時刻：軒の風鈴はその前後で鳴らさない（予兆と取り違えない）

  // ── 和音（r＝低音の根音、t＝和音の音（低い順）。どちらも D からの半音） ──
  const CH = {
    D: { r: 0, t: [0, 4, 7, 12] }, Dadd9: { r: 0, t: [0, 4, 7, 14] }, Bm7: { r: -3, t: [-3, 0, 4, 7] }, Gmaj7: { r: 5, t: [0, 4, 5, 9] },
    A: { r: 7, t: [-1, 2, 7, 9] }, Asus: { r: 7, t: [0, 2, 7, 9] }, Fsm7: { r: 4, t: [-1, 2, 4, 7] }, Em7: { r: 2, t: [-3, 0, 2, 5] },
  };
  const P = (s) => s.split('').map((c) => (c === '.' ? 0 : c === 'x' ? 1 : c === 'o' ? 0.55 : c === 'O' ? 1.3 : 0.3));
  // ── 型 ──
  // ピアノ（16分×16。数＝和音の音の番号、4 以上は1オクターブ上）
  const PNO = {
    q: [0, _, _, _, 2, _, _, _, 3, _, _, _, 1, _, _, _],                  // 4分（鈍）
    e: [0, _, 2, _, 3, _, 1, _, 2, _, 3, _, 4, _, 3, _],                  // 8分（研）
    s: [0, 1, 2, 4, 2, 1, 3, 4, 0, 1, 2, 4, 5, 4, 3, 2],                  // 16分（冴・閃）
    hi: [4, 6, 5, 7, 6, 5, 4, 6, 4, 6, 5, 8, 7, 6, 5, 6],                 // 16分・高い所（凪）
    sparse: [0, _, _, _, _, _, 2, _, _, _, 3, _, _, _, _, _],             // まばら（負け・終わり）
  };
  // 低音（[位置, 長さ(16分), 1＝オクターブ上]）
  const BASS = { whole: [[0, 16, 0]], half: [[0, 8, 0], [8, 8, 0]], drive: [[0, 6, 0], [6, 2, 1], [8, 6, 0], [14, 2, 1]], boss: [[0, 3, 0], [3, 3, 0], [6, 2, 1], [8, 3, 0], [11, 3, 0], [14, 2, 1]] };
  // 笛の旋律（[16分の位置(4小節=64), ペンタトニックの段(5=D5), 長さ]）。長い音は必ずその小節の和音の音
  const LEAD = {
    hook: [[0, 5, 3], [3, 6, 3], [6, 7, 10], [16, 8, 3], [19, 7, 3], [22, 5, 10], [32, 4, 3], [35, 5, 3], [38, 7, 6], [44, 6, 4], [48, 5, 8], [56, 6, 4], [60, 4, 4]],
    duel: [[0, 7, 4], [4, 6, 2], [6, 5, 2], [8, 4, 6], [14, 5, 2], [16, 6, 4], [20, 5, 2], [22, 6, 2], [24, 8, 6], [30, 7, 2],
      [32, 7, 4], [36, 6, 2], [38, 5, 2], [40, 6, 6], [46, 4, 2], [48, 5, 6], [54, 4, 2], [56, 3, 4], [60, 4, 2], [62, 5, 2]],
    boss: [[0, 9, 2], [2, 8, 2], [4, 7, 4], [8, 8, 2], [10, 7, 2], [12, 5, 4], [16, 7, 2], [18, 8, 2], [20, 9, 6], [26, 8, 2], [28, 7, 4],
      [32, 10, 4], [36, 9, 2], [38, 8, 2], [40, 7, 6], [46, 8, 2], [48, 6, 4], [52, 7, 2], [54, 8, 2], [56, 6, 8]],
  };
  // 気分。lv＝層の音量（pad パッド／str 弦／bass 低音／kick 柔らかい胴／rim 縁打ち／shk シェイカー／pno ピアノ／lead 笛）
  const MOODS = {
    title: { bpm: 80, swing: 0.1, prog: ['Dadd9', 'Bm7', 'Gmaj7', 'Asus'], pno: 'e', pnoOct: 1, bass: 'whole', kick: P('................'), rim: P('................'), shk: P('................'), lead: 'hook',
      lv: { pad: 0.8, str: 0.5, bass: 0.5, kick: 0, rim: 0, shk: 0, pno: 0.7, lead: 0.5 }, cut: 1400 },
    run: { bpm: 100, swing: 0.06, prog: ['Gmaj7', 'A', 'Fsm7', 'Bm7'], pno: 's', pnoOct: 1, bass: 'drive', kick: P('x.......x.......'), rim: P('....x.......x...'), shk: P('xoo.xoo.xoo.xoo.'), lead: null,
      lv: { pad: 0.6, str: 0.6, bass: 0.8, kick: 0.8, rim: 0.6, shk: 0.6, pno: 0.8, lead: 0 }, cut: 2200 },
    duel: { bpm: 104, swing: 0.05, prog: ['Gmaj7', 'A', 'Fsm7', 'Bm7'], pno: 's', pnoOct: 1, bass: 'drive', kick: P('x.......x.....o.'), rim: P('....x.......x...'), shk: P('xooxxooxxooxxoox'), lead: 'duel',
      lv: { pad: 0.6, str: 0.7, bass: 0.85, kick: 0.9, rim: 0.7, shk: 0.6, pno: 0.85, lead: 0.6 }, cut: 2600 },
    boss: { bpm: 112, swing: 0, prog: ['Bm7', 'Gmaj7', 'D', 'A'], pno: 's', pnoOct: 1, bass: 'boss', kick: P('x.....o.x.....o.'), rim: P('....x.......x..o'), shk: P('xooxxooxxooxxoox'), lead: 'boss',
      lv: { pad: 0.6, str: 0.8, bass: 0.9, kick: 1, rim: 0.8, shk: 0.65, pno: 0.85, lead: 0.65 }, cut: 3000 },
    win: { bpm: 92, swing: 0.08, prog: ['D', 'A', 'Bm7', 'Gmaj7'], pno: 'e', pnoOct: 1, bass: 'half', kick: P('x.......x.......'), rim: P('....o.......o...'), shk: P('x.o.x.o.x.o.x.o.'), lead: 'hook', leadUp: 12,
      lv: { pad: 0.7, str: 0.8, bass: 0.7, kick: 0.6, rim: 0.4, shk: 0.4, pno: 0.8, lead: 0.55 }, cut: 2600 },
    lose: { bpm: 72, swing: 0, prog: ['Bm7', 'Gmaj7', 'Em7', 'Fsm7'], pno: 'sparse', pnoOct: 1, bass: 'whole', kick: P('................'), rim: P('................'), shk: P('................'), lead: null,
      lv: { pad: 0.7, str: 0.4, bass: 0.4, kick: 0, rim: 0, shk: 0, pno: 0.6, lead: 0 }, cut: 900 },
    end: { bpm: 76, swing: 0.08, prog: ['Gmaj7', 'A', 'Fsm7', 'Bm7'], pno: 'sparse', pnoOct: 1, bass: 'whole', kick: P('................'), rim: P('................'), shk: P('................'), lead: 'hook',
      lv: { pad: 0.7, str: 0.6, bass: 0.4, kick: 0, rim: 0, shk: 0, pno: 0.6, lead: 0.45 }, cut: 1300 },
  };

  // ── 状態 ──
  let mood = 'title', pending = null, pendingFast = false, paused = false, step = 0, bar = 0, nextT = 0, s16 = 60 / 80 / 4, barsInMood = 0;
  const grid = [];                                   // 直近に予約した16分 {t, i(小節内の位置), s16, ch}
  // 勢いの段（docs/62 §3）。tier＝null は「段の仕組みなし」（気分の既定の編成）
  let tier = null, tierEvT = -9, cerT = -9, pfStreak = 0, chainN = 0, chainT = -9, duckLock = -9, ambOn = false, ambK = 0, ambMute = -9, passT = -9, bossT = -9, lpLock = -9;
  const fin = { t0: -9, cut: -9, ret: -9, forced: false };   // とどめ：cut＝音が抜ける時刻、ret＝全層が戻る小節頭
  const GAME = { run: 1, duel: 1, boss: 1 };          // 段が効く気分
  const TBPM = [96, 100, 104, 108, 112];
  // 段ごとの層（気分の lv に掛ける）と型。鈍＝パッド・ピアノ4分・低音／研＝＋シェイカー・胴・ピアノ8分／冴＝＋弦・縁打ち・ピアノ16分／閃＝＋笛、弦が明るい／凪＝低域を抜き、高いピアノ・弦・笛・シェイカーだけ
  const TL = [
    { pad: 1.1, str: 0, bass: 0.7, kick: 0, rim: 0, shk: 0, pno: 1, lead: 0, pno_: 'q', bass_: 'whole' },
    { pad: 1, str: 0, bass: 0.85, kick: 0.7, rim: 0, shk: 0.8, pno: 1, lead: 0, pno_: 'e', bass_: 'half' },
    { pad: 0.9, str: 1, bass: 1, kick: 1, rim: 1, shk: 1, pno: 1, lead: 0, pno_: 's', bass_: null },
    { pad: 0.9, str: 1.15, bass: 1, kick: 1, rim: 1, shk: 1.1, pno: 1, lead: 1, pno_: 's', bass_: null, up2: 1 },
    { pad: 1.3, str: 1.4, bass: 0, kick: 0, rim: 0, shk: 0.9, pno: 1.1, lead: 1.2, pno_: 'hi', bass_: null }];
  const WIND = [[0.07, 420], [0.09, 560], [0.115, 760], [0.14, 1000], [0.16, 1300]];   // 風の床：[音量, 帯の中心Hz]。段で強く・高く（前へ進む速さ）
  const tempoOn = () => !(R.query && R.query.get('tempo') === '0') && !(R.cfg && R.cfg.tempoShift === false);
  const tiered = () => tier != null && !!GAME[mood];
  const TG = [0.8, 0.86, 0.93, 1, 1.05];             // 段ごとの曲の音量（層が増えるほど少し大きく）
  const musicGain = () => vol.music * vol.music * (paused ? 0.4 : 1) * (tiered() ? TG[tier] : 1);
  const moodBpm = () => (tiered() && tempoOn() ? TBPM[tier] : MOODS[mood].bpm);
  const curLv = () => { const M = MOODS[mood]; if (!tiered()) return { lv: M.lv, pno: M.pno, bass: M.bass, up2: 0 }; const T = TL[tier], lv = {}; for (const k in M.lv) lv[k] = M.lv[k] * T[k]; if (T.lead && !lv.lead) lv.lead = 0.55 * T.lead; return { lv, pno: T.pno_, bass: T.bass_ || M.bass, up2: T.up2 || 0, top: tier === 4 }; };
  A.bpm = 80; A.mood = 'title';
  Object.defineProperty(A, 'beat', { configurable: true, get() {
    if (live() && grid.length) {
      const now = ctx.currentTime; let g = grid[0];
      for (let k = grid.length - 1; k >= 0; k--) if (grid[k].t <= now) { g = grid[k]; break; }
      const b = ((g.i % 4) + (now - g.t) / g.s16) / 4; return ((b % 1) + 1) % 1;
    }
    return ((performance.now() / 1000) * A.bpm / 60) % 1;
  } });

  // ── 部品 ──
  const V = {};
  function gainNode(v, dest) { const g = ctx.createGain(); g.gain.value = v; if (dest) g.connect(dest); return g; }
  function oscNode(type, f, dest, det) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det; o.connect(dest); o.start(); return o; }
  function filt(type, f, q, dest) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q == null ? 0.7 : q; if (dest) b.connect(dest); return b; }
  function panNode(p, dest) { if (!ctx.createStereoPanner) return dest; const n = ctx.createStereoPanner(); n.pan.value = p; n.connect(dest); return n; }
  function loopNoise(dest, buf) { const n = ctx.createBufferSource(); n.buffer = buf || noiseBuf; n.loop = true; n.connect(dest); n.start(0, Math.random() * 3); return n; }
  function lfo(f, depth, param) { const o = ctx.createOscillator(); o.frequency.value = f; const g = gainNode(depth, null); o.connect(g); g.connect(param); o.start(); return o; }
  // 残響の応答（作って畳み込む）：雑音 × 指数の減衰、時間とともに高域が先に消える（空気の吸収）。pre＝初期反射までの間
  function mkIR(sec, pre, lp0, lp1, seed) {
    const sr = ctx.sampleRate, n = Math.round(sr * sec), b = ctx.createBuffer(2, n, sr); let s = seed || 7;
    const rr = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / sr; if (t < pre) { d[i] = 0; continue; } const u = (t - pre) / (sec - pre), fc = lp0 * Math.pow(lp1 / lp0, u), a = 1 - Math.exp(-2 * Math.PI * fc / sr); y += a * (rr() - y); d[i] = y * Math.pow(1 - u, 2.2) * Math.exp(-u * 2.5); } }
    return b;
  }

  function build() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    // 消音スイッチに従う（docs/01 2026-12-01）：iOS の Audio Session を ambient に（他のアプリの音とも混ざる）。<audio> を鳴らして消音を破る手は使わない
    try { if (!A._mkctx && navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { /* 古い Safari には無い */ }
    ctx = A._mkctx ? A._mkctx() : new AC({ latencyHint: 'interactive' });
    // 出口：master → 軟らかい天井（tanh。入力が ±1 を超えても出力は 0.97 で止まる＝クリップしない）→ 出力
    // 圧縮は曲の側だけに置く（DynamicsCompressor は先読みで約 6ms 遅れる。効果音をくぐらせると入力から音までが遅れる）
    const shaper = ctx.createWaveShaper(), curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = (i / 511.5) - 1; curve[i] = Math.tanh(x * 1.1) / Math.tanh(1.1) * 0.97; }
    shaper.curve = curve; shaper.connect(ctx.destination);
    master = gainNode(0, gainNode(0.8, shaper)); outNode = shaper;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -24; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25; comp.connect(master);
    const sr = ctx.sampleRate, nl = sr * 4;
    noiseBuf = ctx.createBuffer(1, nl, sr); { const d = noiseBuf.getChannelData(0); for (let i = 0; i < nl; i++) d[i] = Math.random() * 2 - 1; }
    brownBuf = ctx.createBuffer(1, nl, sr); { const d = brownBuf.getChannelData(0); let y = 0, mx = 0; for (let i = 0; i < nl; i++) { y = (y + 0.02 * (Math.random() * 2 - 1)) * 0.998; d[i] = y; mx = Math.max(mx, Math.abs(y)); } for (let i = 0; i < nl; i++) d[i] /= mx; }
    { const n = 14, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) im[k] = Math.pow(k, -1.25) * (k % 2 ? 1 : 0.7) * (k > 7 ? 0.5 : 1); pianoWave = ctx.createPeriodicWave(re, im); }   // ピアノ風の倍音（偶数次をやや弱く）
    // 曲：mIn（乾いた音）＋残響 → LP → HP（低域を抜く）→ ダック → 音量
    musicLP = filt('lowpass', 18000, 0.5, null); musicBus = gainNode(vol.music, comp);
    musicHP = filt('highpass', 20, 0.5, null); duckG = gainNode(1, musicBus); musicLP.connect(musicHP); musicHP.connect(duckG);
    mIn = gainNode(0.4, musicLP); mSend = gainNode(1, null);
    const revM = ctx.createConvolver(); revM.buffer = mkIR(2.6, 0.012, 7000, 900, 11); mSend.connect(revM); revM.connect(V.revMOut = gainNode(0.6, musicLP));
    // 付点8分の遅延（ピアノと笛に薄く）。残響へも送る
    const dl = ctx.createDelay(1); dl.delayTime.value = s16 * 3; const fb = gainNode(0.28, null), dlp = filt('lowpass', 3000, 0.5, null), dOut = gainNode(0.35, mIn);
    delayIn = gainNode(1, dl); dl.connect(dlp); dlp.connect(fb); fb.connect(dl); dlp.connect(dOut); dOut.connect(mSend); V.delay = dl;
    // 効果音：sfxBus（音量）→ master。短い残響へ少し送る（I09「残響ほどほど」）
    sfxBus = gainNode(vol.sfx, master); cerG = gainNode(1, sfxBus);
    const revS = ctx.createConvolver(); revS.buffer = mkIR(0.9, 0.006, 6000, 1500, 23); const sSend = gainNode(0.12, revS); sfxBus.connect(sSend); revS.connect(gainNode(0.7, master));
    // 床（環境音）：ambG → sfxBus。遠い物は ambSend（残響を多め）へも
    // 遠い物の残響への送り（ambSend）も効果音の音量に従わせる（前は revS へ直に入り、効果音の音量 0 でも残響だけ聞こえた。docs/78 §26 で測って見つけた）
    ambSendV = gainNode(vol.sfx * vol.sfx * 1.1, revS); ambG = gainNode(0, sfxBus); ambSend = gainNode(1, ambSendV);
    const layer = (name, v) => { V[name + 'L'] = gainNode(v, mIn); return V[name + 'L']; };
    // パッド（4声、三角波＋正弦。柔らかく、ゆっくり息をする）
    { const L = layer('pad', 0), breath = gainNode(1, L), f = filt('lowpass', 1200, 0.5, breath); V.pad = [0, 1, 2, 3].map((i) => [oscNode('triangle', 220, gainNode(0.13, f), (i - 1.5) * 5), oscNode('sine', 220, gainNode(0.1, f), -(i - 1.5) * 4)]); V.padF = f; V.breath = breath;
      lfo(0.07, 180, f.frequency); const s = gainNode(0.5, mSend); L.connect(s); }
    // 弦（4声×鋸歯2本、ゆるい LP、ビブラート。和音ごとにふくらむ）
    { const L = layer('str', 0), g = gainNode(0, L), f = filt('lowpass', 1500, 0.4, g); V.str = [0, 1, 2, 3].map((i) => { const pn = panNode((i - 1.5) * 0.35, f); return [oscNode('sawtooth', 220, gainNode(0.05, pn), -7), oscNode('sawtooth', 220, gainNode(0.05, pn), 7)]; });
      const vib = ctx.createOscillator(); vib.frequency.value = 5.2; const vg = gainNode(6, null); vib.connect(vg); V.str.forEach((p) => p.forEach((o) => vg.connect(o.detune))); vib.start();
      V.strG = g; V.strF = f; const s = gainNode(0.9, mSend); L.connect(s); }
    // 低音（正弦＋三角波。丸い）
    { const L = layer('bass', 0), g = gainNode(0, L), f = filt('lowpass', 420, 0.8, g); V.bassA = oscNode('sine', 73, gainNode(0.45, f)); V.bassB = oscNode('triangle', 73, gainNode(0.5, f)); V.bassG = g; }
    // 柔らかい胴（キックの代わり。低く短く丸い）
    { const L = layer('kick', 0), g = gainNode(0, L), f = filt('lowpass', 400, 0.5, g); V.kickO = oscNode('sine', 60, f); V.kickG = g; }
    // 縁打ち（スネアの代わり。小さく乾いた木の音＋短い雑音）
    { const L = layer('rim', 0), g = gainNode(0, panNode(-0.1, L)), bp = filt('bandpass', 1900, 1.4, g); loopNoise(bp); const tg = gainNode(0, L); V.rimO = oscNode('triangle', 820, filt('bandpass', 820, 3, tg)); V.rimG = g; V.rimTG = tg; const s = gainNode(0.6, mSend); L.connect(s); }
    // シェイカー（高い雑音の粒）
    { const L = layer('shk', 0), g = gainNode(0, panNode(0.3, L)), hp = filt('highpass', 6500, 0.6, g); loopNoise(hp); V.shkG = g; }
    // ピアノ（1音ごとのノード）の行き先
    { const L = layer('pno', 0); V.pnoBus = L; const s = gainNode(0.75, mSend); L.connect(s); const d = gainNode(0.22, delayIn); L.connect(d); }
    // 笛（正弦＋三角波、遅れてかかるビブラート）
    { const L = layer('lead', 0), g = gainNode(0, panNode(0.12, L)), f = filt('lowpass', 3200, 0.6, g); V.leadA = oscNode('sine', 440, gainNode(0.6, f)); V.leadB = oscNode('triangle', 440, gainNode(0.25, f), 4); V.leadG = g;
      const vib = ctx.createOscillator(); vib.frequency.value = 5.4; V.leadVib = gainNode(0, null); vib.connect(V.leadVib); V.leadVib.connect(V.leadA.detune); V.leadVib.connect(V.leadB.detune); vib.start();
      const n = gainNode(0, g), nf = filt('bandpass', 2400, 1.2, n); loopNoise(nf); V.leadBreath = n;   // 息の音
      const s = gainNode(0.9, mSend); g.connect(s); const d = gainNode(0.3, delayIn); g.connect(d); }
    // 床：風（低い唸り＋高い葉擦れ）、街のざわめき、遠い電車の転がり、近くを抜ける空気2声（左右）。全部 常駐ノードの自動化
    { const gust = gainNode(1, ambG), wg = gainNode(0, gust), wf = filt('bandpass', 500, 0.6, wg); loopNoise(wf, brownBuf); V.windG = wg; V.windF = wf; lfo(0.13, 90, wf.frequency); lfo(0.05, 0.3, gust.gain); lfo(0.017, 0.15, gust.gain);   // 突風：ゆっくり2つの揺れ
      const lgu = gainNode(1, ambG), lg = gainNode(0, lgu), lf = filt('highpass', 3200, 0.5, filt('lowpass', 7500, 0.5, panNode(-0.4, lg))); loopNoise(lf); V.leafG = lg; lfo(0.23, 0.4, lgu.gain);
      const mg = gainNode(0, ambG), mf = filt('bandpass', 380, 0.5, panNode(0.35, mg)); const mf2 = filt('lowpass', 900, 0.5, mf); loopNoise(mf2); V.murG = mg; mg.connect(ambSend);
      const rg = gainNode(0, ambG), rf = filt('lowpass', 240, 0.7, filt('highpass', 70, 0.7, rg)); loopNoise(rf, brownBuf); V.rumG = rg; rg.connect(ambSend);
      V.pass = [-0.85, 0.85].map((p) => { const g = gainNode(0, panNode(p, ambG)), f = filt('bandpass', 1800, 1.4, g); loopNoise(f); return { g, f }; }); }
    // 車輪の転がり（docs/81 §4.2、docs/78 §24）：ウレタンの車輪が路面を転がる低い唸り（茶色の雑音を帯域で）＋骨材のざらつき（高い帯）。流速（R.roll.v）で音量と高さが上がる。宙では消える。床（ambG→sfxBus）に乗る＝効果音の音量の設定と消音スイッチに従う
    { const rg = gainNode(0, panNode(0.05, ambG)), rf = filt('bandpass', 170, 0.9, rg); loopNoise(rf, brownBuf); V.rollG = rg; V.rollF = rf;
      const gg = gainNode(0, panNode(0.05, ambG)), gf = filt('bandpass', 2400, 0.8, gg); loopNoise(gf); V.gritG = gg; V.gritF = gf; }
    V.amb = { cross: -1, crossEnd: -1, crossNext: 0, crossK: 0, crow: 0, train: -1, trainEnd: -1, trainNext: 0, clack: 0, mur: 0, init: false };
    if (S1 || S2) {   // 蝉（アブラゼミ風の「ジー」＝高い帯の雑音を細かく揺らす、左右 2 群）と遠い工事の低い唸り。蝉は風が強まるほど遠のく（音量と高域が下がる）
      const cg = gainNode(0, ambG), clp = filt('lowpass', 9000, 0.5, cg); V.cicG = cg; V.cicLP = clp;
      [[-0.55, 4300, 47], [0.6, 3700, 61]].forEach(([pn, f, am]) => { const g = gainNode(0.5, panNode(pn, clp)), bp = filt('bandpass', f, 1.6, g); loopNoise(bp); lfo(am, 0.32, g.gain); lfo(0.07 + Math.random() * 0.05, 0.12, g.gain); });
      const hg = gainNode(0, ambG), hf = filt('lowpass', 120, 0.7, hg); loopNoise(hf, brownBuf); hg.connect(ambSend); V.conG = hg;
      V.s1 = { minmin: 0, clank: 0, furin: 0, first: false, init: false, nFurin: 0, nMin: 0, nClank: 0, taiko: 0, higu: 0, voice: 0, nTaiko: 0, nHigu: 0, nVoice: 0 }; A.s1 = V.s1;   // 数（確かめ用：tools/stage1audio.js・stage2audio.js）
      if (S2) { const fg = gainNode(0, ambG), ff = filt('bandpass', 620, 0.7, filt('lowpass', 1500, 0.5, panNode(-0.2, fg))); loopNoise(ff); fg.connect(ambSend); lfo(0.29, 0.5, fg.gain); lfo(0.07, 0.3, fg.gain); V.festG = fg; V.festF = ff; }   // 祭り前のざわめき（人の声の帯の雑音をゆっくり揺らす）
    }
    if (S3) {   // 川：低い流れ（ゆっくり揺れる）と瀬の高い帯、虫：高い 2 本の帯を速く震わせる
      const rg = gainNode(0, panNode(-0.35, ambG)), rf = filt('lowpass', 520, 0.6, filt('highpass', 90, 0.5, rg)); loopNoise(rf); lfo(0.13, 0.25, rg.gain); rg.connect(ambSend); V.riverG = rg;
      const sg = gainNode(0, panNode(-0.3, ambG)), sf = filt('bandpass', 2600, 0.8, sg); loopNoise(sf); lfo(0.31, 0.3, sg.gain); V.riverSG = sg;
      const ig = gainNode(0, panNode(0.4, ambG)), ia = gainNode(1, ig), io = ctx.createOscillator(); io.type = 'sine'; io.frequency.value = 4300; lfo(0.09, 260, io.frequency); lfo(9.5, 0.5, ia.gain); lfo(0.23, 0.4, ig.gain); io.connect(ia); io.start(); V.insG = ig; V.insO = io;
      V.s3 = { train: 0, bell: 0, nTrain: 0, nBell: 0 }; A.s3 = V.s3; }
    if (S4) {   // 雨の床（白い雑音を帯で：高い粒の雨＋屋根や金物に当たる中の帯）、風の唸り（Q の高い帯を風で揺らす）、シートのはためき（帯域雑音を細かく切る）
      const rg = gainNode(0, ambG), rf = filt('lowpass', 9500, 0.5, filt('highpass', 1400, 0.5, rg)); loopNoise(rf); lfo(0.11, 0.1, rg.gain); V.rainG = rg; rg.connect(ambSend);
      const mg = gainNode(0, panNode(-0.15, ambG)), mf = filt('bandpass', 2300, 0.9, mg); loopNoise(mf); lfo(0.37, 0.25, mg.gain); V.rainMG = mg;
      const hg = gainNode(0, ambG), hf = filt('bandpass', 460, 7, hg); loopNoise(hf); lfo(0.19, 160, hf.frequency); lfo(0.043, 90, hf.frequency); lfo(0.07, 0.4, hg.gain); hg.connect(ambSend); V.howlG = hg; V.howlF = hf;
      const fg = gainNode(0, panNode(0.3, ambG)), fa = gainNode(1, fg), ff = filt('bandpass', 700, 0.8, fa); loopNoise(ff); lfo(7.3, 0.45, fa.gain); lfo(2.1, 0.3, fa.gain); lfo(0.23, 0.5, fg.gain); V.flapG = fg;
      V.s4 = { creak: 0, clank: 0, flap: 0, nCreak: 0, nClank: 0, nFlap: 0, nThunder: 0, init: false }; A.s4 = V.s4; }
    A.ctx = ctx; A.master = outNode; A.musicBus = musicBus; A.sfxBus = sfxBus;
    return true;
  }

  // ── 予約（常駐ノードの自動化） ──
  const env = (p, t, peak, a, hold, rel) => { p.setTargetAtTime(peak, t, a); p.setTargetAtTime(0, t + hold, rel); };
  function kick(t, v) { const f = V.kickO.frequency; f.cancelScheduledValues(t); f.setValueAtTime(160, t); f.exponentialRampToValueAtTime(62, t + 0.07); env(V.kickG.gain, t, 0.5 * v, 0.003, 0.05, 0.07);
    const p = V.breath.gain; p.setTargetAtTime(0.72, t, 0.01); p.setTargetAtTime(1, t + 0.05, 0.16); }   // パッドを少しだけ息継ぎさせる（ポンプは浅く）
  function rim(t, v) { env(V.rimG.gain, t, 0.22 * v, 0.001, 0.008, 0.02); env(V.rimTG.gain, t, 0.5 * v, 0.001, 0.006, 0.03); }
  function shk(t, v) { env(V.shkG.gain, t, 0.2 * v, 0.006, 0.012, 0.025); }
  function bassNote(t, m, len) { const f = hz(m); V.bassA.frequency.setTargetAtTime(f, t, 0.006); V.bassB.frequency.setTargetAtTime(f, t, 0.006); env(V.bassG.gain, t, 0.5, 0.012, Math.max(0.05, len - 0.03), 0.05); }
  function leadNote(t, m, len) { const f = hz(m); V.leadA.frequency.setTargetAtTime(f, t, 0.018); V.leadB.frequency.setTargetAtTime(f, t, 0.018); env(V.leadG.gain, t, 0.3, 0.025, len, 0.09);
    const vb = V.leadVib.gain; vb.cancelScheduledValues(t); vb.setTargetAtTime(0, t, 0.01); if (len > 0.3) vb.setTargetAtTime(9, t + 0.22, 0.12);
    env(V.leadBreath.gain, t, 0.035, 0.01, 0.04, 0.05); }
  function padChord(t, ch, up) { const ts = ch.t; V.pad.forEach((p, i) => { const f = hz(ROOT + 12 + ts[i] + (i === 3 ? 0 : 0) + (up || 0)); p[0].frequency.setTargetAtTime(f, t, 0.05); p[1].frequency.setTargetAtTime(f * (i % 2 ? 1 : 0.5), t, 0.05); }); }
  function strChord(t, ch, hi, bright) { const ts = ch.t, sw = 60 / A.bpm * 4;
    V.str.forEach((p, i) => { const f = hz(ROOT + 12 + (hi ? 12 : 0) + ts[(i + 1) % 4] + (i === 3 ? 12 : 0)); p.forEach((o) => o.frequency.setTargetAtTime(f, t, 0.08)); });
    const g = V.strG.gain; g.setTargetAtTime(0.55, t, 0.06); g.setTargetAtTime(1, t + 0.1, 0.35); g.setTargetAtTime(0.7, t + sw * 0.6, 0.4);   // 弓を返す：小節頭で少し抜いて、ふくらむ
    V.strF.frequency.setTargetAtTime(bright ? 2600 : 1500, t, 0.3); }
  // ピアノ風の1音：周期波形＋1オクターブ上の正弦（わずかに高く＝伸びた調律）→ 明るさが落ちる LP → 2段の減衰（打鍵の山 → 長い減衰）
  function piano(t, m, v, len, dest) {
    const f = hz(m), o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), g2 = ctx.createGain();
    o1.setPeriodicWave(pianoWave); o1.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2; o2.detune.value = 4; g2.gain.value = 0.18;
    lp.type = 'lowpass'; lp.Q.value = 0.2; lp.frequency.setValueAtTime(Math.min(10000, f * (3 + 6 * v)), t); lp.frequency.setTargetAtTime(Math.min(6000, f * 1.6), t + 0.004, 0.35);
    const dec = Math.min(2.2, 1.3 * Math.pow(262 / f, 0.45)), L = Math.max(0.14, len), pk = 0.3 * v;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pk, t + 0.003); g.gain.setTargetAtTime(pk * 0.42, t + 0.003, 0.07); g.gain.setTargetAtTime(0, t + 0.12, dec); g.gain.setTargetAtTime(0, t + L, 0.16);
    o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(dest || V.pnoBus); o1.start(t); o2.start(t); const e = t + L + 0.9; o1.stop(e); o2.stop(e);
  }

  function applyMood(name, t) {
    mood = name; A.mood = name; A.bpm = moodBpm(); s16 = 60 / A.bpm / 4; barsInMood = 0;
    V.delay.delayTime.setTargetAtTime(s16 * 3, t, 0.05);
    applyLevels(t);
  }
  function applyLevels(t, tc) {
    const M = MOODS[mood], C = curLv();
    ['pad', 'str', 'bass', 'kick', 'rim', 'shk', 'pno', 'lead'].forEach((n) => { let v = C.lv[n] || 0; if (paused && (n === 'kick' || n === 'rim' || n === 'lead' || n === 'shk')) v *= 0.25;
      if (n === 'lead' && !tiered() && barsInMood < 4 && (mood === 'duel' || mood === 'boss')) v = 0; V[n + 'L'].gain.setTargetAtTime(v, t, tc || 0.12); });
    musicHP.frequency.setTargetAtTime(C.top ? 240 : 20, t, tc || 0.12);                 // 凪：低域を抜く
    V.padF.frequency.setTargetAtTime(paused ? 500 : M.cut, t, 0.2);
    musicBus.gain.setTargetAtTime(musicGain(), t, tc || 0.1);
    if (t >= lpLock) musicLP.frequency.setTargetAtTime(paused ? 700 : 18000, t, 0.12);
  }
  function schedStep(t) {
    const i = step % 16;
    if (pending && (i === 0 || (pendingFast && i % 4 === 0))) { if (i !== 0) { step = 0; } applyMood(pending, t); pending = null; pendingFast = false; bar = 0; return schedStep(t); }
    if (fin.forced && t >= fin.ret - 0.004) { fin.forced = false; if (i !== 0) { step = 0; bar++; barsInMood++; return schedStep(t); } }   // とどめ：戻りの拍を小節頭に付け替える（無音の間に小節を切り詰める）
    const M = MOODS[mood];
    if (i === 0) { if (barsInMood === 4) applyLevels(t);
      const nb = moodBpm(); if (nb !== A.bpm) { A.bpm = nb; s16 = 60 / nb / 4; V.delay.delayTime.setTargetAtTime(s16 * 3, t, 0.05); } }   // テンポは小節頭でだけ変える
    passBy(t, i);
    const C = curLv(), ch = CH[M.prog[bar % M.prog.length]];
    const sw = (i % 2) ? M.swing * s16 : 0, ts = t + sw;
    grid.push({ t, i, s16, ch }); if (grid.length > 12) grid.shift();
    if (i === 0) { padChord(t, ch); if (C.lv.str > 0) strChord(t, ch, C.top, !!C.up2 || C.top); }
    const fill = pending && i >= 12, last = (barsInMood % 8 === 7);
    if (C.lv.kick > 0 && M.kick[i] && !(last && i >= 8)) kick(ts, M.kick[i]);
    let rv = C.lv.rim > 0 ? M.rim[i] : 0; if (fill && C.lv.rim > 0) rv = 0.4 + (i - 12) * 0.12; else if (last && i >= 14 && C.lv.rim > 0) rv = Math.max(rv, 0.5);
    if (rv) rim(ts, rv);
    if (C.lv.shk > 0 && M.shk[i]) shk(ts, M.shk[i] * (C.top ? 0.7 : 1));
    if (C.bass && C.lv.bass > 0) for (const b of BASS[C.bass]) if (b[0] === i) bassNote(ts, ROOT - 12 + ch.r + (b[2] ? 12 : 0), s16 * b[1]);
    const pp = PNO[C.pno]; const a = pp && pp[i]; if (a != null && C.lv.pno > 0) {
      const oct = (C.up2 && barsInMood % 2 === 1 && i >= 8) ? 1 : 0, tl = ch.t.length, m = ROOT + 12 * (M.pnoOct || 1) + ch.t[a % tl] + 12 * (Math.floor(a / tl) + oct);
      const acc = i === 0 ? 1 : i % 4 === 0 ? 0.82 : 0.62, hum = 0.92 + Math.random() * 0.1;
      piano(ts + (i % 4 ? Math.random() * 0.004 : 0), m, acc * hum * (C.top ? 0.8 : 1), s16 * (C.pno === 'q' ? 4 : C.pno === 'e' ? 2.5 : 1.8));
      if (i === 0 && (C.pno === 'q' || C.pno === 'sparse' || C.pno === 'e')) piano(ts, ROOT + ch.r - (ch.r > 4 ? 12 : 0), 0.5, s16 * 8);   // 左手：根音を1つ
    }
    if (M.lead && C.lv.lead > 0) { const ph = LEAD[M.lead], pos = (bar % 4) * 16 + i; for (let k = 0; k < ph.length; k++) if (ph[k][0] === pos) { leadNote(ts, ROOT + 12 + (M.leadUp || 0) + pd(ph[k][1]), s16 * ph[k][2] * 0.9); break; } }
    step++; if (step % 16 === 0) { bar++; barsInMood++; }
  }
  let wakeN = 0;
  function pump() {
    if (!ctx || hidden) return;
    if (!live()) { if (unlocked && performance.now() - wakeN > 1200) { wakeN = performance.now(); try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) {} } return; }   // iOS：電話・Siri・アプリ切り替えの後は 'interrupted' のまま戻らないことがある。見えている間は 1.2 秒ごとに起こす
    unlocked = true;
    const now = ctx.currentTime; if (nextT < now - 0.02) { nextT = now + 0.03; grid.length = 0; }
    let guard = 0; while (nextT < now + 0.16 && guard++ < 16) { schedStep(nextT); nextT += s16; }
    autoMood();
    // 段は R.state.tier を見張る（バス 'tier' が来ない変化＝やり直し等は、儀式なしで層だけ替える）
    const st = R.state && R.state.tier; if (typeof st === 'number' && st !== tier && performance.now() - tierEvT > 250) { tier = Math.max(0, Math.min(4, st | 0)); A.tier = tier; applyLevels(now, 0.15); }
    if ((ambTick = (ambTick + 1) % 4) === 0) amb(now);
  }
  let ambTick = 0, cerD = -9, passN = 0;
  // 重い処理（景色の作り直し）の直前に呼ぶ：sec 秒先まで予約しておく（主スレッドが止まっても拍が抜けない）
  A.ahead = (sec) => { if (!live() || hidden) return; const now = ctx.currentTime, to = now + Math.min(1, sec || 0.5); if (nextT < now - 0.02) nextT = now + 0.03; let guard = 0; while (nextT < to && guard++ < 10) { schedStep(nextT); nextT += s16; } };
  // 進行の段階から気分を自動で選ぶ（他の担当が setMood を呼ばなくても鳴る。明示の setMood が優先）
  let lastPhase = '';
  function autoMood() {
    const ph = R.state && R.state.phase; if (!ph || ph === lastPhase) return; lastPhase = ph;
    if (ph === 'title') A.setMood('title'); else if (ph === 'intro') { if (mood === 'title' || mood === 'win' || mood === 'lose') A.setMood('run'); }
    else if (ph === 'duel') { if (mood === 'title' || mood === 'win' || mood === 'lose') A.setMood(R.state.enemy && R.state.enemy.kind === 'boss' ? 'boss' : 'duel'); }
  }

  // ── 床：夕方の街の空気（pump から 約8Hz、変化があったときだけ触る） ──
  // 風＝段と速さで強く高く（前へ進む）。ざわめき＝ゆっくり揺れる。遠い踏切・カラス・電車は、ときどき・小さく・遠く（残響を多めに）
  function amb(now) {
    if (!V.windG) return; const ph = R.state && R.state.phase, X = V.amb;
    const fight = !paused && (ph === 'duel' || ph === 'intro') && !!GAME[mood], floor = ph && ph !== 'boot', mute = now < ambMute;
    const tr = tier == null ? 1 : tier, ts = (R.cfg && R.cfg.tierSpeed && R.cfg.tierSpeed[tr]) || 1;
    let sp = fight ? Math.max(0.25, Math.min(1.5, (R.speedMul == null ? 1 : R.speedMul) / ts)) : 0.35; if (mute) sp *= 0.15;   // 止め（ヒットストップ）で風も引く。過速で吹く
    ambOn = fight && !mute;
    const base = !floor ? 0 : paused ? 0.35 : now < bossT ? 0.6 : now < fin.ret ? 0.55 : 1;
    if (!X.init) { X.init = true; X.crossNext = now + rnd(14, 26); X.crow = now + rnd(6, 12); X.trainNext = now + rnd(40, 70); }
    const WL = windL(), k = Math.round(sp * 12) + tr * 100 + (now < bossT ? 1000 : 0) + (fight ? 5000 : 0) + Math.round(base * 20) * 10000 + Math.round(WL * 40) * 1e6 + Math.round(duskL() * 10) * 1e10 + (bossNow() ? 1e12 : 0); if (k !== ambK) { ambK = k;
      ambG.gain.setTargetAtTime(base, now, 0.08);
      const w = fight ? WIND[tr] : [0.05, 380], wk = (S1 || S2) ? 0.2 + 0.8 * WL : 1;   // ステージ1：凪では風の床をほぼ消す（走る空気だけが残る）。風の強さで戻る
      V.windG.gain.setTargetAtTime(now < bossT ? 0 : w[0] * (0.35 + 0.65 * sp) * wk, now, 0.09); V.windF.frequency.setTargetAtTime(w[1] * (0.65 + 0.35 * Math.min(1.2, sp)) * ((S1 || S2) ? 0.8 + 0.3 * WL : 1), now, 0.12);
      V.leafG.gain.setTargetAtTime(now < bossT ? 0 : (S1 || S2) ? 0.0008 + 0.010 * Math.max(0, (WL - 0.15) / 0.85) : 0.0035 + (fight ? 0.002 * tr * sp : 0), now, 0.15);   // 葉擦れ：木が揺れ出す 0.15 から
      if (S1) { V.cicG.gain.setTargetAtTime(now < bossT ? 0 : 0.016 * (1 - 0.7 * WL) * (fight ? 0.8 : 1), now, 0.6); V.cicLP.frequency.setTargetAtTime(9000 - 5200 * WL, now, 0.6);
        V.conG.gain.setTargetAtTime(now < bossT ? 0 : 0.010 * (1 - 0.4 * WL), now, 0.8); }
      if (S2) { const du = duskL();   // 蝉：アブラゼミは日が傾くと止む（ひぐらしに替わる）。祭り前のざわめきは夕の始めが一番賑やか、ボスでは静か
        V.cicG.gain.setTargetAtTime(now < bossT ? 0 : 0.013 * (1 - 0.6 * WL) * (1 - Math.min(1, du * 1.7)) * (fight ? 0.8 : 1), now, 0.8); V.cicLP.frequency.setTargetAtTime(8200 - 4200 * WL, now, 0.6);
        V.conG.gain.setTargetAtTime(0, now, 0.8);
        if (V.festG) V.festG.gain.setTargetAtTime(now < bossT ? 0 : bossNow() ? 0.004 : (0.020 - 0.010 * du) * (fight ? 0.7 : 1), now, 1.2); } }
    if (S3 && V.riverG && k !== s3K) { s3K = k; const wl = windL(), q = now < bossT ? 0 : 1, eve = R.s3 ? R.s3.dusk : 0.5;   // 川は風で少し騒ぐ、虫は宵に進むほど高く・多く（風が強いと遠のく）
      V.riverG.gain.setTargetAtTime(q * (0.010 + 0.006 * wl) * (fight ? 0.8 : 1), now, 0.5); V.riverSG.gain.setTargetAtTime(q * (0.0025 + 0.004 * wl) * (fight ? 0.8 : 1), now, 0.5);
      V.insG.gain.setTargetAtTime(q * 0.0035 * (0.4 + 0.6 * Math.min(1, eve)) * (1 - 0.6 * wl) * (fight ? 0.7 : 1), now, 0.8); V.insO.frequency.setTargetAtTime(3900 + 900 * Math.min(1, eve), now, 1.5); }
    if (S4 && V.rainG && k !== s4K) { s4K = k; const wl = windL(), q = now < bossT ? 0 : 1;   // ステージ4の床：雨は常に（本降り）、風の唸りと布のはためきは風の強さで。ボスの入りの静けさでは黙る
      V.rainG.gain.setTargetAtTime(q * 0.014 * (fight ? 0.85 : 1), now, 0.4); V.rainMG.gain.setTargetAtTime(q * 0.006 * (fight ? 0.85 : 1), now, 0.4);
      V.howlG.gain.setTargetAtTime(q * (0.0012 + 0.0075 * Math.max(0, (wl - 0.4) / 0.6)) * (fight ? 0.8 : 1), now, 0.5); V.howlF.frequency.setTargetAtTime(380 + 340 * wl, now, 0.5);
      V.flapG.gain.setTargetAtTime(q * 0.010 * Math.max(0, (wl - 0.45) / 0.55) * (fight ? 0.7 : 1), now, 0.5); }
    roll(now, fight);
    if (!floor || paused) return;
    // 街のざわめき：0.6〜1.4 秒ごとに少し揺らす（同じ音の繰り返しにしない）
    if (now >= X.mur) { X.mur = now + rnd(0.6, 1.4); V.murG.gain.setTargetAtTime(rnd(0.012, 0.026) * (fight ? 0.7 : 1) * (S2 ? (bossNow() ? 0.4 : 1.5 - 0.6 * duskL()) : 1), now, 0.4); }
    // 遠い踏切（10〜14 秒鳴って止む。45〜95 秒ごと）
    if (X.crossEnd < 0 && now >= X.crossNext && now > bossT) { X.cross = now + 0.05; X.crossS = X.cross; X.crossEnd = now + rnd(9, 14); X.crossK = 0; X.crossP = rnd(-0.7, -0.3); }
    if (X.crossEnd > 0) { while (X.cross < now + 0.4 && X.cross < X.crossEnd) { const fade = Math.min(1, (X.cross - X.crossS) / 1.5, (X.crossEnd - X.cross) / 1.5); crossing(X.cross, X.crossK++, Math.max(0.15, fade), X.crossP); X.cross += 0.5 + (X.crossK % 2 ? 0.012 : 0); }
      if (X.cross >= X.crossEnd) { X.crossEnd = -1; X.crossNext = now + rnd(45, 95); } }
    // カラス（2〜3声、25〜60 秒ごと。昼の坂＝ステージ1では 2.5 倍まばら）
    if (S1) s1Events(now, fight); else if (S2) s2Events(now, fight); else if (S4) s4Events(now, fight); else if (S3) s3Events(now, fight);
    if (now >= X.crow) { X.crow = now + rnd(25, 60) * (S1 ? 2.5 : 1); const n = Math.random() < 0.5 ? 2 : 3, p = rnd(-0.8, 0.8), f = rnd(560, 680); for (let j = 0; j < n; j++) crow(now + 0.1 + j * rnd(0.55, 0.75), f * rnd(0.96, 1.04), p, j === n - 1 ? 0.8 : 1); }
    // 遠い電車（約 9 秒の通過。70〜140 秒ごと。控えめ）
    if (X.trainEnd < 0 && now >= X.trainNext && !S3) { X.train = now; X.trainEnd = now + 9; X.clack = now + 1.5; const g = V.rumG.gain; g.cancelScheduledValues(now); g.setTargetAtTime(0.06, now, 2.2); g.setTargetAtTime(0, now + 5.5, 1.4); }
    if (X.trainEnd > 0) { while (X.clack < now + 0.4 && X.clack < X.trainEnd - 1.2) { const u = (X.clack - X.train) / 9, lv = Math.sin(Math.PI * Math.min(1, Math.max(0, u))) * 0.02; clack(X.clack, lv); clack(X.clack + 0.13, lv * 0.8); X.clack += 0.78; }
      if (now >= X.trainEnd) { X.trainEnd = -1; X.trainNext = now + rnd(70, 140); } }
  }
  // 車輪：転がりの唸りの量と、継ぎ目の「コトン」（前輪→後輪、軸間 0.54m÷流速の差）。継ぎ目は路面の絵と同じ式（R.roadSeams）で、乗り手の世界の z（R.roll）から先 0.25 秒ぶんを予約する
  let seamLast = 1e9, s4K = -1, s3K = -1;
  function roll(now, fight) {
    const ro = R.roll; if (!V.rollG) return; const on = fight && ro && !ro.air && ro.v > 0.3 && now >= ambMute, v = on ? ro.v : 0, k = v / 7;
    V.rollG.gain.setTargetAtTime(on ? 0.05 * Math.pow(k, 0.9) : 0, now, 0.06); V.rollF.frequency.setTargetAtTime(150 + 45 * k, now, 0.1);
    V.gritG.gain.setTargetAtTime(on ? 0.007 * Math.pow(k, 1.3) : 0, now, 0.06); V.gritF.frequency.setTargetAtTime(2000 + 700 * k, now, 0.1);
    if (!on || !R.roadSeams) { seamLast = 1e9; return; }
    const z0 = ro.z, z1 = ro.z - v * 0.25; if (z0 > seamLast + 0.5) seamLast = 1e9;
    for (const sm of R.roadSeams(z1, z0)) { if (sm.z >= seamLast - 1e-3 || ro.x < sm.x0 || ro.x > sm.x1) continue; seamLast = sm.z; const t = now + Math.max(0, (z0 - sm.z) / v), lv = 0.05 * Math.min(1.3, Math.pow(k, 0.6));
      thunk(t, lv); thunk(t + 0.54 / v, lv * 0.75); }
  }
  function thunk(t, lv) { const n = ctx.createBufferSource(); n.buffer = noiseBuf; const f = filt('bandpass', 700 + Math.random() * 250, 1.6, null), g = ctx.createGain(), o = ctx.createOscillator(), og = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv, t + 0.002); g.gain.setTargetAtTime(0, t + 0.002, 0.018); n.connect(f); f.connect(g); g.connect(ambG);
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.05); og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(lv * 1.2, t + 0.003); og.gain.setTargetAtTime(0, t + 0.003, 0.025); o.connect(og); og.connect(ambG);
    n.start(t, Math.random() * 3); n.stop(t + 0.12); o.start(t); o.stop(t + 0.12); }
  // ステージ1の出来事：ミンミンゼミ風の節（ときどき）、遠い工事の金物の音、軒の風鈴（風の強さで鳴る確率が上がる。凪＝0 では鳴らない。最初の段で一つだけ「チリ」）
  //   音色は作った音（録音の写しではない）。風鈴の音色は結末の風鈴（docs/87 §7.3：ゲームで一度だけ鳴る音）とも予兆のガラスの一音（tell）とも分ける：
  //   高い（2.9〜3.6kHz）・倍音の比を変える（1・2.71・5.13）・遠く小さく（低域通過と残響）・2〜3 打の房で鳴る。予兆の前後 0.6 秒は鳴らさない
  function s1Events(now, fight) {
    const S = V.s1; if (!S) return; const L = windL();
    if (!S.init) { S.init = true; S.minmin = now + rnd(4, 9); S.clank = now + rnd(3, 8); S.furin = now + 1; }
    if (now >= S.minmin) { const lv = (1 - 0.75 * L) * (fight ? 0.7 : 1), p = rnd(-0.8, 0.8), f = rnd(2700, 3100), n = 4 + (Math.random() * 4 | 0); S.minmin = now + rnd(9, 20) * (1 + L); S.nMin++;
      for (let j = 0; j < n; j++) cicadaPulse(now + 0.1 + j * 0.42, f, j === n - 1 ? 0.9 : 0.32, lv * (j === n - 1 ? 0.8 : 1), p); }
    if (now >= S.clank && now > bossT) { S.clank = now + rnd(5, 13); S.nClank++; const f = rnd(820, 1250), p = rnd(-0.9, -0.2); clank(now + 0.05, f, p); if (Math.random() < 0.45) clank(now + rnd(0.35, 0.6), f * rnd(0.97, 1.03), p); }
    if (now >= S.furin) { S.furin = now + 0.25;
      if (L > 0.01 && now - tellT > 0.6 && now > bossT) {
        const pr = !S.first ? 1 : 0.25 * Math.pow(Math.max(0, (L - 0.05) / 0.95), 1.1) * (fight ? 0.6 : 1);   // 4 回／秒の判定 × 確率（風 1 で 約 1 房／秒）
        if (Math.random() < pr) { const n = !S.first ? 1 : 2 + (Math.random() < 0.4 ? 1 : 0), f = rnd(2900, 3600), p = rnd(-0.8, 0.8); S.first = true; S.nFurin++;
          for (let j = 0; j < n; j++) furin(now + 0.03 + j * rnd(0.07, 0.14), f * rnd(0.995, 1.005), (0.6 + 0.4 * Math.min(1, L * 2)) * (j ? 0.7 : 1), p); } } }
  }
  // ステージ2の出来事：遠い太鼓（祭り前の稽古。どん、どん、どどん。夕が進むほど間が詰まる。ボスの戦いでは鳴らさない）、ひぐらしの「カナカナカナ」（日が傾くほど）、準備の声（遠い呼び声）、軒の風鈴（風の強さで。予兆の前後 0.6 秒は鳴らさない）、アブラゼミの節（夕の始めだけ）
  //   音色は作った音（録音の写しではない）。太鼓は低く丸く遠く（低域通過＋残響）、ひぐらしは高い（4.2→3.2kHz の下がる粒の連なり）＝予兆の音（ガラスの一音）・風鈴（2.9〜3.6kHz の倍音 1・2.71・5.13）と帯が重ならないよう、ひぐらしは粒を短くして音量も小さく
  function s2Events(now, fight) {
    const S = V.s1; if (!S) return; const L = windL(), du = duskL(), boss = bossNow();
    if (!S.init) { S.init = true; S.minmin = now + rnd(4, 9); S.taiko = now + rnd(2, 5); S.higu = now + rnd(3, 6); S.voice = now + rnd(2, 5); S.furin = now + 1; }
    if (now >= S.minmin) { const lv = (1 - Math.min(1, du * 1.7)) * (1 - 0.75 * L) * (fight ? 0.7 : 1), p = rnd(-0.8, 0.8), f = rnd(2700, 3100), n = 4 + (Math.random() * 4 | 0); S.minmin = now + rnd(9, 20) * (1 + L); S.nMin++;
      if (lv > 0.05) for (let j = 0; j < n; j++) cicadaPulse(now + 0.1 + j * 0.42, f, j === n - 1 ? 0.9 : 0.32, lv * (j === n - 1 ? 0.8 : 1), p); }
    const preBoss = !!(R.s2 && R.s2.set >= 9 && R.state && R.state.foes && R.state.foe >= R.state.foes - 1);   // ボスの前の最後の戦い：太鼓の打ち（最大 3 秒先まで予約する）がボスの登場へはみ出さないよう、始めない（§40）
    if (now >= S.taiko && !boss && !preBoss && now > bossT) { S.taiko = now + rnd(9, 17) * (1.15 - 0.5 * du); S.nTaiko++; const p = rnd(-0.7, 0.2), v = (fight ? 0.7 : 1), base = now + 0.2, big = Math.random() < 0.4;   // どん、どん、どどん（大きい 1 つと小さい 2 つ）
      taiko(base, 1, p, v); taiko(base + 0.62, 0.9, p, v); taiko(base + 1.16, 0.55, p, v * 0.9); taiko(base + 1.34, 0.7, p, v * 0.9); if (big) { taiko(base + 2.1, 1, p, v); taiko(base + 2.7, 0.8, p, v); } }
    if (now >= S.higu && now > bossT) { const w = Math.max(0, (du - 0.18) / 0.82); S.higu = now + rnd(6, 13) * (1.5 - w); if (w > 0.05) { S.nHigu++; const p = rnd(-0.9, 0.9), n = 5 + (Math.random() * 4 | 0); let t = now + 0.2, f = rnd(4000, 4300);
        for (let j = 0; j < n; j++) { higurashi(t, f, 0.5 * w * (fight ? 0.7 : 1), p); t += 0.19 + j * 0.012; f *= 0.985; } } }
    if (now >= S.voice && !boss && now > bossT) { S.voice = now + rnd(3, 8); if (Math.random() < 0.7) { S.nVoice++; voice(now + 0.1, rnd(-0.9, 0.9), (fight ? 0.6 : 1) * (1 - 0.5 * du)); } }
    if (now >= S.furin) { S.furin = now + 0.25;
      if (L > 0.01 && now - tellT > 0.6 && now > bossT) {
        const pr = !S.first ? 1 : 0.25 * Math.pow(Math.max(0, (L - 0.05) / 0.95), 1.1) * (fight ? 0.6 : 1) * 1.2;   // 風鈴屋の棚があるので、風 1 で約 1.2 房／秒
        if (Math.random() < pr) { const n = !S.first ? 1 : 2 + (Math.random() < 0.4 ? 1 : 0), f = rnd(2900, 3600), p = rnd(-0.8, 0.8); S.first = true; S.nFurin++;
          for (let j = 0; j < n; j++) furin(now + 0.03 + j * rnd(0.07, 0.14), f * rnd(0.995, 1.005), (0.6 + 0.4 * Math.min(1, L * 2)) * (j ? 0.7 : 1), p); } } }
  }
  // ステージ3の出来事：遠い電車（'s3:train' で stage3.js が走り出す。警報 → 唸りと継ぎ目 → 遠ざかる）。警報は電車の来る数秒前から鳴り、通り過ぎたら止む
  function s3Events(now, fight) {
    const S = V.s3; if (!S) return;
    if (S.trainAt && now >= S.trainAt) { S.trainAt = 0; S.nTrain++; const g = V.rumG && V.rumG.gain; if (g) { g.cancelScheduledValues(now); g.setTargetAtTime(0.09, now, 1.6); g.setTargetAtTime(0, now + 5.5, 1.4); }
      S.clack = now; S.clackEnd = now + 8; S.pan = S.dir > 0 ? -0.6 : 0.6; }
    if (S.clackEnd && now < S.clackEnd) { while (S.clack < now + 0.3) { const f = (S.clack - (S.clackEnd - 8)) / 8; clank(S.clack, 180 + rnd(0, 60), S.pan * (1 - 2 * f)); S.clack += 0.2 + rnd(0, 0.04); } }
    if (S.bellEnd && now < S.bellEnd) { while (S.bell < now + 0.3) { crossing(S.bell, S.nBell++, 1.0 * (fight ? 0.7 : 1), -0.4); S.bell += 0.62; } }
  }
  // ステージ4の出来事：足場の金物の軋み（「ギィ」＝鋸歯の細い帯を揺らす）、遠い鉄板の「カーン」（工事の物音）、シートの「バサッ」（風の強さで頻度が上がる）。予兆の前後 0.6 秒は鳴らさない
  //   音色は作った音（録音の写しではない）。軋みは 300〜700Hz の帯・短く・遠く（低域通過と残響）＝予兆（ガラスの一音）・風鈴と帯が重ならない
  function s4Events(now, fight) {
    const S = V.s4; if (!S) return; const L = windL(), quiet = now - tellT < 0.6 || now < bossT;
    if (!S.init) { S.init = true; S.creak = now + rnd(3, 7); S.clank = now + rnd(6, 12); S.flap = now + rnd(1, 3); }
    if (now >= S.creak && !quiet) { S.creak = now + rnd(5, 12) / (0.5 + L); S.nCreak++; creak(now + 0.05, rnd(-0.9, 0.9), (fight ? 0.7 : 1)); }
    if (now >= S.clank && !quiet) { S.clank = now + rnd(9, 20); S.nClank++; clank(now + 0.05, rnd(520, 900), rnd(-0.9, 0.9)); }
    if (now >= S.flap) { S.flap = now + rnd(1.2, 3.4) / (0.4 + L); if (!quiet && Math.random() < 0.7) { S.nFlap++; flapBang(now + 0.05, rnd(-0.9, 0.9), (0.5 + 0.5 * L) * (fight ? 0.7 : 1)); } }
  }
  function creak(t, pan, lv) {   // 金物の軋み：鋸歯を細い帯へ。音程が揺れながら上がって止まる
    const o = ctx.createOscillator(); o.type = 'sawtooth'; const f = rnd(160, 260); o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * rnd(1.15, 1.5), t + 0.5); o.frequency.linearRampToValueAtTime(f * 1.05, t + 0.9);
    const vb = ctx.createOscillator(), vg = gainNode(f * 0.04, o.frequency); vb.frequency.value = rnd(13, 22); vb.connect(vg);
    const d = panNode(pan, ambG), lp = filt('lowpass', 1500, 0.5, d), bp = filt('bandpass', rnd(420, 700), 4, lp), g = ctx.createGain(); g.connect(bp); g.connect(gainNode(1.6, ambSend)); o.connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.014 * lv, t + 0.12); g.gain.setTargetAtTime(0, t + 0.55, 0.16); o.start(t); o.stop(t + 1.3); vb.start(t); vb.stop(t + 1.3);
  }
  function flapBang(t, pan, lv) {   // シートのはためきの一打ち：帯域雑音の短い破裂（バサッ）。低めの帯で、2 度目が少し遅れる
    for (let j = 0; j < 2; j++) { const tt = t + j * rnd(0.09, 0.16), n = ctx.createBufferSource(); n.buffer = noiseBuf; const f = filt('bandpass', rnd(420, 900), 0.8, null), g = ctx.createGain(), d = panNode(pan, ambG);
      g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(0.02 * lv * (j ? 0.6 : 1), tt + 0.012); g.gain.setTargetAtTime(0, tt + 0.02, 0.07); n.connect(f); f.connect(g); g.connect(d); n.start(tt, Math.random() * 3); n.stop(tt + 0.45); }
  }
  function thunder(t, a) {   // 遠い雷：低い雑音のうねり（茶色の雑音を 200Hz 以下へ）。立ち上がりは遅く、長く残る。控えめ
    const n = ctx.createBufferSource(); n.buffer = brownBuf || noiseBuf; n.loop = true; const lp = filt('lowpass', 190, 0.7, null), hp = filt('highpass', 38, 0.7, lp), g = ctx.createGain(); n.connect(hp); hp.connect(g); g.connect(ambG); g.connect(gainNode(1.8, ambSend));
    const lv = 0.07 * a; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv, t + 0.35); g.gain.setTargetAtTime(lv * 0.5, t + 0.4, 0.8); g.gain.setTargetAtTime(0, t + 1.6, 1.1); lp.frequency.setValueAtTime(260, t); lp.frequency.exponentialRampToValueAtTime(90, t + 3.2); n.start(t, Math.random() * 3); n.stop(t + 5);
    if (A.s4) A.s4.nThunder++;
  }
  function taiko(t, a, pan, v) {   // 遠い太鼓：胴の低い「どん」（正弦が下がる）＋皮を打つ短い雑音。低域を通して遠くへ、残響多め
    const d = panNode(pan, ambG), lp = filt('lowpass', 520, 0.6, d), g = ctx.createGain(); g.connect(lp); g.connect(gainNode(2.4, ambSend));
    const o = ctx.createOscillator(); o.frequency.setValueAtTime(118, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.16); o.connect(g);
    const n = ctx.createBufferSource(); n.buffer = noiseBuf; const nf = filt('bandpass', 360, 1.1, null), ng = gainNode(0.5, g); n.connect(nf); nf.connect(ng); n.start(t, Math.random() * 3); n.stop(t + 0.1);
    const lv = 0.05 * a * v; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv, t + 0.004); g.gain.setTargetAtTime(0, t + 0.01, 0.12); o.start(t); o.stop(t + 0.9);
    if (A.s1) A.s1.lastTaiko = t;
  }
  function higurashi(t, f, lv, pan) {   // ひぐらしの一声（「カ」「ナ」の一粒）：短い高い音が少し下がり、細かい振幅の揺れ
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f * 1.04, t); o.frequency.exponentialRampToValueAtTime(f * 0.93, t + 0.11);
    const g = ctx.createGain(), d = panNode(pan, ambG), lp = filt('lowpass', 5200, 0.5, d); g.connect(lp); g.connect(ambSend); o.connect(g);
    const am = ctx.createOscillator(), amg = gainNode(0.35, g.gain); am.frequency.value = 62; am.connect(amg);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.0065 * lv, t + 0.012); g.gain.setTargetAtTime(0, t + 0.07, 0.03); o.start(t); o.stop(t + 0.25); am.start(t); am.stop(t + 0.25);
  }
  function voice(t, pan, lv) {   // 準備の声（遠い呼び声）：母音のような帯（鋸歯を 2 つの帯で通す）。短く、音程は少し上がって下がる。聞き取れる言葉にはしない
    const f0 = rnd(120, 210), o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * 1.12, t + 0.18); o.frequency.linearRampToValueAtTime(f0 * 0.96, t + 0.46);
    const g = ctx.createGain(), d = panNode(pan, ambG), lp = filt('lowpass', 2200, 0.5, d); g.connect(lp); g.connect(gainNode(1.8, ambSend));
    for (const [fc, a] of [[rnd(520, 760), 1], [rnd(1000, 1400), 0.5]]) { const bp = filt('bandpass', fc, 4, gainNode(a, g)); o.connect(bp); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.012 * lv, t + 0.08); g.gain.setTargetAtTime(0, t + 0.32, 0.08); o.start(t); o.stop(t + 0.7);
  }
  function cicadaPulse(t, f, dur, lv, pan) {
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f * 0.92, t); o.frequency.linearRampToValueAtTime(f, t + 0.08); o.frequency.linearRampToValueAtTime(f * 0.96, t + dur);
    const g = ctx.createGain(), d = panNode(pan, ambG), lp = filt('lowpass', V.cicLP ? V.cicLP.frequency.value : 8000, 0.5, d), am = ctx.createOscillator(), amg = gainNode(0.5, g.gain); am.frequency.value = 90; am.connect(amg);
    g.connect(lp); g.connect(ambSend); o.connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.006 * lv, t + 0.06); g.gain.setTargetAtTime(0, t + dur * 0.8, 0.05);
    o.start(t); o.stop(t + dur + 0.3); am.start(t); am.stop(t + dur + 0.3);
  }
  function clank(t, f, pan) {   // 遠い工事：鉄の板か管を叩く「カーン」。高域を落とし、残響へ多めに
    const d = panNode(pan, ambG), lp = filt('lowpass', 1800, 0.5, d), g = ctx.createGain(); g.connect(lp); const sd = gainNode(1.6, ambSend); g.connect(sd);
    [[1, 1], [2.43, 0.5], [3.98, 0.3], [5.6, 0.15]].forEach(([r, a]) => { const o = ctx.createOscillator(); o.frequency.value = f * r; o.connect(gainNode(a, g)); o.start(t); o.stop(t + 0.8); });
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.008, t + 0.002); g.gain.setTargetAtTime(0, t + 0.002, 0.09);
  }
  function furin(t, f, lv, pan) {
    const d = panNode(pan, ambG), lp = filt('lowpass', 6500, 0.5, d), g = ctx.createGain(); g.connect(lp); g.connect(gainNode(1.2, ambSend));
    [[1, 1], [2.71, 0.4], [5.13, 0.18]].forEach(([r, a], k) => { const o = ctx.createOscillator(); o.frequency.value = f * r; if (k) o.detune.value = (Math.random() - 0.5) * 10; const og = gainNode(a, g); o.connect(og); og.gain.setTargetAtTime(0, t, 0.5 / r); o.start(t); o.stop(t + 1.6); });
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.010 * lv, t + 0.001); g.gain.setTargetAtTime(0, t + 0.001, 0.35);
  }
  // 踏切の鐘の一打ち（遠い：高域を落とし、残響を多めに）。2つの鐘がわずかに違う音程で交互に
  function crossing(t, k, lv, pan) {
    const f = k % 2 ? 745 : 760, d = panNode(pan, ambG), lp = filt('lowpass', 2400, 0.5, d), g = ctx.createGain(); g.connect(lp); g.connect(ambSend);
    [[1, 1], [2.01, 0.35], [2.93, 0.25], [4.1, 0.1]].forEach(([r, a]) => { const o = ctx.createOscillator(); o.frequency.value = f * r; const og = gainNode(a, g); o.connect(og); o.start(t); o.stop(t + 0.9); });
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.03 * lv, t + 0.002); g.gain.setTargetAtTime(0, t + 0.002, 0.16);
  }
  // カラスの「カァ」：鋸歯の声帯 → 2つのフォルマント（鼻にかかった濁り）、音程は下がる
  function crow(t, f, pan, lv) {
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.06, t); o.frequency.linearRampToValueAtTime(f, t + 0.06); o.frequency.exponentialRampToValueAtTime(f * 0.78, t + 0.38);
    const g = ctx.createGain(), d = panNode(pan, ambG), lp = filt('lowpass', 2600, 0.5, d), vg = gainNode(0.7, g), f1 = filt('bandpass', 1250, 3, vg), f2 = filt('bandpass', 2300, 5, vg);
    g.connect(lp); g.connect(ambSend); o.connect(f1); o.connect(f2);
    const am = ctx.createOscillator(); am.frequency.value = 38; const amg = gainNode(0.3, vg.gain); am.connect(amg);   // 声の濁り（振幅の揺れ）
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05 * lv, t + 0.04); g.gain.setTargetAtTime(0.04 * lv, t + 0.05, 0.1); g.gain.setTargetAtTime(0, t + 0.3, 0.05);
    o.start(t); o.stop(t + 0.6); am.start(t); am.stop(t + 0.6);
  }
  function clack(t, lv) { if (lv < 0.002) return; const n = ctx.createBufferSource(); n.buffer = noiseBuf; const f = filt('bandpass', 520, 2, null), g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv, t + 0.004); g.gain.setTargetAtTime(0, t + 0.004, 0.025); n.connect(f); f.connect(g); g.connect(ambSend); g.connect(ambG); n.start(t, Math.random() * 3); n.stop(t + 0.2); }
  // 近くを抜ける空気：8分に確率で（段が上がるほど多い）。1秒に5回まで。左右どちらかで、帯の中心が下がる（すれ違い）
  function passBy(t, i) {
    if (!ambOn || tier == null || !V.pass || t < ambMute || t - passT < 0.2) return;
    const p = (i % 2 === 0) ? [0.08, 0.14, 0.22, 0.3, 0.36][tier] : 0; if (Math.random() >= p) return;
    passT = t; passN++; const c = V.pass[Math.random() < 0.5 ? 0 : 1], f0 = 1200 + Math.random() * 1800, g = 0.03 + 0.012 * tier;
    c.f.frequency.setValueAtTime(f0 * 1.2, t); c.f.frequency.exponentialRampToValueAtTime(f0 * 0.6, t + 0.18);
    c.g.gain.setTargetAtTime(g, t, 0.04); c.g.gain.setTargetAtTime(0, t + 0.08, 0.06);
  }
  // 格子の上の時刻：tMin 以降で、小節内の位置が div の倍数になる最初の16分（16＝小節頭、4＝拍、2＝8分）
  function gridAt(tMin, div) {
    const g = grid[grid.length - 1]; if (!g) return tMin;
    let k = Math.ceil((tMin - g.t) / g.s16 - 1e-6), i = g.i + k; while (((i % div) + div) % div !== 0) { i++; k++; }
    return g.t + k * g.s16;
  }
  const outLat = () => (ctx && (ctx.outputLatency || ctx.baseLatency)) || 0;
  // 次の小節頭までの秒（とどめの最中は「全層が戻る小節頭」まで）。combat がスローの長さを伸縮して、画の解放を小節頭へ合わせるために使う
  A.nextBarIn = () => {
    if (!live() || !grid.length) { const b = 240 / A.bpm; return b - ((performance.now() / 1000) % b); }
    const now = ctx.currentTime; return (fin.ret > now ? fin.ret : gridAt(now + 0.005, 16)) - now + outLat();
  };
  A.toBar = A.nextBarIn;                              // combat.js の toBarLine が読む名前
  Object.defineProperty(A, 'barPhase', { configurable: true, get() { const b = 240 / A.bpm; return Math.max(0, Math.min(1, 1 - A.nextBarIn() / b)); } });
  A.duck = (dur, level) => { if (live()) duck(level == null ? 0.3 : level, dur || 0.2, 0.05); };   // 曲を一時的に下げる（とどめ・無風の登場の最中は無視）
  A.nextBeatIn = () => {
    if (!live() || !grid.length) { const b = 60 / A.bpm; return b - ((performance.now() / 1000) % b); }
    const now = ctx.currentTime; return gridAt(now + 0.005, 4) - now + outLat();
  };
  // 曲の一時的なダック（音量・休止とは別の段）。pri＝とどめ・無風の登場（ほかのダックに上書きさせない）
  function duck(level, hold, rel, pri, at) {
    const now = ctx.currentTime, t = at || now; if (now < duckLock && !pri) return; const p = duckG.gain;
    p.cancelScheduledValues(t); p.setTargetAtTime(level, t, 0.006); p.setTargetAtTime(1, t + hold, rel || 0.05); if (pri) duckLock = t + hold;
  }
  // 曲のこもり（LP を下げて、ゆっくり戻す）
  function lpDip(f, dur, back) { const now = ctx.currentTime; if (now < fin.ret) return; const p = musicLP.frequency; p.cancelScheduledValues(now); p.setTargetAtTime(f, now, 0.012); p.setTargetAtTime(paused ? 700 : 18000, now + dur, back || 0.07); lpLock = now + dur; }
  // 和音の音（i 番目、oct＝オクターブ。D3 からの階）
  const tone = (ch, i, oct) => hz(ROOT + 12 * oct + ch.t[((i % ch.t.length) + ch.t.length) % ch.t.length] + 12 * Math.floor(i / ch.t.length));
  // 戻りの小節頭（ret）で鳴る和音：その時刻までに進む小節を数える
  function chordAt(t) { const M = MOODS[mood]; let b = bar, s = step, tt = nextT; while (tt < t - 0.004) { s++; if (s % 16 === 0) b++; tt += s16; } if (fin.forced && s % 16) b++; return CH[M.prog[((b % M.prog.length) + M.prog.length) % M.prog.length]]; }
  // 逆再生のピアノ風のふくらみ（t0→t1 で上がり、t1 で切れる）＋薄い空気。昇段と、とどめの戻りの前に
  function swell(t0, t1, ch, g, dest) {
    if (t1 - t0 < 0.06) return; dest = dest || sfxBus;
    [0, 1, 2].forEach((k) => { const o = ctx.createOscillator(), gn = ctx.createGain(), lp = filt('lowpass', 900, 0.4, gn); o.setPeriodicWave(pianoWave); o.frequency.value = tone(ch, k + 1, 1); lp.frequency.setValueAtTime(500, t0); lp.frequency.exponentialRampToValueAtTime(4200, t1);
      o.connect(lp); gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(g * 0.5, t1); gn.gain.setTargetAtTime(0, t1, 0.012); gn.connect(dest); o.start(t0); o.stop(t1 + 0.1); });
    const n = ctx.createBufferSource(); n.buffer = noiseBuf; const f = filt('highpass', 2500, 0.5, null); f.frequency.setValueAtTime(1800, t0); f.frequency.exponentialRampToValueAtTime(6000, t1);
    const gn = ctx.createGain(); gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(g * 0.35, t1); gn.gain.setTargetAtTime(0, t1, 0.01); n.connect(f); f.connect(gn); gn.connect(dest); n.start(t0, Math.random() * 2); n.stop(t1 + 0.08);
  }
  // 昇段（約0.5秒）：次の拍へ逆再生のふくらみ → 拍の頭で新しい層＋明るいピアノの3音（上る）＋高い鐘。音は柔らかい（WHOOSH・ドンはやめた）
  // 降段：曲が翳る（LP を 1 秒だけ下げる）。罰の音は鳴らさない（docs/68 §3「段が落ちる時も罰の演出にせず、光が翳るだけ」）
  function tierChange(v, up) {
    v = Math.max(0, Math.min(4, v | 0)); const prev = tier; tier = v; A.tier = v; tierEvT = performance.now();
    if (!live() || hidden) return; const now = ctx.currentTime;
    if (!GAME[mood] || prev == null) { applyLevels(now, 0.12); return; }
    if (!up) { applyLevels(now, 0.3); lpDip(700, 0.9, 0.35); return; }
    if (now < fin.ret + 0.4) { applyLevels(Math.max(now, fin.ret), 0.02); return; }                 // とどめの昇段：小節頭の復帰が兼ねる
    if (now - cerT < 1.1) { applyLevels(now, 0.05); return; } cerT = now;
    let tD = gridAt(now + 0.2, 4); if (tD - now > 0.5) tD = gridAt(now + 0.2, 2); if (tD - now > 0.5) tD = now + 0.25; cerD = tD;
    const ch = (grid.length ? grid[grid.length - 1].ch : CH.Gmaj7), s = 60 / A.bpm / 8;
    swell(now + 0.02, tD, ch, 0.12, cerG);
    [0, 1, 2].forEach((k) => piano(tD + k * s, ROOT + 24 + ch.t[(k + 1) % 4] + (k === 2 ? 12 : 0) + (v >= 3 ? 12 : 0), 0.75 - k * 0.1, 0.6, cerG));
    bell(tD + 2 * s, tone(ch, 0, 3 + (v >= 3 ? 1 : 0)), 0.05, 0.6, { dest: cerG });
    applyLevels(tD, 0.03);                                                                           // 新しい層は拍の頭で入る
  }
  // とどめ：0ms 曲を絞る → 120ms 斬り（鋭い接触＋風の裂け＋短い胴）と同時に曲が抜け、床（風・街）と細い高い余韻だけ → 次の小節頭（0.55〜1.05秒先）の手前で逆再生のふくらみ → 頭で全層とピアノの和音が戻る
  function finisherSeq(d) {
    if (!live() || hidden) return; const now = ctx.currentTime; if (now < fin.ret + 0.3) return;
    let lo = 0.56, hi = 1.04; if (d && d.resumeAt > 0.3) { lo = Math.max(0.45, d.resumeAt - 0.24); hi = d.resumeAt + 0.24; } if (d && d.returnIn > 0.3) { lo = d.returnIn - 0.15; hi = d.returnIn + 0.15; }
    let ret = gridAt(now + lo, 16), forced = false;
    if (ret > now + hi) { forced = true; ret = gridAt(now + lo, 4); if (ret > now + hi) ret = gridAt(now + lo, 2); if (ret > now + hi + 0.1) ret = now + (lo + hi) / 2; }
    const cut = now + 0.12; fin.t0 = now; fin.cut = cut; fin.ret = ret; fin.forced = forced; ambMute = ret; ambK = -1;
    cerG.gain.cancelScheduledValues(now); cerG.gain.setTargetAtTime(0, now, 0.008); cerG.gain.setTargetAtTime(1, ret + 0.02, 0.01);      // 途中の儀式の音は黙らせる
    musicLP.frequency.cancelScheduledValues(now); musicLP.frequency.setTargetAtTime(500, now, 0.035); musicLP.frequency.setTargetAtTime(paused ? 700 : 18000, ret, 0.012); lpLock = ret;
    duckG.gain.cancelScheduledValues(now); duckG.gain.setTargetAtTime(0.35, now, 0.03); duckG.gain.setTargetAtTime(0.0, cut, 0.01); duckG.gain.setTargetAtTime(1, ret, 0.006); duckLock = ret;
    ambG.gain.cancelScheduledValues(now); ambG.gain.setTargetAtTime(0.55, cut, 0.05); ambG.gain.setTargetAtTime(1, ret, 0.3);
    // 斬り：鋭い接触＋風の裂け＋布＋短い胴（即）。主な部分は止め（0.28 秒）のうちに終わる
    nz(cut, 0.02, 0.7, { type: 'highpass', f0: 5000 }); nz(cut, 0.09, 0.6, { f0: 6500, f1: 1300, q: 1.1 }); cloth(cut, 0.12, 0.34, 900);
    one('sine', 150, 42, cut, 0.12, 0.85, { ft: 0.14 });
    // 静けさ：細い高い余韻（澄んだ一音）だけ
    const tail = ret - cut, ch = chordAt(ret); bell(cut + 0.01, tone(ch, 0, 4), 0.03, Math.max(0.3, tail * 0.5), { ring: 0.045 });
    // 戻り：小節頭の 0.35 秒前から逆再生のふくらみ → 頭でピアノの和音（低い根音＋開いた和音）・薄い胴・空気
    swell(ret - Math.min(0.36, (ret - cut) * 0.35), ret, ch, 0.2);
    piano(ret, ROOT - 12 + ch.r, 0.9, 1.6, sfxBus); [0, 1, 2, 3].forEach((k) => piano(ret + k * 0.012, ROOT + 12 + ch.t[k] + (k === 3 ? 12 : 0), 0.75, 1.4, sfxBus));
    one('sine', 90, 48, ret, 0.25, 0.32, { ft: 0.2 }); nz(ret, 0.6, 0.06, { type: 'highpass', f0: 7000, a: 0.01 });
    applyLevels(ret, 0.02);
  }
  A.finisherPlan = () => (ctx && fin.ret > ctx.currentTime ? { cutIn: fin.cut - ctx.currentTime, returnIn: fin.ret - ctx.currentTime + outLat(), forced: fin.forced } : null);
  // 無風の登場：曲と風が止まり、遠い踏切だけが2打（2拍）
  function bossEntry() {
    if (!live() || hidden) return; const now = ctx.currentTime; if (now - bossT < 5 && bossT > 0) return;
    const b = 60 / A.bpm, dur = b * 2; bossT = now + dur; ambMute = Math.max(ambMute, now + dur); ambK = -1;
    duck(0, dur, 0.02, true); amb(now);
    for (let k = 0; k < 2; k++) crossing(now + 0.05 + k * b, k, 2.2, 0.35);
    one('sine', 62, 48, now + 0.05, dur * 0.8, 0.14, { a: 0.3, ft: dur });   // 低い圧（ほとんど聞こえない床）
  }

  // ── 効果音（1発ごとの短いノード。同時発音は上限つき） ──
  let voices = 0; const MAXV = 10, lastAt = {}, vEnd = [];
  function one(type, f0, f1, t, dur, g, o) {
    o = o || {}; const os = ctx.createOscillator(), gn = ctx.createGain(); os.type = type; os.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) os.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + (o.ft || dur));
    const a = o.a || 0.002; gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(g, t + a); gn.gain.setTargetAtTime(0, t + a + (o.hold || 0), dur / 4);
    os.connect(gn); gn.connect(o.dest || sfxBus); os.start(t); os.stop(t + a + (o.hold || 0) + dur * 1.6 + 0.02); return gn;
  }
  function nz(t, dur, g, o) {
    o = o || {}; const n = ctx.createBufferSource(); n.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = o.type || 'bandpass'; f.Q.value = o.q == null ? 1 : o.q;
    f.frequency.setValueAtTime(o.f0 || 2000, t); if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + (o.ft || dur));
    const gn = ctx.createGain(), a = o.a || 0.0015; gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(g, t + a); gn.gain.setTargetAtTime(0, t + a + (o.hold || 0), dur / 4);
    n.connect(f); f.connect(gn); gn.connect(o.dest || sfxBus); n.start(t, Math.random() * 3); n.stop(t + a + (o.hold || 0) + dur * 1.6 + 0.02);
  }
  // 澄んだ金属の一音：基音＋オクターブ＋鐘の倍音（2.76、5.4）。2段の減衰＝打ちの山は ring 秒で −12dB 以下へ落ち、そのあと低い余韻が tail で消える
  function bell(t, f, g, tail, o) {
    o = o || {}; const gn = ctx.createGain(), ring = o.ring || 0.025, dest = o.dest || sfxBus;
    gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(g, t + 0.0015); gn.gain.setTargetAtTime(g * (o.floor || 0.16), t + 0.0015, ring); gn.gain.setTargetAtTime(0, t + ring * 3, tail / 3); gn.connect(dest);
    const ps = o.parts || [[1, 1], [2, 0.22], [2.76, 0.3], [5.4, 0.12]];
    ps.forEach(([r, a], k) => { if (f * r > 18000) return; const os = ctx.createOscillator(); os.frequency.value = f * r;   /* 高い音の上の部分音は聞こえない。20kHz を超えると console に警告が出る（風乗りの解放の音で出ていた。docs/78 §38） */ if (k) os.detune.value = (Math.random() - 0.5) * 6; const pg = gainNode(a, gn); os.connect(pg);
      if (r > 2.5) { pg.gain.setValueAtTime(a, t); pg.gain.setTargetAtTime(0, t, tail / (r * 1.2)); }   // 高い倍音ほど早く消える（澄む）
      os.start(t); os.stop(t + ring * 3 + tail * 1.4 + 0.05); });
  }
  // 布：低中域の雑音を細かく揺らす（はためき）
  function cloth(t, dur, g, f0) {
    const n = ctx.createBufferSource(); n.buffer = noiseBuf; const f = filt('bandpass', f0 || 900, 0.9, null), gn = ctx.createGain(), am = ctx.createGain(); am.gain.value = 0.55;
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(rnd(26, 34), t); o.frequency.linearRampToValueAtTime(rnd(14, 18), t + dur); const og = gainNode(0.45, null); o.connect(og); og.connect(am.gain);
    gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(g, t + 0.006); gn.gain.setTargetAtTime(0, t + 0.006, dur / 3.5);
    n.connect(f); f.connect(am); am.connect(gn); gn.connect(sfxBus); n.start(t, Math.random() * 3); n.stop(t + dur * 1.8 + 0.03); o.start(t); o.stop(t + dur * 1.8 + 0.03);
  }
  // 風を切る：帯域の雑音が上がって下がる（刃が空気を割る）
  function swish(t, dur, g, fHi, o) { o = o || {}; const n = ctx.createBufferSource(); n.buffer = noiseBuf; const f = filt('bandpass', 700, o.q || 1.3, null), gn = ctx.createGain(), pk = t + dur * 0.35;
    f.frequency.setValueAtTime(fHi * 0.25, t); f.frequency.exponentialRampToValueAtTime(fHi, pk); f.frequency.exponentialRampToValueAtTime(fHi * 0.4, t + dur);
    gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(g * 0.6, t + 0.003); gn.gain.linearRampToValueAtTime(g, pk); gn.gain.setTargetAtTime(0, pk, dur / 4);
    n.connect(f); f.connect(gn); gn.connect(o.dest || sfxBus); n.start(t, Math.random() * 3); n.stop(t + dur * 1.6 + 0.03); }
  A._lastQuant = 0;
  // 音量は重要度で（教科書 I02：撃墜＞斬られた・命中・崩し＞一拍＞弾き＞予兆＞回避＞振り＞跳び・着地＞床）。主な部分はヒットストップのうちに終わる（I09）
  const SFX = {
    ui_move(t, o, q) { piano(t, ROOT + 36 + q.ch.t[1], 0.35, 0.12, sfxBus); return 0.15; },
    ui_ok(t, o, q) { piano(t, ROOT + 24 + q.ch.t[2], 0.5, 0.2, sfxBus); piano(t + 0.07, ROOT + 36 + q.ch.t[0], 0.55, 0.4, sfxBus); bell(t + 0.07, tone(q.ch, 0, 3), 0.03, 0.4); return 0.4; },
    ui_back(t, o, q) { piano(t, ROOT + 24 + q.ch.t[3], 0.45, 0.15, sfxBus); piano(t + 0.06, ROOT + 24 + q.ch.t[0], 0.45, 0.25, sfxBus); return 0.3; },
    // 予兆：ガラスの澄んだ一音（風鈴に近い）＋息を吸う空気。技ごとに音程（突き＝高、足払い＝低）
    tell(t, o, q) { tellT = t; const k = o.attack === 'thrust' ? 2 : o.attack === 'sweep' ? 0 : 1, f = tone(q.ch, [0, 2, 4][k], 3);
      bell(t, f, 0.16, 0.35, { parts: [[1, 1], [2.32, 0.35], [4.25, 0.15]], ring: 0.04, floor: 0.3 }); nz(t, 0.18, 0.08, { f0: 2500, f1: 8000, q: 2.5, a: 0.06 }); return 0.4; },
    // 弾き：澄んだ金属の一音（その時の和音の音。連続で和音を上る）＋短い接触と小さな胴。全部 即時。主な部分は 80ms（止め 0.08 秒）のうち
    parry(t, o, q) { const c = (R.state && R.state.combo) || 0, f = tone(q.ch, c % 5, 2) * (1 + (Math.random() - 0.5) * 0.004);
      nz(o.now, 0.012, 0.42, { type: 'highpass', f0: 5000 }); one('sine', 190, 90, o.now, 0.035, 0.32, { ft: 0.04 });
      bell(o.now, f, 0.32, 0.4, { ring: 0.022 }); return 0.45; },
    // 一拍：より長く澄んだ一音（1オクターブ上、5度の倍音が加わる）。主な部分は 150ms（止め 0.15 秒）のうち、余韻は約1秒。曲は1拍ひく（静けさで際立てる）
    // 連続した一拍は和音の音を上る。次の8分に、曲の中でピアノが同じ音で小さく答える（飾り。入力の音そのものは即時）
    perfect(t, o, q) { const k = Math.min(pfStreak, 6); pfStreak++; const f = tone(q.ch, k, 3);
      nz(o.now, 0.014, 0.3, { type: 'highpass', f0: 6000 }); one('sine', 120, 50, o.now, 0.06, 0.42, { ft: 0.06 });
      bell(o.now, f, 0.34, 1.0, { ring: 0.04, floor: 0.2, parts: [[1, 1], [0.5, 0.35], [1.5, 0.12], [2, 0.25], [2.76, 0.22], [5.4, 0.08]] });
      nz(o.now + 0.01, 0.5, 0.04, { type: 'highpass', f0: 9000, a: 0.02 });
      duck(0.4, 60 / A.bpm * 0.9, 0.12);
      const g = gridAt(o.now + 0.06, 2); if (g - o.now < 0.4) piano(g, ROOT + 12 * 3 + q.ch.t[k % 4] + 12 * Math.floor(k / 4), 0.45, 0.8); return 0.9; },
    // 振り（入力の瞬間）：風を切る音＋袖の布。音程は付けない。毎回少しずつ違う
    slash(t, o) { const v = rnd(0.9, 1.12); swish(o.now, 0.16, 0.34, 4200 * v); cloth(o.now, 0.13, 0.12 * v, 800 * v); return 0.3; },
    // 斬り命中：鋭い接触＋布の裂け（下がる帯）＋短い胴。連鎖の n 発目で接触が明るく、3発目は低い胴と澄んだ一音が付く
    hit(t, o, q) { const pn = ctx.currentTime; if (pn >= fin.t0 - 0.01 && pn < fin.cut + 0.1) return 0.1;   // とどめの斬りは finisherSeq が鳴らす
      chainN = (pn - chainT < 1.5) ? Math.min(chainN + 1, 6) : 1; chainT = pn; const n = chainN, v = rnd(0.92, 1.08);
      nz(t, 0.016, 0.35, { type: 'highpass', f0: 4800 + n * 300 }); nz(t, 0.06, 0.4, { f0: 5200 * v, f1: 1400, q: 1.2 }); cloth(t, 0.07, 0.22, 1100 * v);
      one('sine', 170, 55, t, 0.07, 0.55, { ft: 0.07 });
      if (n >= 3) { one('sine', 80, 36, t, 0.16, 0.5, { ft: 0.16 }); bell(t, tone(q.ch, n, 2), 0.12, 0.5, { ring: 0.03 }); }
      return n >= 3 ? 0.6 : 0.35; },
    // 斬られた：鈍い打撃だけ（叫ばせない・高域なし）。曲は 0.45 秒こもって、ゆっくり戻る
    hurt(t) { nz(t, 0.1, 0.7, { type: 'lowpass', f0: 900, f1: 180, q: 0.7 }); one('sine', 110, 40, t, 0.14, 0.75, { ft: 0.12 }); one('triangle', 170, 70, t, 0.08, 0.28, { ft: 0.08 });
      lpDip(330, 0.45, 0.22); duck(0.6, 0.3, 0.2); return 0.5; },
    // 崩し：ガラス質の割れ（和音の音の破片）＋下がる低音
    break(t, o, q) { one('sine', 140, 38, t, 0.22, 0.6, { ft: 0.2 }); nz(t, 0.02, 0.45, { type: 'highpass', f0: 6000 }); nz(t, 0.2, 0.2, { type: 'highpass', f0: 3500, a: 0.002 });
      for (let k = 0; k < 6; k++) bell(t + 0.01 * k + Math.random() * 0.03, tone(q.ch, k + 2, 3) * (1 + (Math.random() - 0.5) * 0.02), 0.06, 0.25 + Math.random() * 0.15, { ring: 0.02, parts: [[1, 1], [2.32, 0.3]] });
      return 0.8; },
    // とどめ：決闘中は「静けさ → 小節頭で曲が戻る」の時間割（finisherSeq）。それ以外（リザルトの判子など）は和音の一発
    finisher(t, o, q) { if (R.state && R.state.phase === 'duel') { finisherSeq(o.data); return 0.3; }
      nz(t, 0.02, 0.5, { type: 'highpass', f0: 5000 }); one('sine', 110, 45, t, 0.2, 0.5, { ft: 0.18 });
      piano(t, ROOT - 12 + q.ch.r, 0.85, 1.4, sfxBus); [0, 1, 2, 3].forEach((k) => piano(t + 0.012 * k, ROOT + 12 + q.ch.t[k] + (k === 3 ? 12 : 0), 0.7, 1.2, sfxBus)); return 1.2; },
    // 拍子木（番太：bus 'banta:clap'。docs/78 §34）：硬い木と木を打つ「カン」。短い打ち（高い雑音）＋木の共鳴 2 つ（硬い高めの胴）＋ごく小さな跳ね返り。金属の鐘（弾き）より低く乾き、余韻は 0.15 秒で切れる＝予兆の「いま」の前の合図
    clap(t, o) { const n = o.now; nz(n, 0.008, 0.55, { type: 'highpass', f0: 3400 }); nz(n, 0.05, 0.3, { f0: 2300, f1: 1500, q: 5 });
      one('sine', 1240, 1080, n, 0.09, 0.46, { ft: 0.08 }); one('sine', 1930, 1700, n, 0.06, 0.2, { ft: 0.05 }); one('triangle', 640, 560, n, 0.05, 0.16, { ft: 0.05 });
      nz(n + 0.052, 0.006, 0.16, { type: 'highpass', f0: 3000 }); one('sine', 1190, 1080, n + 0.052, 0.05, 0.1, { ft: 0.04 }); return 0.2; },
    // 回り斬り（解放の技）：低く回る風（下から上がる帯）＋布。弧の終わりに澄んだ短い一音（和音の音）。弾き・斬りとは別の「回る」音
    mawari(t, o, q) { swish(o.now, 0.3, 0.3, 3000, { q: 0.8 }); cloth(o.now, 0.22, 0.16, 520); one('sine', 150, 260, o.now, 0.2, 0.2, { ft: 0.18 }); bell(o.now + 0.22, tone(q.ch, 1, 3), 0.1, 0.45, { ring: 0.03 }); return 0.5; },
    // 風乗り（解放の技）：板を蹴って伸びる。上がる風の帯＋低い車輪の唸り＋高い風切りの一音。回り斬りより鋭く、速い
    kaze(t, o, q) { swish(o.now, 0.26, 0.34, 6200, { q: 0.7 }); nz(o.now, 0.2, 0.12, { f0: 900, f1: 3800, q: 1.4, a: 0.05 }); one('sawtooth', 110, 190, o.now, 0.16, 0.1, { ft: 0.14 }); bell(o.now + 0.04, tone(q.ch, 3, 4), 0.07, 0.35, { ring: 0.02 }); return 0.45; },
    whoosh(t) { swish(t, 0.2, 0.2, 2600, { q: 0.9 }); return 0.3; },
    // 回避：空気が抜ける＋袖のはためき
    dodge(t) { swish(t, 0.15, 0.22, 3600, { q: 1.1 }); cloth(t, 0.12, 0.1, 700); return 0.25; },
    ollie(t) { cloth(t, 0.16, 0.13, 650); swish(t + 0.01, 0.18, 0.1, 2200, { q: 0.8 }); one('sine', 170, 110, t, 0.04, 0.18); return 0.3; },
    land(t) { one('sine', 120, 52, t, 0.06, 0.38); nz(t, 0.03, 0.22, { type: 'lowpass', f0: 1400, f1: 400, q: 0.7 }); return 0.3; },
    // 紙一重の「チッ」、差が開く上昇2音（ピアノ、格子へ）、空タップの軽い空気、柔らかい和音の胴
    nearmiss(t) { one('sine', 7040, 6900, t, 0.03, 0.08); nz(t, 0.01, 0.14, { type: 'highpass', f0: 9000 }); return 0.15; },
    gapopen(t, o, q) { const s = 60 / A.bpm / 4; piano(t, ROOT + 24 + q.ch.t[1], 0.6, 0.3, sfxBus); piano(t + s, ROOT + 24 + q.ch.t[3], 0.7, 0.5, sfxBus); return 0.5; },
    tap(t) { nz(t, 0.03, 0.08, { f0: 3800, f1: 7000, q: 1.5 }); return 0.08; },
    // docs/70 の追加（結果ごとに別の楽器）。blocked＝斬りが相手の刃に受けられた：詰まった鉄（高域なし・下がる）。弾きの成功（澄んだ高域＋和音の音程）と取り違えない
    blocked(t) { nz(t, 0.05, 0.4, { f0: 1150, q: 4 }); one('square', 208, 138, t, 0.06, 0.16, { ft: 0.06 }); one('sawtooth', 311, 180, t, 0.05, 0.08, { ft: 0.05 }); one('sine', 96, 50, t, 0.08, 0.4, { ft: 0.08 }); return 0.3; },
    // uke＝受けられた（こちらの斬りを相手が刃で受けた、docs/78 §43）：乾いた金属の「キン」＋木の芯の硬い打撃。弾き（和音の澄んだ鐘）・弾かれ（詰まって下がる鉄）・自分の受け（こもった低い打撃）と別
    uke(t) { nz(t, 0.012, 0.45, { type: 'highpass', f0: 3200 }); bell(t, 1240, 0.1, 0.4, { parts: [[1, 1], [2.76, 0.5], [5.4, 0.25]], ring: 0.02, floor: 0.2 }); one('triangle', 420, 300, t, 0.05, 0.3, { ft: 0.04 }); one('sine', 150, 90, t, 0.06, 0.3, { ft: 0.05 }); return 0.3; },
    // guard＝受け（早すぎた弾き）：こもった打撃。金属の響きは短く低い
    guard(t) { nz(t, 0.07, 0.5, { type: 'lowpass', f0: 900, f1: 320, q: 0.8 }); one('triangle', 262, 150, t, 0.07, 0.22, { ft: 0.06 }); one('sine', 120, 62, t, 0.1, 0.42, { ft: 0.09 }); return 0.3; },
    // glint＝着弾の直前の「いま」：ごく短い高い一音
    glint(t) { one('sine', 5274, 5274, t, 0.03, 0.09); one('sine', 7902, 0, t, 0.02, 0.04); return 0.1; },
    // 失敗の理由：早い＝上がる2音（高）／遅い＝下がる2音（低）／操作違い＝同じ濁った音を2回（わざと調の外）
    miss_early(t) { one('triangle', 880, 880, t + 0.05, 0.05, 0.18); one('triangle', 1320, 1320, t + 0.12, 0.07, 0.2); return 0.35; },
    miss_late(t) { one('triangle', 392, 392, t + 0.02, 0.07, 0.22); one('triangle', 262, 247, t + 0.11, 0.12, 0.24); return 0.4; },
    miss_wrong(t) { one('square', 233, 233, t + 0.05, 0.06, 0.12); one('square', 247, 247, t + 0.05, 0.06, 0.08); one('square', 233, 233, t + 0.15, 0.07, 0.12); one('square', 247, 247, t + 0.15, 0.07, 0.08); return 0.4; },
    // rally＝立ち直りの予兆（刃を引き起こす擦れ＋上がる2音）／counter＝欲張った斬りへの返しの起こり（鋭い鍔鳴り）／deep＝抜けの後の深手（低い胴＋布の裂け）
    rally(t) { nz(t, 0.18, 0.16, { f0: 1800, f1: 5200, q: 3, a: 0.06 }); one('triangle', 660, 660, t, 0.06, 0.14); one('triangle', 988, 988, t + 0.09, 0.08, 0.16); return 0.3; },
    counter(t) { nz(t, 0.02, 0.45, { type: 'highpass', f0: 6000 }); one('square', 1568, 1480, t, 0.05, 0.12); one('sawtooth', 392, 196, t, 0.1, 0.14, { ft: 0.08 }); one('sine', 98, 49, t, 0.12, 0.4); return 0.35; },
    deep(t) { one('sine', 70, 30, t, 0.25, 0.7, { ft: 0.22 }); cloth(t, 0.2, 0.3, 600); nz(t + 0.01, 0.15, 0.18, { f0: 2400, f1: 500, q: 1.2 }); return 0.5; },
    don(t, o, q) { one('sine', 90, 45, t, 0.22, 0.5, { ft: 0.2 }); piano(t, ROOT - 12 + q.ch.r, 0.7, 0.8, sfxBus); return 0.5; },
    // 勝ち抜け：ピアノの上る分散和音 → 高い鐘
    clear(t, o, q) { const s = 60 / A.bpm / 4; [0, 1, 2, 3, 4, 6].forEach((d, k) => piano(t + k * s, ROOT + 24 + q.ch.t[d % 4] + 12 * Math.floor(d / 4), k === 5 ? 0.8 : 0.6, k === 5 ? 1.2 : 0.3, sfxBus));
      bell(t + 5 * s, tone(q.ch, 0, 4), 0.08, 1.0, { ring: 0.04 }); return 1.2; },
  };
  // 格子へ寄せるのは入力ではない音だけ（gapopen）。弾き・一拍・振りは即時（反応の遅さを作らない）
  // 重要度の音量（教科書 I02）。t_sfx の測定（50ms の RMS の最大）から、目標 dB に合わせた倍率。docs/75 §10 の表
  const LV = { finisher: 1, hit: 1.6, hurt: 1.12, break: 1, perfect: 1.15, parry: 1.4, blocked: 1, guard: 0.92, uke: 1.1, counter: 1.13, deep: 0.57, tell: 1.75, clear: 0.93, rally: 2.2, clap: 1.6, mawari: 1.3, kaze: 1.3,
    miss_early: 1.66, miss_late: 1.1, miss_wrong: 1.25, slash: 1.26, dodge: 2.5, whoosh: 1.45, ollie: 1.1, land: 0.46, glint: 3.2, nearmiss: 2.1, tap: 5, gapopen: 0.82, don: 0.62, ui_move: 1.1, ui_ok: 0.76, ui_back: 0.8 };
  const QUANT = { gapopen: 1 }, LOWPRI = { ui_move: 1, whoosh: 1, tell: 1, dodge: 1, tap: 1, nearmiss: 1 }, HIPRI = { clap: 1, mawari: 1, kaze: 1, parry: 1, perfect: 1, finisher: 1, hurt: 1, break: 1, hit: 1, don: 1, blocked: 1, guard: 1, uke: 1, miss_early: 1, miss_late: 1, miss_wrong: 1, counter: 1, deep: 1 };
  A.sfx = (name, o) => {
    if (!live() || hidden || !SFX[name]) return;
    const now = ctx.currentTime; if (lastAt[name] && now - lastAt[name] < 0.045) return; lastAt[name] = now;       // 二重呼び出しの抑止
    for (let k = vEnd.length - 1; k >= 0; k--) if (vEnd[k] <= now) vEnd.splice(k, 1); voices = vEnd.length;         // 同時発音は音の時計で数える
    if (voices >= MAXV + (HIPRI[name] ? 4 : 0) || (voices >= MAXV - 3 && LOWPRI[name])) return;
    o = o || {}; const q = quant(now + 0.004), t = QUANT[name] ? Math.max(q.t, now + 0.004) : now + 0.004; A._lastQuant = t - now;
    const oo = { now: now + 0.004, attack: o.attack, data: o.data }; let restore = null;
    const gv = (o.gain == null ? 1 : o.gain) * (LV[name] || 1);
    if (o.pan || gv !== 1) {   // 個別の定位・音量は一時的な行き先で
      const g = ctx.createGain(); g.gain.value = gv; let d = sfxBus;
      if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); p.connect(sfxBus); d = p; }
      g.connect(d); restore = sfxBus; sfxBus = g;
    }
    let len = 0.4; try { len = SFX[name](t, oo, q) || 0.4; } catch (e) { console.error('[sfx ' + name + ']', e); }
    if (restore) sfxBus = restore;
    vEnd.push(t + len + 0.04); voices = vEnd.length;
  };
  // 量子化：tMin の次の16分（100ms を超えて待つときだけ、手前の32分へ）。和音はその時刻のもの
  function quant(now) {
    let g = null; for (let k = grid.length - 1; k >= 0; k--) if (grid[k].t <= now + 0.0005) { g = grid[k]; break; }
    if (!g) return { t: now, ch: grid.length ? grid[0].ch : CH[MOODS[mood].prog[0]] };
    let ch = g.ch, t = now; const n16 = g.t + g.s16, n32 = g.t + g.s16 / 2;
    if (now - g.t < 0.012) t = now; else if (n16 - now <= 0.1 || n32 <= now) { t = n16; for (const x of grid) if (Math.abs(x.t - n16) < 0.004) ch = x.ch; } else t = n32;
    return { t, ch };
  }

  // ── 公開 ──
  A.setMood = (name) => {
    if (name === 'pause') { if (!paused) { paused = true; if (ctx) { applyLevels(ctx.currentTime); ambK = -1; } } return; }
    if (paused) { paused = false; if (ctx) { applyLevels(ctx.currentTime); ambK = -1; } }
    if (!MOODS[name]) return; const cur = pending || mood; if (name === cur) return;
    if (!ctx) { mood = name; A.mood = name; A.bpm = MOODS[name].bpm; s16 = 60 / A.bpm / 4; return; }
    if (name === mood) { pending = null; return; }
    pending = name; pendingFast = (name === 'win' || name === 'lose' || name === 'boss' || name === 'end' || mood === 'title' || mood === 'lose');
  };
  A.setVolume = (m, s) => {
    if (m != null) vol.music = Math.max(0, Math.min(1, m)); if (s != null) vol.sfx = Math.max(0, Math.min(1, s));
    if (ctx) { musicBus.gain.setTargetAtTime(musicGain(), ctx.currentTime, 0.03); A.sfxBus.gain.setTargetAtTime(vol.sfx * vol.sfx * 1.1, ctx.currentTime, 0.03); if (ambSendV) ambSendV.gain.setTargetAtTime(vol.sfx * vol.sfx * 1.1, ctx.currentTime, 0.03); }
  };
  A.unlock = () => {
    if (!ctx) { try { if (!build()) return; } catch (e) { console.error('[audio]', e); ctx = null; return; }
      A.setVolume(vol.music, vol.sfx); applyMood(mood, ctx.currentTime); nextT = ctx.currentTime + 0.06; if (!A._offline) timer = setInterval(pump, 30); }
    if (ctx.state !== 'running' && !hidden) { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
    if (!unlocked) { unlocked = ctx.state === 'running'; try { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.start(0); } catch (e) {} }
    if (!hidden) master.gain.setTargetAtTime(1, ctx.currentTime, 0.05);
  };
  A.init = () => {
    if (A._inited) return; A._inited = true;
    try { const o = JSON.parse(localStorage.getItem('ride.opts') || '{}'); if (o.music != null) vol.music = +o.music; if (o.sfx != null) vol.sfx = +o.sfx; } catch (e) {}
    const first = () => A.unlock();
    ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'].forEach((e) => window.addEventListener(e, first, { capture: true, passive: true }));
    const onVis = () => {
      hidden = document.hidden; if (!ctx) return;
      if (hidden) { master.gain.setTargetAtTime(0, ctx.currentTime, 0.015); setTimeout(() => { if (hidden && ctx.state === 'running') ctx.suspend(); }, 120); }
      else { const p = ctx.resume(); const go = () => { nextT = ctx.currentTime + 0.06; grid.length = 0; master.gain.setTargetAtTime(1, ctx.currentTime, 0.08); }; if (p && p.then) p.then(go, () => {}); else go(); }
    };
    document.addEventListener('visibilitychange', onVis); window.addEventListener('pageshow', onVis);   // pageshow：戻る／進むのキャッシュから復帰したとき
    // バスへの反応（combat.js が直接 sfx を呼んでも、45ms 以内の同名は1回にまとめる）
    const B = R.bus;
    B.on('enemy:tell', (d) => A.sfx('tell', { attack: d && d.attack, pan: sidePan() }));
    B.on('s3:train', (d) => { if (!ctx || !live() || !V.s3) return; const S = V.s3, now = ctx.currentTime, dir = d && d.dir || 1; S.dir = dir; S.bell = now + 0.05; S.bellEnd = now + 12; S.trainAt = now + 4; });   // 踏切の警報：電車の 4 秒前から
    B.on('maneki:ring', () => { if (!ctx || !live()) return; const t = ctx.currentTime + 0.01, f = 2350 * rnd(0.98, 1.02), pan = sidePan() * 0.6;   // 招きの鈴（左の手が下へ返る時）：金属の小さな鈴。予兆の音（ガラスの一音）より低い基音・非整数の倍音（1・2.62・4.9）・短い「リン」の二打ち
      for (let j = 0; j < 2; j++) { const tt = t + j * 0.045, g = ctx.createGain(), d2 = panNode(pan, sfxBus); g.connect(d2); g.connect(gainNode(0.5, ambSend));
        [[1, 1], [2.62, 0.45], [4.9, 0.2]].forEach(([r, a]) => { const o = ctx.createOscillator(); o.frequency.value = f * r * (j ? 1.012 : 1); const og = gainNode(a, g); o.connect(og); o.start(tt); o.stop(tt + 0.6); });
        g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(0.045 * (j ? 0.6 : 1), tt + 0.002); g.gain.setTargetAtTime(0, tt + 0.004, 0.11); } });
    B.on('parry', (d) => { if (!(d && d.perfect)) pfStreak = 0; A.sfx(d && d.perfect ? 'perfect' : 'parry', { pan: sidePan() * 0.5 }); });
    B.on('dodge', () => A.sfx('dodge'));
    B.on('banta:clap', () => A.sfx('clap', { pan: sidePan() * 0.6 }));   // 番太が拍子木を打つ瞬間（chars.js が出す）
    B.on('slash', (d) => { if (d && d.hit) A.sfx('hit', { pan: sidePan() * 0.5 }); });   // 振りの音は combat.js が入力の瞬間に鳴らす
    B.on('playerHit', () => { pfStreak = 0; chainN = 0; A.sfx('hurt'); });
    B.on('break', () => A.sfx('break'));
    B.on('finisher', (d) => { if (R.state && R.state.phase === 'duel') finisherSeq(d); else A.sfx('finisher'); });
    B.on('tier', (d) => { if (!d || typeof d.value !== 'number') return; if (d.carry) { tier = Math.max(0, Math.min(4, d.value | 0)); A.tier = tier; tierEvT = performance.now(); if (live()) applyLevels(ctx.currentTime, 0.2); return; }   // 持ち越し・やり直しの段替えは儀式なし
      tierChange(d.value, d.up != null ? !!d.up : d.value > (tier || 0)); });
    B.on('juice', (d) => { const k = d && d.kind; if (k === 'nearmiss') A.sfx('nearmiss', { pan: sidePan() }); else if (k === 'bossentry') bossEntry(); });
    B.on('gapopen', () => A.sfx('gapopen', { pan: sidePan() * 0.5 }));
    B.on('charge', (d) => { if (live()) duck(0.6, Math.max(0.05, (d && d.dur) || 0.08), 0.04); });   // 3発目の溜め：曲を少し引く（唯一の予備動作）
    B.on('duel:start', (d) => { pfStreak = 0; chainN = 0; A.setMood(d && d.kind === 'boss' ? 'boss' : 'duel'); });
    B.on('duel:clear', () => { A.sfx('clear'); });
    B.on('stage:clear', () => A.setMood('win'));
    B.on('s4:flash', (d) => { if (ctx && S4 && ctx.state === 'running') thunder(ctx.currentTime + ((d && d.delay) || 0.8), (d && d.a) || 0.7); });   // ステージ4：稲光の後の遠雷
    B.on('gameover', () => A.setMood('lose'));
    B.on('ending', () => A.setMood('end'));
    B.on('pause', (d) => { if (d && d.on) A.setMood('pause'); else if (paused) { paused = false; if (ctx) { applyLevels(ctx.currentTime); ambK = -1; } } });
  };
  const sidePan = () => { const e = R.enemy; try { return e && e.root ? Math.max(-0.6, Math.min(0.6, e.root.position.x * 0.25)) : 0; } catch (err) { return 0; } };
  A._debug = () => ({ lp: musicLP && musicLP.frequency.value, mood, pending, paused, step, bar, voices, state: ctx && ctx.state, tier, bpm: A.bpm, pfStreak, chainN, fin: ctx ? { cut: +(fin.cut - ctx.currentTime).toFixed(3), ret: +(fin.ret - ctx.currentTime).toFixed(3), forced: fin.forced } : null, now: ctx && ctx.currentTime });
  A._test = { pump, tierChange, finisherSeq, bossEntry, gridAt, amb, quant: (t) => quant(t), grid: () => grid.map((g) => ({ t: g.t, i: g.i, s16: g.s16 })), marks: () => ({ cerD, cut: fin.cut, ret: fin.ret, forced: fin.forced, passN, bossT, duckLock, ambX: V.amb && Object.assign({}, V.amb) }) };
})();
