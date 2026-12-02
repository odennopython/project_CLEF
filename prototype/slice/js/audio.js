// audio.js：音楽と効果音（全部 WebAudio で合成。外部素材なし）。担当D。docs/59 の契約。
// 構成：常駐ノードの楽器（ベース・キック・スネア・ハット・アルペジオ・リード・パッド）を 16分の格子で自動化して鳴らす。
// 弾き・斬り・完璧は「次の16分（遅れは最大60ms）」へ量子化し、その時点の和音の音へ寄せる（操作が演奏になる）。
(() => {
  const R = window.RIDE, A = R.audio;
  let ctx = null, master = null, outNode = null, musicBus = null, musicLP = null, sfxBus = null, delayIn = null, noiseBuf = null, timer = null;
  let vol = { music: 0.7, sfx: 0.9 }, hidden = false, unlocked = false;
  const live = () => !!ctx && (ctx.state === 'running' || !!A._offline);   // A._offline＝試験（OfflineAudioContext で刻みながら描く）
  let musicHP = null, duckG = null, cerG = null;      // v002：低域を抜く HP／一時的なダック（音量・休止とは別の段）／昇段の儀式の音の束（とどめで黙らせる）
  const ROOT = 50;                                   // D3
  const PENT = [0, 3, 5, 7, 10];                     // 短調ペンタトニック（D F G A C）
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const pd = (d) => PENT[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5);
  const _ = null;

  // ── 和音（r＝ベースの根音、t＝和音の音。どちらも D からの半音） ──
  const CH = {
    Dm7: { r: 0, t: [0, 3, 7, 10] }, Dm9: { r: 0, t: [0, 3, 10, 14] }, Bb: { r: -4, t: [-4, 0, 3, 7] }, C: { r: -2, t: [-2, 0, 5, 7] },
    F: { r: 3, t: [3, 7, 10, 12] }, Gm: { r: -7, t: [0, 3, 5, 8] }, Am: { r: -5, t: [-2, 2, 5, 7] }, As: { r: -5, t: [-5, 0, 2, 7] },
  };
  // ── 型（16分×16） ──
  const P = (s) => s.split('').map((c) => (c === '.' ? 0 : c === 'x' ? 1 : c === 'o' ? 0.55 : c === 'O' ? 2 : 0.3));
  const LEAD = {
    // 主題（4小節の節。title で提示し、win で1オクターブ上、end で静かに戻る）
    hook: [[0, 3, 2], [2, 4, 2], [4, 5, 4], [10, 4, 2], [12, 3, 4], [16, 2, 3], [19, 3, 3], [22, 1, 8], [32, 3, 2], [34, 4, 2], [36, 5, 4], [40, 6, 2], [42, 5, 2], [44, 4, 4], [48, 5, 10], [60, 3, 2], [62, 4, 2]],
    duel: [[0, 3, 2], [3, 4, 1], [4, 5, 3], [8, 4, 2], [10, 3, 2], [12, 2, 2], [14, 3, 2], [16, 1, 6], [22, 0, 2], [24, 1, 2], [27, 2, 1], [28, 3, 4],
      [32, 2, 2], [35, 3, 1], [36, 4, 3], [40, 5, 2], [42, 4, 2], [44, 3, 2], [46, 2, 2], [48, 3, 3], [51, 1, 1], [52, 0, 7], [60, 4, 1], [62, 5, 2]],
    boss: [[0, 5, 2], [2, 4, 1], [3, 5, 1], [4, 7, 3], [8, 5, 2], [10, 4, 2], [12, 3, 2], [14, 4, 2], [16, 6, 4], [20, 5, 2], [22, 4, 2], [24, 5, 6], [30, 4, 2],
      [32, 7, 2], [34, 6, 1], [35, 7, 1], [36, 8, 3], [40, 7, 2], [42, 6, 2], [44, 5, 2], [46, 4, 2], [48, 3, 2], [50, 5, 2], [52, 8, 6], [58, 7, 1], [60, 8, 1], [61, 7, 1], [62, 8, 2]],
  };
  const MOODS = {
    title: { bpm: 100, swing: 0.16, prog: ['Dm9', 'Bb', 'Gm', 'Am'], kick: P('x.....o...x.....'), snare: P('....o.......o...'), hat: P('x.o.x.o.x.o.x.oO'),
      bass: [0, _, _, _, _, _, _, 7, 0, _, _, _, _, _, 10, _], bassLen: 3, arp: [0, _, 1, _, 2, _, 3, _, 2, _, 1, _, 2, _, 3, _], lead: 'hook',
      lv: { bass: 0.7, kick: 0.55, snare: 0.35, hat: 0.3, arp: 0.5, lead: 0.42, pad: 0.75 }, cut: 1500 },
    run: { bpm: 108, swing: 0.08, prog: ['Dm7', 'Dm7', 'F', 'C'], kick: P('x.....x.x.....o.'), snare: P('....x.......x...'), hat: P('x.x.x.x.x.x.x.O.'),
      bass: [0, _, _, 0, _, _, 12, _, 0, _, _, 0, _, 10, 12, _], bassLen: 1.6, arp: [0, 2, 1, 3, 2, 1, 3, 2, 0, 2, 1, 3, 2, 3, 1, 2], lead: null,
      lv: { bass: 0.85, kick: 0.9, snare: 0.6, hat: 0.42, arp: 0.6, lead: 0, pad: 0.5 }, cut: 2600 },
    duel: { bpm: 112, swing: 0.05, prog: ['Dm7', 'Bb', 'C', 'Dm7'], kick: P('x..x....x.x.....'), snare: P('....x..-....x..-'), hat: P('xoxoxoxoxoxoxoOo'),
      bass: [0, _, 0, 12, _, 0, _, 10, 0, _, 0, 12, _, 7, 10, 12], bassLen: 1.2, arp: [0, 2, 1, 3, 2, 1, 3, 2, 0, 2, 1, 3, 2, 3, 1, 2], lead: 'duel',
      lv: { bass: 0.95, kick: 1, snare: 0.8, hat: 0.5, arp: 0.42, lead: 0.5, pad: 0.4 }, cut: 3200 },
    boss: { bpm: 120, swing: 0, prog: ['Dm7', 'Bb', 'Gm', 'As'], kick: P('x..x..x.x..x..x.'), snare: P('....x..-.-..x.--'), hat: P('xoxoxoxoxoxoxoOo'),
      bass: [0, 0, 12, 0, 0, 12, 0, 0, 12, 0, 0, 12, 0, 10, 12, 7], bassLen: 0.8, arp: [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 3, 2, 1, 0], lead: 'boss',
      lv: { bass: 1, kick: 1, snare: 0.9, hat: 0.55, arp: 0.5, lead: 0.55, pad: 0.45 }, cut: 4200 },
    win: { bpm: 104, swing: 0.1, prog: ['F', 'C', 'Bb', 'F'], kick: P('x.......x.....o.'), snare: P('....x.......x...'), hat: P('x.o.x.o.x.o.x.O.'),
      bass: [0, _, _, 0, _, _, 7, _, 0, _, _, 0, _, 7, 12, _], bassLen: 1.6, arp: [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 3, 2, 1], lead: 'hook', leadUp: 12,
      lv: { bass: 0.8, kick: 0.7, snare: 0.5, hat: 0.35, arp: 0.6, lead: 0.55, pad: 0.6 }, cut: 3600 },
    lose: { bpm: 84, swing: 0, prog: ['Dm9', 'Gm', 'Bb', 'As'], kick: P('x...............'), snare: P('................'), hat: P('........o.......'),
      bass: [0, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _], bassLen: 10, arp: [_, _, _, _, 0, _, _, _, _, _, 2, _, _, _, 1, _], lead: null,
      lv: { bass: 0.4, kick: 0.25, snare: 0, hat: 0.12, arp: 0.3, lead: 0, pad: 0.5 }, cut: 800 },
    end: { bpm: 84, swing: 0.1, prog: ['Dm9', 'Bb', 'F', 'C'], kick: P('................'), snare: P('................'), hat: P('................'),
      bass: [0, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _], bassLen: 12, arp: [0, _, _, _, 2, _, _, _, 1, _, _, _, 3, _, _, _], lead: 'hook',
      lv: { bass: 0.4, kick: 0, snare: 0, hat: 0, arp: 0.35, lead: 0.36, pad: 0.55 }, cut: 1300 },
  };

  // ── 状態 ──
  let mood = 'title', pending = null, pendingFast = false, paused = false, step = 0, bar = 0, nextT = 0, s16 = 60 / 100 / 4, barsInMood = 0;
  const grid = [];                                   // 直近に予約した16分 {t, i(小節内の位置), s16, ch}
  // ── v002：勢いの段（docs/62 §3）。tier＝null は「段の仕組みなし」（v001 の編成のまま鳴らす） ──
  let tier = null, tierEvT = -9, cerT = -9, pfStreak = 0, chainN = 0, chainT = -9, duckLock = -9, ambOn = false, ambK = 0, ambMute = -9, passT = -9, bossT = -9;
  const fin = { t0: -9, cut: -9, ret: -9, forced: false };   // とどめ：cut＝音が抜ける時刻、ret＝全層が戻る小節頭
  const GAME = { run: 1, duel: 1, boss: 1 };          // 段が効く気分
  const TBPM = [104, 108, 112, 116, 120];
  // 段ごとの層（気分の lv に掛ける）：鈍＝ベース＋キック／研＝＋ハット／冴＝＋スネア・アルペジオ／閃＝＋リード／凪＝低域を抜き、風とリード（＋薄い和音）だけ
  const TL = [
    { bass: 1, kick: 1, snare: 0, hat: 0, arp: 0, lead: 0, pad: 0.7 }, { bass: 1, kick: 1, snare: 0, hat: 1, arp: 0, lead: 0, pad: 0.8 },
    { bass: 1, kick: 1, snare: 1, hat: 1, arp: 1, lead: 0, pad: 0.9 }, { bass: 1, kick: 1, snare: 1, hat: 1, arp: 1, lead: 1, pad: 1 },
    { bass: 0, kick: 0, snare: 0, hat: 0, arp: 0.22, lead: 1.2, pad: 1.15 }];
  const WIND = [[0.05, 480], [0.075, 680], [0.105, 950], [0.14, 1350], [0.2, 1900]];   // 風の床：[音量, 帯の中心Hz]
  const tempoOn = () => !(R.query && R.query.get('tempo') === '0') && !(R.cfg && R.cfg.tempoShift === false);
  const tiered = () => tier != null && !!GAME[mood];
  const TG = [0.74, 0.82, 0.91, 1, 1];                 // 段ごとの曲の音量（層が増えるほど少し大きく。出口の圧縮で平らになるのを防ぐ）
  const musicGain = () => vol.music * vol.music * (paused ? 0.4 : 1) * (tiered() ? TG[tier] : 1);
  const moodBpm = () => (tiered() && tempoOn() ? TBPM[tier] : MOODS[mood].bpm);
  A.bpm = 100; A.mood = 'title';
  Object.defineProperty(A, 'beat', { configurable: true, get() {
    if (live() && grid.length) {
      const now = ctx.currentTime; let g = grid[0];
      for (let k = grid.length - 1; k >= 0; k--) if (grid[k].t <= now) { g = grid[k]; break; }
      const b = ((g.i % 4) + (now - g.t) / g.s16) / 4; return ((b % 1) + 1) % 1;
    }
    return ((performance.now() / 1000) * A.bpm / 60) % 1;
  } });

  // ── 常駐の楽器 ──
  const V = {};
  function gainNode(v, dest) { const g = ctx.createGain(); g.gain.value = v; if (dest) g.connect(dest); return g; }
  function oscNode(type, f, dest, det) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det; o.connect(dest); o.start(); return o; }
  function filt(type, f, q, dest) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q == null ? 0.7 : q; if (dest) b.connect(dest); return b; }
  function panNode(p, dest) { if (!ctx.createStereoPanner) return dest; const n = ctx.createStereoPanner(); n.pan.value = p; n.connect(dest); return n; }
  function loopNoise(dest) { const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true; n.connect(dest); n.start(0, Math.random()); return n; }

  function build() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = A._mkctx ? A._mkctx() : new AC({ latencyHint: 'interactive' });
    // 出口：master → 圧縮（リミッタ）→ 軟らかい天井 → 出力
    const shaper = ctx.createWaveShaper(), curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = (i / 511.5) - 1; curve[i] = Math.tanh(x * 1.15) / Math.tanh(1.15) * 0.97; }
    shaper.curve = curve; shaper.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 10; comp.attack.value = 0.003; comp.release.value = 0.14;
    const post = gainNode(0.62, shaper); comp.connect(post);
    master = gainNode(0, comp); outNode = shaper;
    musicLP = filt('lowpass', 18000, 0.5, null); musicBus = gainNode(vol.music, master);
    musicHP = filt('highpass', 20, 0.5, null); duckG = gainNode(1, musicBus); musicLP.connect(musicHP); musicHP.connect(duckG);   // 曲：LP → HP（低域を抜く）→ ダック → 音量
    sfxBus = gainNode(vol.sfx, master); cerG = gainNode(1, sfxBus);
    const len = ctx.sampleRate; noiseBuf = ctx.createBuffer(1, len, len); { const d = noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; }
    // 遅延（付点8分）。残響の代わりに空間を作る。軽い
    const dl = ctx.createDelay(1); dl.delayTime.value = s16 * 3; const fb = gainNode(0.32, null), dlp = filt('lowpass', 2600, 0.5, null), dOut = gainNode(0.5, musicLP);
    delayIn = gainNode(1, dl); dl.connect(dlp); dlp.connect(fb); fb.connect(dl); dlp.connect(dOut); V.delay = dl;
    const layer = (name, v) => { V[name + 'L'] = gainNode(v, musicLP); return V[name + 'L']; };
    // ベース
    { const L = layer('bass', 0), g = gainNode(0, L), f = filt('lowpass', 300, 3, g); V.bassA = oscNode('sawtooth', 73, f); const sg = gainNode(0.45, g); V.bassB = oscNode('sine', 73, sg); V.bassG = g; V.bassF = f; }
    // キック
    { const L = layer('kick', 0), g = gainNode(0, L); V.kickO = oscNode('sine', 50, g); V.kickG = g; }
    // スネア（雑音＋胴）
    { const L = layer('snare', 0), g = gainNode(0, L), bp = filt('bandpass', 2100, 0.6, g); loopNoise(bp); const hp = filt('highpass', 5000, 0.5, g); const hg = gainNode(0.5, hp); loopNoise(hg);
      const tg = gainNode(0, L); V.snO = oscNode('triangle', 185, tg); V.snG = g; V.snTG = tg; }
    // ハット
    { const L = layer('hat', 0), g = gainNode(0, panNode(0.25, L)), hp = filt('highpass', 8200, 0.8, g); loopNoise(hp); V.hatG = g; }
    // アルペジオ
    { const L = layer('arp', 0), g = gainNode(0, panNode(-0.3, L)), f = filt('lowpass', 2600, 2, g); V.arpA = oscNode('square', 440, gainNode(0.5, f)); V.arpB = oscNode('sawtooth', 440, gainNode(0.5, f), 9); V.arpG = g; V.arpF = f;
      const s = gainNode(0.35, delayIn); g.connect(s); }
    // リード
    { const L = layer('lead', 0), g = gainNode(0, panNode(0.15, L)), f = filt('lowpass', 3200, 3, g); V.leadA = oscNode('sawtooth', 440, gainNode(0.55, f), -6); V.leadB = oscNode('square', 440, gainNode(0.3, f), 6); V.leadG = g; V.leadF = f;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 5.6; const lg = gainNode(7, null); lfo.connect(lg); lg.connect(V.leadA.detune); lg.connect(V.leadB.detune); lfo.start();
      const s = gainNode(0.45, delayIn); g.connect(s); }
    // パッド（4声）
    { const L = layer('pad', 0), pump = gainNode(1, L), f = filt('lowpass', 900, 0.7, pump); V.pad = [0, 1, 2, 3].map((i) => oscNode(i % 2 ? 'sawtooth' : 'triangle', 220, gainNode(0.2, f), (i - 1.5) * 7)); V.padF = f; V.pump = pump;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11; const lg = gainNode(260, f.frequency); lfo.connect(lg); lfo.start(); }
    // v002：風の床（段で太くなる帯域雑音）、車輪の転がり、近景の通過音2声（左右）。全部 常駐ノードの自動化（毎回ノードを作らない）
    { const wg = gainNode(0, sfxBus), wf = filt('bandpass', 500, 0.55, wg); loopNoise(wf); V.windG = wg; V.windF = wf;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.19; const lg = gainNode(120, wf.frequency); lfo.connect(lg); lfo.start();
      const rg = gainNode(0, sfxBus), rf = filt('bandpass', 240, 1.1, rg); loopNoise(rf); V.rollG = rg;
      V.pass = [-0.85, 0.85].map((p) => { const g = gainNode(0, panNode(p, sfxBus)), f = filt('bandpass', 2400, 2.2, g); loopNoise(f); return { g, f }; }); }
    A.ctx = ctx; A.master = outNode; A.musicBus = musicBus; A.sfxBus = sfxBus;
    return true;
  }

  // ── 予約（常駐ノードの自動化） ──
  const env = (p, t, peak, a, hold, rel) => { p.setTargetAtTime(peak, t, a); p.setTargetAtTime(0, t + hold, rel); };
  function kick(t, v) { const f = V.kickO.frequency; f.cancelScheduledValues(t); f.setValueAtTime(230, t); f.exponentialRampToValueAtTime(48, t + 0.1); env(V.kickG.gain, t, 0.8 * v, 0.0025, 0.07, 0.07);
    const p = V.pump.gain; p.setTargetAtTime(0.45, t, 0.004); p.setTargetAtTime(1, t + 0.06, 0.09); }
  function snare(t, v) { env(V.snG.gain, t, 0.8 * v, 0.0015, 0.03, 0.055); const f = V.snO.frequency; f.setValueAtTime(240, t); f.exponentialRampToValueAtTime(170, t + 0.07); env(V.snTG.gain, t, 0.35 * v, 0.002, 0.03, 0.04); }
  function hat(t, v) { const open = v > 1.5; env(V.hatG.gain, t, open ? 0.34 : 0.34 * v, 0.001, open ? 0.06 : 0.012, open ? 0.07 : 0.018); }
  function bassNote(t, m, len, cut) { const f = hz(m); V.bassA.frequency.setTargetAtTime(f, t, 0.004); V.bassB.frequency.setTargetAtTime(f, t, 0.004);
    V.bassF.frequency.setTargetAtTime(Math.min(cut, 1800), t, 0.004); V.bassF.frequency.setTargetAtTime(380, t + 0.03, 0.1); env(V.bassG.gain, t, 0.42, 0.004, len, 0.035); }
  function arpNote(t, m, len, cut) { const f = hz(m); V.arpA.frequency.setValueAtTime(f, t); V.arpB.frequency.setValueAtTime(f, t); V.arpF.frequency.setTargetAtTime(cut, t, 0.003); V.arpF.frequency.setTargetAtTime(cut * 0.35, t + 0.02, 0.06); env(V.arpG.gain, t, 0.34, 0.003, len, 0.04); }
  function leadNote(t, m, len, cut) { const f = hz(m); V.leadA.frequency.setTargetAtTime(f, t, 0.012); V.leadB.frequency.setTargetAtTime(f, t, 0.012); V.leadF.frequency.setTargetAtTime(cut * 1.2, t, 0.01); V.leadF.frequency.setTargetAtTime(cut * 0.5, t + 0.05, 0.15); env(V.leadG.gain, t, 0.36, 0.008, len, 0.06); }
  function padChord(t, ch) { const ts = ch.t; V.pad.forEach((o, i) => o.frequency.setTargetAtTime(hz(ROOT + 12 + ts[i % ts.length] + (i === 3 ? 12 : 0)), t, 0.06)); }

  function applyMood(name, t) {
    const M = MOODS[name]; mood = name; A.mood = name; A.bpm = moodBpm(); s16 = 60 / A.bpm / 4; barsInMood = 0;
    V.delay.delayTime.setTargetAtTime(s16 * 3, t, 0.05);
    applyLevels(t);
  }
  function applyLevels(t, tc) {
    const M = MOODS[mood], k = paused ? 0.25 : 1, ti = tiered(), TLv = ti ? TL[tier] : null;
    ['bass', 'kick', 'snare', 'hat', 'arp', 'lead', 'pad'].forEach((n) => { let v = M.lv[n]; if (paused && (n === 'kick' || n === 'snare' || n === 'lead')) v *= k; if (TLv) v *= TLv[n]; else if (n === 'lead' && barsInMood < 4 && (mood === 'duel' || mood === 'boss')) v = 0; V[n + 'L'].gain.setTargetAtTime(v, t, tc || 0.12); });
    musicHP.frequency.setTargetAtTime(ti && tier === 4 ? 270 : 20, t, tc || 0.12);                 // 凪：低域を抜く
    V.padF.frequency.setTargetAtTime(paused ? 500 : Math.min(2200, M.cut * 0.65), t, 0.2);
    musicBus.gain.setTargetAtTime(musicGain(), t, tc || 0.1);
    musicLP.frequency.setTargetAtTime(paused ? 700 : 18000, t, 0.12);
  }
  function schedStep(t) {
    const i = step % 16;
    if (pending && (i === 0 || (pendingFast && i % 4 === 0))) { if (i !== 0) { step = 0; } applyMood(pending, t); pending = null; pendingFast = false; bar = 0; return schedStep(t); }
    if (fin.forced && t >= fin.ret - 0.004) { fin.forced = false; if (i !== 0) { step = 0; bar++; barsInMood++; return schedStep(t); } }   // とどめ：戻りの拍を小節頭に付け替える（無音の間に小節を切り詰める）
    const M = MOODS[mood];
    if (i === 0) { if (barsInMood === 4) applyLevels(t);
      const nb = moodBpm(); if (nb !== A.bpm) { A.bpm = nb; s16 = 60 / nb / 4; V.delay.delayTime.setTargetAtTime(s16 * 3, t, 0.05); } }   // テンポは小節頭でだけ変える（量子化の格子はそのまま追従する）
    passBy(t, i);
    const ch = CH[M.prog[bar % M.prog.length]];
    const sw = (i % 2) ? M.swing * s16 : 0, ts = t + sw;
    grid.push({ t, i, s16, ch }); if (grid.length > 12) grid.shift();
    if (i === 0) padChord(t, ch);
    const fill = pending && i >= 12, last = (barsInMood % 8 === 7);
    if (M.kick[i] && !(last && i >= 8 && mood !== 'boss')) kick(ts, M.kick[i]);
    let sn = M.snare[i]; if (fill) sn = 0.5 + (i - 12) * 0.15; else if (last && i >= 13 && (mood === 'duel' || mood === 'boss' || mood === 'run')) sn = Math.max(sn, 0.45 + (i - 13) * 0.2);
    if (sn) snare(ts, sn);
    if (M.hat[i]) hat(ts, M.hat[i]);
    const b = M.bass[i]; if (b != null) bassNote(ts, ROOT - 12 + ch.r + b, s16 * M.bassLen, M.cut * 0.5);
    const a = M.arp[i]; if (a != null) { const up = (barsInMood % 4 >= 2 && i >= 8) ? 12 : 0; arpNote(ts, ROOT + 24 + ch.t[a % ch.t.length] + up, s16 * 0.55, M.cut); }
    if (M.lead) { const ph = LEAD[M.lead], pos = (bar % 4) * 16 + i; for (let k = 0; k < ph.length; k++) if (ph[k][0] === pos) { leadNote(ts, ROOT + 24 + (M.leadUp || 0) + pd(ph[k][1]), s16 * ph[k][2] * 0.85, M.cut); break; } }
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
    // v002：段は R.state.tier を見張る（バス 'tier' が来ない変化＝やり直し等は、儀式なしで層だけ替える）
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

  // ── v002：風の床と近景の通過音（pump から 約8Hz、変化があったときだけ触る） ──
  function amb(now) {
    if (!V.windG) return; const ph = R.state && R.state.phase, on = !paused && (ph === 'duel' || ph === 'intro') && !!GAME[mood];
    const tr = tier == null ? 1 : tier, ts = (R.cfg && R.cfg.tierSpeed && R.cfg.tierSpeed[tr]) || 1, mute = now < ambMute;
    let sp = on ? Math.max(0.25, Math.min(1.5, (R.speedMul == null ? 1 : R.speedMul) / ts)) : 0; if (mute) sp *= 0.12;   // 止め（ヒットストップ）で風も引く。過速で吹く
    ambOn = on && !mute;
    const k = Math.round(sp * 12) + tr * 100 + (now < bossT ? 1000 : 0) + (on ? 5000 : 0); if (k === ambK) return; ambK = k;
    V.windG.gain.setTargetAtTime(on ? WIND[tr][0] * (0.3 + 0.7 * sp) : 0, now, 0.07); V.windF.frequency.setTargetAtTime(WIND[tr][1] * (0.6 + 0.4 * Math.min(1.2, sp)), now, 0.1);
    V.rollG.gain.setTargetAtTime(on ? (now < bossT ? 0.3 : 0.035) : 0, now, 0.05);
  }
  // 近景の通過音：8分（閃・凪は16分の裏にも少し）に確率で。1秒に6回まで（間隔 170ms 以上）。左右どちらかで、帯の中心が下がる（すれ違い）
  function passBy(t, i) {
    if (!ambOn || tier == null || !V.pass || t < ambMute || t - passT < 0.17) return;
    const p = (i % 2 === 0) ? [0.16, 0.28, 0.42, 0.55, 0.62][tier] : (tier >= 3 ? 0.2 : 0); if (Math.random() >= p) return;
    passT = t; passN++; const c = V.pass[Math.random() < 0.5 ? 0 : 1], f0 = 1500 + Math.random() * 2600, g = 0.05 + 0.022 * tier;
    c.f.frequency.setValueAtTime(f0 * 1.25, t); c.f.frequency.exponentialRampToValueAtTime(f0 * 0.6, t + 0.13);
    c.g.gain.setTargetAtTime(g, t, 0.022); c.g.gain.setTargetAtTime(0, t + 0.05, 0.035);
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
  function lpDip(f, dur) { const now = ctx.currentTime; if (now < fin.ret) return; const p = musicLP.frequency; p.cancelScheduledValues(now); p.setTargetAtTime(f, now, 0.012); p.setTargetAtTime(paused ? 700 : 18000, now + dur, 0.07); }
  // 「ドン」：低い胴＋中域の打ち＋鋭い接触（3層を同時刻に）。iPhone は振動が無いので、これが手応えの代わり
  function don(t, g, dest) {
    one('sine', 150, 36, t, 0.34, 0.95 * g, { ft: 0.16, dest }); one('triangle', 300, 62, t, 0.1, 0.3 * g, { ft: 0.08, dest });
    nz(t, 0.035, 0.45 * g, { type: 'lowpass', f0: 3200, f1: 420, q: 0.7, dest }); nz(t, 0.016, 0.24 * g, { type: 'highpass', f0: 4200, dest });
  }
  // 逆再生風の上昇雑音（t0→t1 で音量と帯が上がり、t1 で切れる）
  function riser(t0, t1, g, dest) {
    if (t1 - t0 < 0.04) return; const n = ctx.createBufferSource(); n.buffer = noiseBuf; const f = filt('bandpass', 500, 1.3, null); f.frequency.setValueAtTime(450, t0); f.frequency.exponentialRampToValueAtTime(7200, t1);
    const gn = ctx.createGain(); gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(g, t1); gn.gain.setTargetAtTime(0, t1, 0.007);
    n.connect(f); f.connect(gn); gn.connect(dest || sfxBus); n.start(t0, Math.random() * 0.5); n.stop(t1 + 0.07);
  }
  // 昇段の儀式（WHOOSH、約0.9秒）：0ms 低域を抜く → 逆再生風の上昇 → 次の拍（0.2〜0.5秒先）で「ドン」＋新しい層＋風の一吹き。降段：LPF 400ms＋短い下降音（文字なし）
  function tierChange(v, up) {
    v = Math.max(0, Math.min(4, v | 0)); const prev = tier; tier = v; A.tier = v; tierEvT = performance.now();
    if (!live() || hidden) return; const now = ctx.currentTime;
    if (!GAME[mood] || prev == null) { applyLevels(now, 0.12); return; }
    if (!up) { applyLevels(now, 0.1); lpDip(520, 0.4); one('sine', 330, 185, now + 0.004, 0.2, 0.1, { ft: 0.24, a: 0.012 }); one('triangle', 165, 92, now + 0.004, 0.2, 0.08, { ft: 0.24, a: 0.012 }); return; }
    if (now < fin.ret + 0.4) { applyLevels(Math.max(now, fin.ret), 0.02); return; }                 // とどめの昇段：小節頭の復帰の「ドン」が兼ねる
    if (now - cerT < 1.1) { applyLevels(now, 0.05); return; } cerT = now;
    let tD = gridAt(now + 0.2, 4); if (tD - now > 0.5) tD = gridAt(now + 0.2, 2); if (tD - now > 0.5) tD = now + 0.25; cerD = tD;
    musicHP.frequency.cancelScheduledValues(now); musicHP.frequency.setTargetAtTime(650, now, 0.012);       // 低域を抜く（120ms 以上、ドンまで）
    riser(now + 0.06, tD, 0.44, cerG); one('sine', 180, 720, now + 0.06, 0.02, 0.06, { a: tD - now - 0.07, ft: tD - now - 0.06, dest: cerG });
    don(tD, 1, cerG); nz(tD, 0.5, 0.36, { f0: 3400, f1: 700, q: 0.7, a: 0.012, dest: cerG }); nz(tD, 0.3, 0.14, { type: 'highpass', f0: 8000, a: 0.004, dest: cerG });   // ドン＋風の一吹き
    const ch = (grid.length ? grid[grid.length - 1].ch : CH.Dm7), f = hz(ROOT + 12 + ch.r + 12); [0, 7, 12].forEach((s2) => one('sawtooth', f * Math.pow(2, s2 / 12), 0, tD, 0.3, 0.05, { hold: 0.05, dest: cerG }));
    applyLevels(tD, 0.02);                                                                           // 新しい層はドンと同時に入る（HP もここで戻る）
  }
  // とどめ：0ms 曲を絞る → 120ms 斬り（鋭い接触）と同時に曲が抜け、細い高い余韻だけ → 次の小節頭（0.55〜1.05秒先。無ければその窓の拍を小節頭に付け替える）で全層復帰＋「ドン」
  function finisherSeq(d) {
    if (!live() || hidden) return; const now = ctx.currentTime; if (now < fin.ret + 0.3) return;
    let lo = 0.56, hi = 1.04; if (d && d.resumeAt > 0.3) { lo = Math.max(0.45, d.resumeAt - 0.24); hi = d.resumeAt + 0.24; } if (d && d.returnIn > 0.3) { lo = d.returnIn - 0.15; hi = d.returnIn + 0.15; }
    let ret = gridAt(now + lo, 16), forced = false;
    if (ret > now + hi) { forced = true; ret = gridAt(now + lo, 4); if (ret > now + hi) ret = gridAt(now + lo, 2); if (ret > now + hi + 0.1) ret = now + (lo + hi) / 2; }
    const cut = now + 0.12; fin.t0 = now; fin.cut = cut; fin.ret = ret; fin.forced = forced; ambMute = ret; ambK = -1;
    cerG.gain.cancelScheduledValues(now); cerG.gain.setTargetAtTime(0, now, 0.008); cerG.gain.setTargetAtTime(1, ret + 0.02, 0.01);      // 途中の儀式の音は黙らせる
    musicLP.frequency.cancelScheduledValues(now); musicLP.frequency.setTargetAtTime(380, now, 0.035); musicLP.frequency.setTargetAtTime(paused ? 700 : 18000, ret, 0.012);
    duckG.gain.cancelScheduledValues(now); duckG.gain.setTargetAtTime(0.015, cut, 0.008); duckG.gain.setTargetAtTime(1, ret, 0.005); duckLock = ret;
    V.windG.gain.setTargetAtTime(0.004, cut, 0.02);
    // 斬り：鋭い接触＋短い胴（即）。そのあとは細い高い余韻だけ
    nz(cut, 0.03, 0.5, { type: 'highpass', f0: 4500 }); nz(cut, 0.07, 0.3, { f0: 2600, f1: 900, q: 1 }); one('sine', 180, 70, cut, 0.06, 0.35);
    const tail = ret - cut; one('sine', 3520, 3490, cut, tail * 0.9, 0.035, { a: 0.004 }); one('sine', 5280, 5230, cut, tail * 0.6, 0.02, { a: 0.004 }); nz(cut, tail * 0.7, 0.03, { type: 'highpass', f0: 9500, a: 0.004 });
    // 復帰：短い上昇 → 小節頭で「ドン」＋和音＋高域の広がり
    riser(Math.max(cut + 0.1, ret - 0.3), ret, 0.2); don(ret, 1.15); nz(ret, 0.2, 0.4, { type: 'lowpass', f0: 5000, f1: 300, q: 0.7 }); nz(ret, 0.7, 0.14, { type: 'highpass', f0: 7000, a: 0.004 });
    const ch = (grid.length ? grid[grid.length - 1].ch : CH.Dm7), f = hz(ROOT + ch.r + 12);
    [0, 7, 12, 19].forEach((s2, k) => { one('sawtooth', f * Math.pow(2, s2 / 12), 0, ret, 0.8, 0.075, { hold: 0.2 }); one('square', f * 2 * Math.pow(2, s2 / 12), 0, ret + 0.02 * k, 0.45, 0.03, { hold: 0.1 }); });
    applyLevels(ret, 0.02);
  }
  A.finisherPlan = () => (ctx && fin.ret > ctx.currentTime ? { cutIn: fin.cut - ctx.currentTime, returnIn: fin.ret - ctx.currentTime + outLat(), forced: fin.forced } : null);
  // 無風の登場：曲が止まり、車輪の音だけ2拍（風も止む）
  function bossEntry() {
    if (!live() || hidden) return; const now = ctx.currentTime; if (now - bossT < 5 && bossT > 0) return;
    const b = 60 / A.bpm, dur = b * 2; bossT = now + dur; ambMute = Math.max(ambMute, now + dur); ambK = -1;
    duck(0, dur, 0.02, true); amb(now);
    for (let k = 0; k < 4; k++) { const t = now + 0.05 + k * b * 0.5 + (k % 2 ? 0.07 : 0); nz(t, 0.012, 0.3, { f0: 1500, q: 2 }); one('triangle', 210, 120, t, 0.03, 0.2); }   // 継ぎ目を踏む音
  }

  // ── 効果音（1発ごとの短いノード。同時発音は上限つき） ──
  let voices = 0; const MAXV = 9, lastAt = {}, vEnd = [];
  function one(type, f0, f1, t, dur, g, o) {
    o = o || {}; const os = ctx.createOscillator(), gn = ctx.createGain(); os.type = type; os.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) os.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + (o.ft || dur));
    const a = o.a || 0.003; gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(g, t + a); gn.gain.setTargetAtTime(0, t + a + (o.hold || 0), dur / 4);
    os.connect(gn); gn.connect(o.dest || sfxBus); os.start(t); os.stop(t + a + (o.hold || 0) + dur * 1.6 + 0.02); return gn;
  }
  function nz(t, dur, g, o) {
    o = o || {}; const n = ctx.createBufferSource(); n.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = o.type || 'bandpass'; f.Q.value = o.q == null ? 1 : o.q;
    f.frequency.setValueAtTime(o.f0 || 2000, t); if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + dur);
    const gn = ctx.createGain(), a = o.a || 0.002; gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(g, t + a); gn.gain.setTargetAtTime(0, t + a + (o.hold || 0), dur / 4);
    n.connect(f); f.connect(gn); gn.connect(o.dest || sfxBus); n.start(t, Math.random() * 0.8); n.stop(t + a + (o.hold || 0) + dur * 1.6 + 0.02);
  }
  // 量子化（v002）：接触の音は即時、音程付きの胴は次の16分へ（100ms を超えて待つときだけ、手前の32分へ。必ず格子の上）。
  function quant(now) {
    let g = null; for (let k = grid.length - 1; k >= 0; k--) if (grid[k].t <= now + 0.0005) { g = grid[k]; break; }
    if (!g) return { t: now, ch: grid.length ? grid[0].ch : CH.Dm7 };
    let ch = g.ch, t = now; const n16 = g.t + g.s16, n32 = g.t + g.s16 / 2;
    if (now - g.t < 0.012) t = now; else if (n16 - now <= 0.1 || n32 <= now) { t = n16; for (const q of grid) if (Math.abs(q.t - n16) < 0.004) ch = q.ch; } else t = n32;
    return { t, ch };
  }
  A._lastQuant = 0;
  const tone = (ch, i, oct) => hz(ROOT + 12 * oct + ch.t[((i % ch.t.length) + ch.t.length) % ch.t.length] + 12 * Math.floor(i / ch.t.length));
  const SFX = {
    ui_move(t) { one('square', 1180, 1180, t, 0.035, 0.12); one('sine', 2360, 2360, t, 0.03, 0.06); return 0.1; },
    ui_ok(t, o, q) { one('square', tone(q.ch, 2, 3), 0, t, 0.06, 0.14); one('square', tone(q.ch, 4, 3), 0, t + 0.07, 0.12, 0.16); one('sine', tone(q.ch, 4, 4), 0, t + 0.07, 0.16, 0.08); nz(t, 0.04, 0.12, { type: 'highpass', f0: 6000 }); return 0.4; },
    ui_back(t, o, q) { one('square', tone(q.ch, 3, 3), 0, t, 0.05, 0.13); one('square', tone(q.ch, 0, 3), 0, t + 0.06, 0.1, 0.14); return 0.3; },
    tell(t, o, q) { const k = o.attack === 'thrust' ? 2 : o.attack === 'sweep' ? 0 : 1, f = tone(q.ch, [0, 2, 4][k], 4);
      one('sine', f, f * 1.01, t, 0.22, 0.2, { a: 0.004 }); one('triangle', f * 2, f * 2.02, t, 0.12, 0.1); nz(t, 0.16, 0.14, { f0: 2500, f1: 9000, q: 3, a: 0.05 }); return 0.4; },
    parry(t, o, q) { const c = (R.state && R.state.combo) || 0, f = tone(q.ch, c % 6, 3);
      nz(o.now, 0.03, 0.42, { type: 'highpass', f0: 3500 }); one('sine', 160, 62, o.now, 0.06, 0.34);   // 接触と短い低域は即時（応答）。音程の胴は格子へ
      one('square', f, 0, t, 0.11, 0.2); one('square', f * 2.76, 0, t, 0.07, 0.13); one('sine', f * 5.4, 0, t, 0.05, 0.1); one('triangle', f * 2, 0, t, 0.2, 0.14);
      nz(t, 0.06, 0.24, { f0: 5200, q: 2 }); return 0.45; },
    // 一拍：金属の接触＋サブ60ms は即時、直後に曲を1拍ダック。鐘の胴は格子へ、音程は連続数でペンタトニックを上る
    perfect(t, o, q) { const k = Math.min(pfStreak, 9), s = Math.min(0.07, (60 / A.bpm) / 8); pfStreak++;
      nz(o.now, 0.03, 0.5, { type: 'highpass', f0: 4500 }); one('square', 3136, 0, o.now, 0.04, 0.1); one('sine', 4699, 0, o.now, 0.07, 0.09); one('sine', 6271, 0, o.now, 0.05, 0.06);
      one('sine', 105, 46, o.now, 0.06, 0.62, { ft: 0.06 });
      duck(0.32, 60 / A.bpm * 0.85, 0.06);
      [0, 2, 4].forEach((d, j) => { const f = hz(ROOT + 24 + pd(k + d)); one('triangle', f, 0, t + j * s, 0.24, 0.2); one('sine', f * 2, 0, t + j * s, 0.16, 0.1); one('square', f, 0, t + j * s, 0.05, 0.07); });
      const f0 = hz(ROOT + 12 + pd(k)); one('square', f0 * 2.76, 0, t, 0.08, 0.13); one('sine', f0 * 5.4, 0, t, 0.06, 0.09);
      nz(t, 0.09, 0.26, { f0: 7000, q: 1.5 }); nz(t + 0.02, 0.5, 0.1, { type: 'highpass', f0: 9000, a: 0.02 }); return 0.8; },
    slash(t, o, q) { const f = hz(ROOT + 12 + q.ch.r + 12);
      nz(o.now, 0.13, 0.42, { f0: 900, f1: 7500, q: 1.6, a: 0.015 }); nz(o.now, 0.012, 0.2, { type: 'highpass', f0: 6500 });
      one('sawtooth', f * 2, f, t, 0.09, 0.13, { ft: 0.07 }); one('square', f * 3, f * 1.5, t, 0.06, 0.07); one('triangle', f, f * 0.5, t, 0.08, 0.14, { ft: 0.07 }); return 0.35; },
    // 斬り命中：3層（鋭い接触＋肉厚の胴＋短い低域）を同時刻に。連鎖の n 発目で音程が上がり、3発目はサブと広がりが付く
    hit(t, o, q) { const pn = ctx.currentTime; chainN = (pn - chainT < 1.5) ? Math.min(chainN + 1, 6) : 1; chainT = pn; const n = (ctx.currentTime < fin.ret) ? 1 : chainN, f = hz(ROOT + 12 + pd(n + 1));
      nz(t, 0.025, 0.42, { type: 'highpass', f0: 5200 }); nz(t, 0.07, 0.5, { type: 'lowpass', f0: 2600, f1: 500, q: 0.7 });
      one('sawtooth', f, f * 0.94, t, 0.1, 0.17); one('square', f * 2, 0, t, 0.06, 0.08); one('sine', 230, 52, t, 0.12, 0.6);
      if (n >= 3) { one('sine', 82, 34, t, 0.3, 0.8, { ft: 0.2 }); nz(t, 0.4, 0.13, { type: 'highpass', f0: 6500, a: 0.004 }); one('triangle', f * 1.5, 0, t, 0.22, 0.1); }
      return n >= 3 ? 0.7 : 0.4; },
    // 被弾：鈍い打撃だけ（叫ばせない）。曲は 300ms こもる
    hurt(t) { nz(t, 0.11, 0.55, { type: 'lowpass', f0: 1100, f1: 220, q: 0.7 }); one('sine', 125, 42, t, 0.16, 0.6, { ft: 0.12 }); one('triangle', 190, 70, t, 0.1, 0.22, { ft: 0.09 }); nz(t, 0.012, 0.16, { type: 'highpass', f0: 3000 });
      lpDip(480, 0.3); return 0.5; },
    break(t, o, q) { one('sine', 140, 34, t, 0.3, 0.7, { ft: 0.25 }); nz(t, 0.25, 0.35, { type: 'highpass', f0: 3000, a: 0.002 }); nz(t, 0.02, 0.4, { type: 'highpass', f0: 6500 }); one('triangle', 620, 150, t, 0.16, 0.12, { ft: 0.2 });   // ガラス質の割れ＋下降する低音
      for (let k = 0; k < 6; k++) one('sine', tone(q.ch, k * 2 + 1, 5) * (1 + (Math.random() - 0.5) * 0.04), 0, t + 0.012 * k + Math.random() * 0.03, 0.14 + Math.random() * 0.12, 0.07);
      nz(t + 0.03, 0.4, 0.12, { f0: 6000, f1: 2000, q: 4 }); return 0.9; },
    // とどめ：決闘中は「無音 → 小節頭で復帰」の時間割（finisherSeq）。それ以外（リザルトの判子など）は「ドン」＋和音の一発
    finisher(t, o, q) { if (R.state && R.state.phase === 'duel') { finisherSeq(o.data); return 0.3; }
      const f = hz(ROOT + q.ch.r + 12); don(t, 1.1); nz(t, 0.2, 0.4, { type: 'lowpass', f0: 5000, f1: 300, q: 0.7 }); nz(t, 0.6, 0.14, { type: 'highpass', f0: 7000, a: 0.004 });
      [0, 7, 12, 19].forEach((s2, k) => { one('sawtooth', f * Math.pow(2, s2 / 12), 0, t, 0.9, 0.08, { hold: 0.25 }); one('square', f * 2 * Math.pow(2, s2 / 12), 0, t + 0.02 * k, 0.5, 0.032, { hold: 0.1 }); }); return 1.4; },
    whoosh(t) { nz(t, 0.16, 0.26, { f0: 500, f1: 3200, q: 1.2, a: 0.05 }); return 0.3; },
    dodge(t) { nz(t, 0.11, 0.3, { f0: 1500, f1: 7000, q: 1.8, a: 0.03 }); one('sine', 520, 1300, t, 0.06, 0.07, { ft: 0.09, a: 0.02 }); return 0.25; },
    ollie(t) { nz(t, 0.02, 0.5, { f0: 1700, q: 1.5 }); one('triangle', 240, 120, t, 0.04, 0.4); one('sine', 330, 880, t + 0.02, 0.07, 0.1, { ft: 0.14, a: 0.03 }); nz(t + 0.03, 0.14, 0.1, { f0: 800, f1: 4000, q: 1, a: 0.05 }); return 0.3; },
    land(t) { one('sine', 150, 55, t, 0.08, 0.6); nz(t, 0.03, 0.45, { f0: 1300, q: 1.2 }); nz(t + 0.02, 0.2, 0.12, { type: 'lowpass', f0: 900, f1: 300, q: 0.7, a: 0.02 }); return 0.35; },
    // v002 の追加：紙一重の「チッ」、差が開く上昇2音、空タップの軽い切り音、ドン
    nearmiss(t) { one('sine', 7040, 6900, t, 0.035, 0.11); one('sine', 9397, 0, t, 0.025, 0.06); nz(t, 0.012, 0.16, { type: 'highpass', f0: 9000 }); return 0.15; },
    gapopen(t, o, q) { const s = 60 / A.bpm / 4; one('triangle', tone(q.ch, 2, 4), 0, t, 0.08, 0.13); one('triangle', tone(q.ch, 4, 4), 0, t + s, 0.14, 0.15); one('sine', tone(q.ch, 4, 5), 0, t + s, 0.1, 0.06); return 0.4; },
    tap(t) { nz(t, 0.03, 0.14, { f0: 3800, f1: 7000, q: 1.5 }); return 0.08; },
    // docs/70 の追加（結果ごとに別の楽器）。blocked＝斬りが相手の刃に受けられた：詰まった鉄（高域なし・下がる）。弾きの成功（澄んだ高域＋音程）と取り違えない
    blocked(t) { nz(t, 0.05, 0.42, { f0: 1150, q: 4 }); one('square', 208, 138, t, 0.07, 0.2, { ft: 0.06 }); one('sawtooth', 311, 180, t, 0.05, 0.1, { ft: 0.05 }); one('sine', 96, 50, t, 0.09, 0.42, { ft: 0.08 }); return 0.3; },
    // guard＝受け（早すぎた弾き）：こもった打撃。金属の響きは短く低い
    guard(t) { nz(t, 0.07, 0.5, { type: 'lowpass', f0: 900, f1: 320, q: 0.8 }); one('triangle', 262, 150, t, 0.07, 0.24, { ft: 0.06 }); one('sine', 120, 62, t, 0.1, 0.45, { ft: 0.09 }); return 0.3; },
    // glint＝着弾の直前の「いま」：ごく短い高い一音（予兆の音より1オクターブ上）
    glint(t) { one('sine', 5274, 5274, t, 0.03, 0.1); one('sine', 7902, 0, t, 0.02, 0.05); nz(t, 0.01, 0.1, { type: 'highpass', f0: 8500 }); return 0.1; },
    // 失敗の理由：早い＝上がる2音（高）／遅い＝下がる2音（低）／操作違い＝同じ濁った音を2回
    miss_early(t) { one('triangle', 880, 880, t + 0.05, 0.05, 0.2); one('triangle', 1320, 1320, t + 0.12, 0.07, 0.22); return 0.35; },
    miss_late(t) { one('triangle', 392, 392, t + 0.02, 0.07, 0.24); one('triangle', 262, 247, t + 0.11, 0.12, 0.26); return 0.4; },
    miss_wrong(t) { one('square', 233, 233, t + 0.05, 0.06, 0.15); one('square', 247, 247, t + 0.05, 0.06, 0.1); one('square', 233, 233, t + 0.15, 0.07, 0.15); one('square', 247, 247, t + 0.15, 0.07, 0.1); return 0.4; },
    // 選ぶ危険（docs/01「核は弾き中心に戻す」）：rally＝立ち直りの予兆（刃を引き起こす擦れ＋上がる2音。差の終わりが近い）／counter＝欲張った斬りへの返しの起こり（鋭い鍔鳴り）／deep＝抜けの後の深手（低い胴＋布の裂け）
    rally(t) { nz(t, 0.18, 0.2, { f0: 1800, f1: 5200, q: 3, a: 0.06 }); one('triangle', 660, 660, t, 0.06, 0.16); one('triangle', 988, 988, t + 0.09, 0.08, 0.18); return 0.3; },
    counter(t) { nz(t, 0.02, 0.45, { type: 'highpass', f0: 6000 }); one('square', 1568, 1480, t, 0.05, 0.14); one('sawtooth', 392, 196, t, 0.1, 0.16, { ft: 0.08 }); one('sine', 98, 49, t, 0.12, 0.4); return 0.35; },
    deep(t) { one('sine', 70, 30, t, 0.34, 0.85, { ft: 0.28 }); nz(t, 0.3, 0.32, { type: 'lowpass', f0: 3200, f1: 260, q: 0.8 }); nz(t + 0.02, 0.22, 0.12, { f0: 1200, f1: 400, q: 2 }); return 0.6; },
    don(t) { don(t, 1); return 0.6; },
    clear(t, o, q) { const s = 60 / A.bpm / 4; [0, 1, 2, 3, 4, 6].forEach((d, k) => { const f = tone(q.ch, d, 4); one('square', f, 0, t + k * s, k === 5 ? 0.5 : 0.1, 0.12, { hold: k === 5 ? 0.12 : 0 }); one('triangle', f * 2, 0, t + k * s, k === 5 ? 0.6 : 0.12, 0.1); });
      nz(t + 5 * s, 0.5, 0.12, { type: 'highpass', f0: 8000, a: 0.005 }); one('sine', 110, 55, t + 5 * s, 0.2, 0.4); return 1.2; },
  };
  const QUANT = { parry: 1, perfect: 1, slash: 1, gapopen: 1 }, LOWPRI = { ui_move: 1, whoosh: 1, tell: 1, dodge: 1, tap: 1, nearmiss: 1 }, HIPRI = { perfect: 1, finisher: 1, hurt: 1, break: 1, hit: 1, don: 1, blocked: 1, guard: 1, miss_early: 1, miss_late: 1, miss_wrong: 1, counter: 1, deep: 1 };
  A.sfx = (name, o) => {
    if (!live() || hidden || !SFX[name]) return;
    const now = ctx.currentTime; if (lastAt[name] && now - lastAt[name] < 0.045) return; lastAt[name] = now;       // 二重呼び出しの抑止
    for (let k = vEnd.length - 1; k >= 0; k--) if (vEnd[k] <= now) vEnd.splice(k, 1); voices = vEnd.length;         // 同時発音は音の時計で数える
    if (voices >= MAXV + (HIPRI[name] ? 3 : 0) || (voices >= MAXV - 3 && LOWPRI[name])) return;
    o = o || {}; const q = quant(now + 0.004), t = QUANT[name] ? Math.max(q.t, now + 0.004) : now + 0.004; A._lastQuant = t - now;
    const oo = { now: now + 0.004, attack: o.attack, data: o.data }; let restore = null;
    if (o.pan || (o.gain != null && o.gain !== 1)) {   // 個別の定位・音量は一時的な行き先で
      const g = ctx.createGain(); g.gain.value = o.gain == null ? 1 : o.gain; let d = sfxBus;
      if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); p.connect(sfxBus); d = p; }
      g.connect(d); restore = sfxBus; sfxBus = g;
    }
    let len = 0.4; try { len = SFX[name](t, oo, q) || 0.4; } catch (e) { console.error('[sfx ' + name + ']', e); }
    if (restore) sfxBus = restore;
    vEnd.push(t + len + 0.04); voices = vEnd.length;
  };

  // ── 公開 ──
  A.setMood = (name) => {
    if (name === 'pause') { if (!paused) { paused = true; if (ctx) applyLevels(ctx.currentTime); } return; }
    if (paused) { paused = false; if (ctx) applyLevels(ctx.currentTime); }
    if (!MOODS[name]) return; const cur = pending || mood; if (name === cur) return;
    if (!ctx) { mood = name; A.mood = name; A.bpm = MOODS[name].bpm; s16 = 60 / A.bpm / 4; return; }
    if (name === mood) { pending = null; return; }
    pending = name; pendingFast = (name === 'win' || name === 'lose' || name === 'boss' || name === 'end' || mood === 'title' || mood === 'lose');
  };
  A.setVolume = (m, s) => {
    if (m != null) vol.music = Math.max(0, Math.min(1, m)); if (s != null) vol.sfx = Math.max(0, Math.min(1, s));
    if (ctx) { musicBus.gain.setTargetAtTime(musicGain(), ctx.currentTime, 0.03); A.sfxBus.gain.setTargetAtTime(vol.sfx * vol.sfx * 1.1, ctx.currentTime, 0.03); }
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
    B.on('parry', (d) => { if (!(d && d.perfect)) pfStreak = 0; A.sfx(d && d.perfect ? 'perfect' : 'parry', { pan: sidePan() * 0.5 }); });
    B.on('dodge', () => A.sfx('dodge'));
    B.on('slash', (d) => { if (d && d.hit) A.sfx('hit', { pan: sidePan() * 0.5 }); });   // 振りの音は combat.js が入力の瞬間に鳴らす（ここでも鳴らすと 70ms 後に二重になる）
    B.on('playerHit', () => { pfStreak = 0; chainN = 0; A.sfx('hurt'); });
    B.on('break', () => A.sfx('break'));
    B.on('finisher', (d) => { if (R.state && R.state.phase === 'duel') finisherSeq(d); else A.sfx('finisher'); });
    // v002：段・演出のイベント（combat.js。無くても動く）
    B.on('tier', (d) => { if (!d || typeof d.value !== 'number') return; if (d.carry) { tier = Math.max(0, Math.min(4, d.value | 0)); A.tier = tier; tierEvT = performance.now(); if (live()) applyLevels(ctx.currentTime, 0.2); return; }   // 持ち越し・やり直しの段替えは儀式なし
      tierChange(d.value, d.up != null ? !!d.up : d.value > (tier || 0)); });
    B.on('juice', (d) => { const k = d && d.kind; if (k === 'nearmiss') A.sfx('nearmiss', { pan: sidePan() }); else if (k === 'bossentry') bossEntry(); });
    B.on('gapopen', () => A.sfx('gapopen', { pan: sidePan() * 0.5 }));
    B.on('charge', (d) => { if (live()) duck(0.5, Math.max(0.05, (d && d.dur) || 0.08), 0.03); });   // 3発目の溜め：曲を −6dB（唯一の予備動作）
    // 跳び・屈みの音は combat.js が「実際に動いたとき」に鳴らす（'input' で鳴らすと、硬直で無視された入力にも音が付く）
    B.on('duel:start', (d) => { pfStreak = 0; chainN = 0; A.setMood(d && d.kind === 'boss' ? 'boss' : 'duel'); });
    B.on('duel:clear', () => { A.sfx('clear'); });
    B.on('stage:clear', () => A.setMood('win'));
    B.on('gameover', () => A.setMood('lose'));
    B.on('ending', () => A.setMood('end'));
    B.on('pause', (d) => { if (d && d.on) A.setMood('pause'); else if (paused) { paused = false; if (ctx) applyLevels(ctx.currentTime); } });
  };
  const sidePan = () => { const e = R.enemy; try { return e && e.root ? Math.max(-0.6, Math.min(0.6, e.root.position.x * 0.25)) : 0; } catch (err) { return 0; } };
  A._debug = () => ({ mood, pending, paused, step, bar, voices, state: ctx && ctx.state, tier, bpm: A.bpm, pfStreak, chainN, fin: ctx ? { cut: +(fin.cut - ctx.currentTime).toFixed(3), ret: +(fin.ret - ctx.currentTime).toFixed(3), forced: fin.forced } : null, now: ctx && ctx.currentTime });
  A._test = { pump, tierChange, finisherSeq, bossEntry, gridAt, quant: (t) => quant(t), grid: () => grid.map((g) => ({ t: g.t, i: g.i, s16: g.s16 })), marks: () => ({ cerD, cut: fin.cut, ret: fin.ret, forced: fin.forced, passN, bossT, duckLock }) };
})();
