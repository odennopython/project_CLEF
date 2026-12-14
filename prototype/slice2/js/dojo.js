// dojo.js（slice2、docs/118）：修練（技の一覧・見る・試す）と、技を覚えた時の知らせ。
//   一覧：ホームの入口「修練」（R.home.addEntry）→ R.home.sheet の画面。操作（はじく・長押し）と技 8 つ。覚えていない技は薄く、覚える条件を出す。
//   見る・試す：?dojo=<技>&dm=watch|try でステージ1の世界を読み直し、木人（倒れない。iai.js）と向き合う。
//     見る＝手本の bot（下の DEMO）が技を出し、指の動き（置く・はじく・長押し）を画面に重ねる。試す＝自分で出す。できたら印が 1 つ灯る（3 つで「できました」）。
//     外れた時は、何が違ったかを 1 行で出す（早すぎ・遅れ・遠すぎ）。
//   言葉は docs/112 に従う（ボタン：見る・試す・戻る。説明はです・ます。数字は半角）。
(() => {
  const R = window.RIDE, Q = R.query;
  const C = () => R.combat, SG = () => R.stages;
  const iaiMs = () => { const c = C() && C().CFG; return Math.round((c && c.iaiMs) || 280); };
  const sec = () => (iaiMs() / 1000).toFixed(2).replace(/0$/, '');
  // ── 技の表（順は覚える順。need＝要る技、at＝それを覚えるステージ）──
  const TECH = [
    { id: 'hajiki', name: '弾き', op: '下にはじく', how: '相手の刀が当たる直前に、指を下へはじきます。刀が光ったら合図です。' },
    { id: 'ippaku', name: '一拍', op: '当たる瞬間に下にはじく', how: '刀が当たるちょうどその時に弾くと、一拍になります。相手が大きく崩れます。' },
    { id: 'kiri', name: '斬り', op: '弾いた後に上にはじく', how: '弾いた後、相手がのけぞっている間に上へはじくと斬れます。' },
    { id: 'issen', name: '一閃', op: '相手が崩れたら上にはじく', how: '相手の構えが尽きると、動きが止まります。その間に上へはじくと、とどめを刺します。' },
    { id: 'mawari', name: '回り斬り', op: '弾いた後に左右にはじく', how: '弾いた後、相手がのけぞっている間に左右へはじくと、脇へ回り込んで斬ります。正面より大きく削れます。', need: 'mawari', at: 1 },
    { id: 'kazenori', name: '風乗り', op: '相手が遠い時に上にはじく', how: '相手が離れている時に上へはじくと、板を蹴って一気に詰め、斬ります。', need: 'kazenori', at: 2 },
    { id: 'kuzushi', name: Q.get('ui4') !== '0' ? '崩し斬り' : '崩し切り', op: '長押し → 下にはじく', how: '指を止めて置くと居合の構えになります。相手が打ってくる瞬間に下へはじくと、相手の構えを一度に崩します。早すぎると隙ができます。', need: 'kuzushi', at: 3 },
    { id: 'iaigiri', name: Q.get('ui4') !== '0' ? '居合斬り' : '居合切り', op: '長押し → 上にはじく', how: '居合の構えから、相手が打ってくる前に上へはじきます。相手は刀で受けるしかなく、その後に斬る間ができます。', need: 'iaigiri', at: 4 },
  ];
  // P3（docs/129）：操作の 1 行に「いつ」を入れ、説明の段落は効き目の短い言葉にする。?ui3=0 で前
  const UI3 = Q.get('ui3') !== '0';
  const UI4 = Q.get('ui4') !== '0';   // P4（docs/130）：技を動きで見せる。?ui4=0 で前
  if (UI3) { const N = { hajiki: ['刀が光ったら、下にスワイプ', ''], ippaku: ['当たる瞬間に、下にスワイプ', '相手が大きく崩れます。'], kiri: ['弾いた後に、上にスワイプ', ''], issen: ['相手が崩れたら、上にスワイプ', 'とどめを刺します。'],
      mawari: ['弾いた後に、左右にスワイプ', UI4 ? '回り込んで斬ります。' : '回り込んで斬ります。正面より大きく削れます。'], kazenori: ['相手が遠い時に、上にスワイプ', '一気に詰めて斬ります。'],
      kuzushi: [UI4 ? '長押し → 斬られる瞬間に下にスワイプ' : '長押しで構え、打たれる瞬間に下', UI4 ? '相手の体勢を崩します。早すぎると隙ができます。' : '相手の構えを一度に崩します。早すぎると隙ができます。'], iaigiri: [UI4 ? '長押し → 上にスワイプ' : '長押しで構え、上にスワイプ', UI4 ? '相手に防がせて、隙を作ります。' : '相手に受けさせ、斬る間を作ります。'] };
    for (const t of TECH) if (N[t.id]) { t.op = N[t.id][0]; t.how = N[t.id][1]; } }
  const DIR = { hajiki: 'd', ippaku: 'd', kiri: 'u', issen: 'u', mawari: 'lr', kazenori: 'u', kuzushi: 'hd', iaigiri: 'hu' };   // 指の印の向き（P4：言葉で呼ばず、点が走って示す）
  const byId = (id) => TECH.find((t) => t.id === id) || TECH[0];
  const owned = (t) => { if (!t.need) return true; const S = SG(); if (!S || !S.skills) return false; try { return !!S.skills()[t.need]; } catch (e) { return false; } };
  const stPos = (n) => { const S = R.stages; return S && S.pos ? S.pos(n) : n; };   // 「ステージ ◯」は遊ぶ順の位置（章の札・ホームと同じ。docs/156 §16）
  const lockText = (t) => (UI4 ? `ステージ ${stPos(t.at)} クリアで習得` : `ステージ ${stPos(t.at)} をクリアすると覚えます`);
  const kit = () => (R.home && R.home.kit) || null;
  const css = () => { if (document.getElementById('kzDojoCss')) return; const st = document.createElement('style'); st.id = 'kzDojoCss'; st.textContent = `
.kz-dojo .grp{padding-right:0}
.kz-dojo .grp.tech{padding-right:44px}
.kz-dojo .tq{position:relative}
.kz-dojo .tq .lb{-webkit-appearance:none;appearance:none;background:none;border:0;margin:0;padding:0;display:flex;align-items:center;gap:14px;width:100%;min-height:72px;text-align:left;font-family:var(--f-min);color:var(--t1);cursor:pointer;-webkit-tap-highlight-color:transparent}
.kz-dojo .tq .gl{flex:0 0 44px;width:44px;height:44px;color:var(--t1);opacity:.9}
.kz-dojo .tq .gl svg{display:block;width:44px;height:44px}
.kz-dojo .tq .tx{flex:1 1 auto;min-width:0}
.kz-dojo .tq .nm{display:block;font-size:21px;letter-spacing:.16em;line-height:1.25}
.kz-dojo .tq .op{display:block;margin-top:5px;font-family:var(--f-got);font-size:13px;line-height:1.4;letter-spacing:.02em;color:var(--t2)}
.kz-dojo .tq .cv{flex:0 0 16px;width:16px;height:16px;color:var(--t3);transition:transform 260ms var(--e-out)}
.kz-dojo .tq.open .cv{transform:rotate(180deg);color:var(--t2)}
.kz-dojo .tq.lock .lb{cursor:default;min-height:56px}
.kz-dojo .tq.lock .nm{font-size:17px;color:var(--t3)}
.kz-dojo .tq.lock .op{color:var(--t3)}
.kz-dojo .tq.lock .gl{opacity:.22}
.kz-dojo .tq .more{display:none;padding:0 0 22px 58px}
.kz-dojo .tq.open .more{display:block}
.kz-dojo .tq.open .nm{font-size:26px}
.kz-dojo .tq.open .lb{min-height:84px}
.kz-dojo .tq .how{margin:0;font-family:var(--f-got);font-size:14px;line-height:1.75;letter-spacing:.02em;color:var(--t1)}
.kz-dojo .tq .acts{display:flex;align-items:center;gap:8px;margin-top:10px}
.kz-dojo .tq .acts .try{display:flex;align-items:center;flex:1 1 auto;height:52px;font-size:22px;font-weight:600;letter-spacing:.18em;color:var(--t1);white-space:nowrap}
.kz-dojo .tq .acts .try .wind{margin-right:14px}
.kz-dojo .tq .acts .watch{flex:0 0 auto;height:48px;padding:0 2px;font-size:15px;letter-spacing:.14em;color:var(--t2);white-space:nowrap}
.kz-dojo .grp.ops{margin-top:34px}
.kz-dojo .op-row{display:flex;gap:14px;align-items:flex-start;padding:8px 0 10px}
.kz-dojo .op-row .gl{flex:0 0 44px;width:44px;height:44px;color:var(--t2)}
.kz-dojo .op-row .k{font-size:16px;letter-spacing:.12em;color:var(--t1);line-height:1.5}
.kz-dojo .op-row .d{margin-top:2px;font-family:var(--f-got);font-size:13px;line-height:1.65;letter-spacing:.02em;color:var(--t2)}
body.kz-dj .mt-hud{display:none}
#kzDojo{position:absolute;inset:0;pointer-events:none;font-family:var(--f-min);color:var(--t1);font-feature-settings:'palt' 1;-webkit-font-smoothing:antialiased}
#kzDojo .dj-top{position:absolute;left:0;right:0;top:0;padding:calc(var(--top) + 8px) 64px 20px var(--gut);background:linear-gradient(180deg,rgba(var(--ink-rgb),.78) 0,rgba(var(--ink-rgb),.62) 70%,rgba(var(--ink-rgb),0))}
#kzDojo .dj-h{display:flex;align-items:baseline;gap:12px}
#kzDojo .dj-tag{font-family:var(--f-got);font-size:12px;letter-spacing:.2em;color:var(--t2)}
#kzDojo .dj-nm{font-size:24px;letter-spacing:.16em;line-height:1.2}
#kzDojo .dj-op{margin-top:6px;font-family:var(--f-got);font-size:15px;font-weight:500;letter-spacing:.04em;color:var(--t1)}
#kzDojo .dj-marks{display:flex;align-items:center;gap:8px;margin-left:auto;align-self:center;height:18px}
#kzDojo .dj-marks i{width:10px;height:10px;border-radius:50%;box-sizing:border-box;border:1.5px solid var(--t2)}
#kzDojo .dj-marks i.on{background:var(--paper);border-color:var(--paper)}
#kzDojo .dj-marks span{margin-left:6px;font-family:var(--f-got);font-size:13px;color:var(--t1);opacity:0;transition:opacity .4s}
#kzDojo .dj-marks span.on{opacity:1}
#kzDojo .dj-say{position:absolute;left:var(--gut);right:var(--gutR);bottom:calc(var(--bot) + 84px);font-family:var(--f-got);font-size:15px;font-weight:500;letter-spacing:.04em;color:var(--t1);text-shadow:0 1px 8px rgba(var(--ink-rgb),.9),0 0 2px rgba(var(--ink-rgb),.9);opacity:0;transition:opacity .26s}
#kzDojo .dj-say.on{opacity:1;transition:opacity .12s}
#kzDojo .dj-bar{position:absolute;left:0;right:0;bottom:0;height:calc(var(--bot) + 64px);padding:0 var(--gutR) 0 var(--gut);box-sizing:border-box;display:flex;align-items:flex-start;justify-content:space-between;padding-top:8px;background:linear-gradient(180deg,rgba(var(--ink-rgb),0),rgba(var(--ink-rgb),.6))}
#kzDojo .dj-bar button{pointer-events:auto;height:48px;min-width:64px;font-family:var(--f-min);font-size:15px;letter-spacing:.2em;color:var(--t2);background:none;border:0;padding:0;-webkit-tap-highlight-color:transparent}
#kzDojo .dj-bar button.dj-go{font-size:18px;color:var(--t1)}
#kzDojo .dj-fg{position:absolute;left:0;top:0;width:0;height:0;opacity:0;transition:opacity .18s}
#kzDojo .dj-fg.on{opacity:1;transition:none}
#kzDojo .dj-fg .dj-dot{position:absolute;left:-15px;top:-15px;width:30px;height:30px;border-radius:50%;background:rgba(var(--paper-rgb),.82);box-shadow:0 0 0 1px rgba(var(--ink-rgb),.5),0 2px 10px rgba(var(--ink-rgb),.5)}
#kzDojo .dj-fg svg{position:absolute;left:-30px;top:-30px;width:60px;height:60px;overflow:visible}
#kzDojo .dj-fg .dj-rg{fill:none;stroke:rgba(var(--paper-rgb),.9);stroke-width:3;stroke-linecap:round}
#kzDojo .dj-fg .dj-lbl{position:absolute;left:34px;top:-11px;font-family:var(--f-got);font-size:13px;font-weight:500;letter-spacing:.06em;white-space:nowrap;color:var(--t1);text-shadow:0 1px 6px rgba(var(--ink-rgb),.9);opacity:0}
#kzDojo .dj-fg.held .dj-lbl{opacity:1}
#kzDojo .dj-fg .dj-tr{position:absolute;left:-3px;top:-3px;width:6px;height:6px;border-radius:3px;background:rgba(var(--paper-rgb),.6);transform-origin:3px 3px;opacity:0}
/* 修練の場の見やすさ（docs/147）：名は折り返さない・操作は止まった指の跡・遊びの印（勢いの山形・教えの指の形）は出さない */
#kzDojo .dj-nm,#kzDojo .dj-tag{white-space:nowrap}
#kzDojo .dj-gl{width:44px;height:44px;margin-top:4px;color:var(--t1)}
#kzDojo .dj-gl svg{display:block;width:44px;height:44px}
body.kz-dj #spdui,body.kz-dj #ui .hint{display:none!important}
/* 肝の瞬間の指（親指の所）：点・向きの尾・長押しの輪。見本は止めの中で走る、試すの手助けは止めて繰り返す */
#kzDojo .dj-cue{position:absolute;left:50%;top:80%;width:0;height:0;opacity:0;transition:opacity .18s;--vx:0;--vy:1;--sx:0px;--sy:0px}
#kzDojo .dj-cue.on{opacity:1}
#kzDojo .dj-cue.dD{top:62%}#kzDojo .dj-cue.dU{--vx:0;--vy:-1;top:84%}#kzDojo .dj-cue.dL{--vx:-1;--vy:0}#kzDojo .dj-cue.dR{--vx:1;--vy:0}
#kzDojo .dj-cue::before{content:'';position:absolute;left:-110px;top:-110px;width:220px;height:220px;border-radius:50%;background:radial-gradient(closest-side,rgba(var(--ink-rgb),.55),rgba(var(--ink-rgb),0))}
#kzDojo .dj-cue b{position:absolute;left:-32px;top:-32px;width:64px;height:64px;border-radius:50%;background:rgba(var(--paper-rgb),.95);box-shadow:0 0 0 2px rgba(var(--ink-rgb),.6),0 0 22px rgba(var(--paper-rgb),.7);transform:translate(var(--sx),var(--sy)) scale(1.18);transition:transform 160ms cubic-bezier(.3,.7,.3,1)}
#kzDojo .dj-cue.on b{transform:translate(var(--sx),var(--sy)) scale(1)}
#kzDojo .dj-cue.go b{transition:transform 200ms cubic-bezier(.5,0,.2,1),opacity 160ms ease-in 160ms;opacity:0}
#kzDojo .dj-cue .tl{position:absolute;left:-9px;top:-9px;width:18px;height:150px;border-radius:9px;transform-origin:9px 9px;background:linear-gradient(180deg,rgba(var(--paper-rgb),.85),rgba(var(--paper-rgb),0))}
#kzDojo .dj-cue.dU .tl{transform:rotate(180deg)}#kzDojo .dj-cue.dL .tl{transform:rotate(90deg)}#kzDojo .dj-cue.dR .tl{transform:rotate(-90deg)}
#kzDojo .dj-cue .rg{position:absolute;left:-46px;top:-46px;width:92px;height:92px;border-radius:50%;box-sizing:border-box;border:4px solid rgba(var(--gold-rgb),.95);box-shadow:0 0 14px rgba(var(--gold-rgb),.6);display:none}
#kzDojo .dj-cue.hold .rg{display:block}
#kzDojo .dj-cue.wait b{animation:kzCueLoop 1.1s cubic-bezier(.4,0,.2,1) infinite}
#kzDojo .dj-cue.nudge{animation:kzCueNudge .28s ease-out}
@keyframes kzCueLoop{0%{transform:translate(0,0) scale(1.15);opacity:0}14%{transform:translate(0,0) scale(1);opacity:1}30%{transform:translate(0,0) scale(1);opacity:1}62%{transform:translate(calc(var(--vx) * 120px),calc(var(--vy) * 120px)) scale(.9);opacity:1}78%,100%{transform:translate(calc(var(--vx) * 120px),calc(var(--vy) * 120px)) scale(.9);opacity:0}}
@keyframes kzCueNudge{0%{transform:scale(1)}40%{transform:scale(1.22)}100%{transform:scale(1)}}
/* 木人の光の輪（条件が揃った所＝今）と、風乗りの間合いの線（遠い＝金） */
#kzDojo .dj-wr{position:absolute;left:0;top:0;width:0;height:0;opacity:0;transition:opacity .16s}
#kzDojo .dj-wr.on{opacity:1}
#kzDojo .dj-wr::before{content:'';position:absolute;left:-58px;top:-58px;width:116px;height:116px;border-radius:50%;box-sizing:border-box;border:3px solid rgba(var(--gold-rgb),.95);box-shadow:0 0 18px rgba(var(--gold-rgb),.65),inset 0 0 18px rgba(var(--gold-rgb),.35)}
#kzDojo .dj-wr.on::before{animation:kzWr .5s cubic-bezier(.2,.7,.3,1)}
@keyframes kzWr{0%{transform:scale(1.9);opacity:0}100%{transform:scale(1);opacity:1}}
#kzDojo .dj-wr.tip::before{left:-30px;top:-30px;width:60px;height:60px;border-width:3px}
#kzDojo .dj-ok{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none}
#kzDojo .dj-ok::before{content:'';position:absolute;left:-50px;top:-50px;width:100px;height:100px;border-radius:50%;box-sizing:border-box;border:6px solid rgba(var(--gold-rgb),1);box-shadow:0 0 22px rgba(var(--gold-rgb),.8);opacity:0}
#kzDojo .dj-ok.on::before{animation:kzOk 1s cubic-bezier(.2,.7,.3,1)}
@keyframes kzOk{0%{transform:scale(.5);opacity:1}55%{opacity:1}100%{transform:scale(2.2);opacity:0}}
#kzDojo .dj-marks.miss i:not(.on){animation:kzMiss .5s ease-out}
@keyframes kzMiss{0%,100%{transform:none}30%{transform:translateX(-3px);border-color:rgba(var(--paper-rgb),.25)}60%{transform:translateX(3px)}}
#kzDojo .dj-far{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;opacity:0;transition:opacity .2s}
#kzDojo .dj-far.on{opacity:1}
#kzDojo .dj-far line{stroke:rgba(var(--paper-rgb),.6);stroke-width:3;stroke-dasharray:4 10;stroke-linecap:round}
#kzDojo .dj-far.ok line{stroke:rgba(var(--gold-rgb),1);stroke-width:5;stroke-dasharray:none;filter:drop-shadow(0 0 6px rgba(var(--gold-rgb),.8))}
@media (prefers-reduced-motion:reduce){#kzDojo .dj-cue.wait b{animation:none}}
.stclear .kz-learn{position:absolute;left:var(--gut);right:auto;width:max-content;max-width:calc(100% - var(--gut) - var(--gutR));top:calc(54% + 64px);font-family:var(--f-min);color:var(--t1);text-shadow:0 1px 10px rgba(var(--ink-rgb),.8);isolation:isolate}
.stclear .kz-learn::before{content:'';position:absolute;left:-34px;right:-34px;top:-22px;bottom:-22px;z-index:-1;pointer-events:none;background:radial-gradient(closest-side,rgba(var(--ink-rgb),.5),rgba(var(--ink-rgb),.32) 55%,rgba(var(--ink-rgb),0) 100%)}
.stclear .kz-learn .h{font-family:var(--f-got);font-size:12px;letter-spacing:.2em;color:var(--t2)}
.stclear .kz-learn .nm{margin-top:6px;font-size:26px;letter-spacing:.16em;line-height:1.2}
.stclear .kz-learn .op{margin-top:8px;font-family:var(--f-got);font-size:15px;font-weight:500;letter-spacing:.04em}
.stclear .kz-learn .how{margin-top:6px;font-family:var(--f-got);font-size:13px;line-height:1.6;letter-spacing:.02em;color:var(--t1)}
.stclear .kz-learn .more{margin-top:12px;font-family:var(--f-got);font-size:13px;letter-spacing:.04em;color:var(--t2)}
`; document.head.appendChild(st); };

  // ───────────────────────── 指の跡（docs/125 §4）：操作を、字でなく指の動きの絵で見せる ─────────────────────────
  //   点＝指を置く所。筆の払い＝はじく向き（根が太く、先へ細る）。薄い払い＝先に済ませる弾き。輪＝長押し。先の横の短い線＝当たる瞬間
  //   m：[ 'D' | 'U' | 'LR' ]、pre：先に弾く、hold：長押し、beat：当たる瞬間
  const GL = { hajiki: { m: 'D' }, ippaku: { m: 'D', beat: 1 }, kiri: { m: 'U', pre: 1 }, issen: { m: 'U' }, mawari: { m: 'LR', pre: 1 }, kazenori: { m: 'U' }, kuzushi: { m: 'D', hold: 1 }, iaigiri: { m: 'U', hold: 1 }, _flick: { m: 'D' }, _hold: { hold: 1 } };
  const glyph = (id) => { const g = GL[id] || {}, o = [];
    const sw = (x, y, dx, dy, len, op) => { const nx = -dy, ny = dx, w = 2.9, ex = x + dx * len, ey = y + dy * len; return `<path d="M${(x + nx * w).toFixed(1)} ${(y + ny * w).toFixed(1)}Q${(x + dx * len * 0.5 + nx * w * 0.8).toFixed(1)} ${(y + dy * len * 0.5 + ny * w * 0.8).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}Q${(x + dx * len * 0.5 - nx * w * 0.5).toFixed(1)} ${(y + dy * len * 0.5 - ny * w * 0.5).toFixed(1)} ${(x - nx * w).toFixed(1)} ${(y - ny * w).toFixed(1)}Z" fill="currentColor" opacity="${op}"/>`; };
    const cx = g.pre ? 27 : 22, cy = g.m === 'U' ? 31 : g.m === 'D' ? 13 : 22;
    if (g.pre) o.push(sw(11, 12, 0, 1, 20, 0.3), '<circle cx="11" cy="12" r="2.2" fill="currentColor" opacity=".3"/>');
    if (g.hold) o.push(`<circle cx="${cx}" cy="${cy}" r="8.5" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".75"/>`);
    if (g.m === 'D') o.push(sw(cx, cy, 0, 1, 24, 1)); else if (g.m === 'U') o.push(sw(cx, cy, 0, -1, 24, 1)); else if (g.m === 'LR') o.push(sw(cx, cy, 1, 0, 14, 1), sw(cx, cy, -1, 0, 12, 1));
    if (g.beat) o.push(`<path d="M${cx - 7} ${cy + 26.5}h14" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>`);
    o.push(`<circle cx="${cx}" cy="${cy}" r="3.4" fill="currentColor"/>`);
    return `<svg viewBox="0 0 44 44" aria-hidden="true">${o.join('')}</svg>`; };
  const CV = '<svg class="cv" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6l5 5 5-5"/></svg>';

  // ───────────────────────── 一覧（ホームの入口） ─────────────────────────
  const urlDojo = (id, dm) => { const p = new URLSearchParams(); p.set('stage', '1'); p.set('dojo', id); p.set('dm', dm); p.set('autostart', '1'); for (const k of ['q', 'dpr', 'stats', 'dev', 'seed']) if (Q.has(k)) p.set(k, Q.get(k));   /* seed も引き継ぐ：無いと修練の戦いの種が Date.now から取られ、種を決めても木人の初めの打ちから違った（docs/154 §30 (a)、docs/149 §22） */ return location.pathname + '?' + p.toString(); };
  const go = (id, dm, close) => { if (R_DOJO.swap && R_DOJO.swap(id, dm)) { if (close) close(); return; }   // 修練の場の中の一覧（docs/147 §4）：読み直さず、その場で技を替える
    const H = R.home; if (H && H.leaveTo) H.leaveTo(urlDojo(id, dm), 1); else location.replace(urlDojo(id, dm)); };
  function openList(from, plain) {   // plain＝一時停止の「操作の説明」：見る・試すを出さない（遊びの途中で場を離れない）
    const H = R.home; if (!H || !H.sheet) return; css(); const K = H.kit, $ = K.$, btn = K.btn;
    const { body, bar, close } = H.sheet('dojo', 'kz-dojo', UI4 ? '技' : plain ? '操作' : '修練', from || 'home', { back: '戻る' });
    // P4（docs/130 §2）：技は人が動いて見せる。修練の場の見本を組み立ての時に焼いた 24 コマ（見本と同じ「止め→光の輪→大きな指と尾→技→金の輪」、docs/149 §16）（assets/tech/<技>.webp、tools/p4_tech_bake.js）を、2 列のタイルで繰り返し流す。指の印・縁の光はタイルの上に重ねない（絵の中にある）。
    //   字は技の名だけ（矢印の絵と操作の文は出さない）。触れて選ぶと、下に金の「試す」と線の「動きを見る」。持っていない技は並べない。?ui4=0 で前の一覧
    if (!plain && bar && R_DOJO.swap && R_DOJO.state && R_DOJO.state.el) {   // 修練の場の中の一覧：戻る＝ホームへ（ほかの画面からホームへ帰るのと同じ殻の移り）。技を選ぶとその場で替わる
      const b0 = bar.querySelector('.back'), hb = K.btn('back', '戻る', () => { const SGx = SG(), nx = SGx && SGx.next ? SGx.next() : 1; if (H.goHome) H.goHome(nx); else H.leaveTo(H.homeUrl(), nx); }   /* 読み直さずにホームへ（TR、docs/156 §3.1） */, { snd: 'ui_back' }); if (b0) bar.replaceChild(hb, b0); else bar.insertBefore(hb, bar.firstChild); }
    if (UI4) { body.classList.add('v4'); const grid = $('div', 'tgrid'); body.appendChild(grid); const own = TECH.filter((t) => owned(t)); let pick = (R_DOJO.cur && own.find((t) => t.id === R_DOJO.cur())) || own[own.length - 1];   // 修練の場の中では、今の技を選んだ形で開く grid.style.gridTemplateRows = `repeat(${Math.max(2, Math.ceil(own.length / 2))}, minmax(0, 1fr))`;   /* 監査 docs/143 §3：下半分の空きをなくす。行は画面の高さを分け合う */
      // 入力を絵で重ねる（統括の判定）：前はタイルの上に css の白い点と縁の光を重ねた。今は見本の指・尾・光の輪ごと絵に焼き込んである（docs/149 §16）。
      //   絵で「いつ」が伝わらない技だけ、名の下に短い 1 行（WHEN）
      // オーナーの指摘（2026-12-10）：技の「弾く」と指の「はじく」が同じ音でぶつかる。指の操作は言葉で呼ばず、印が向きへ実際に走って示す。条件の行は出さない（「いつ」は動きの順で見せる）
      const tiles = own.map((t) => { const e = btn('tile t-' + t.id + (t === pick ? ' on' : ''), `<span class="fr"><span class="anim" style="background-image:url(assets/tech/${t.id}.webp)"></span></span><span class="nm">${t.name}</span>`, () => { pick = t; tiles.forEach(([x, q]) => x.classList.toggle('on', q === t)); }, { snd: 'ui_move' }); e.setAttribute('aria-label', t.name); grid.appendChild(e); return [e, t]; });
      if (!plain && bar) { const w = btn('watch', '見本', () => go(pick.id, 'watch', close), { snd: 'ui_ok' }), g = btn('go', '<span>試す</span>', () => go(pick.id, 'try', close), { snd: 'ui_ok', h: 'heavy' }); bar.appendChild(w); bar.appendChild(g); }
      return; }
    // 技が先（この画面の主役）。行は「指の跡・名・操作」。行に触れると開いて、説明と「試す」「手本を見る」が出る（開くのは 1 つだけ）。
    //   入った時は、いちばん新しく覚えた技が開いている（開いた形が、ほかの行も開ける事の手掛かりになる）。
    const g2 = $('section', 'grp tech'); body.appendChild(g2); const rows = [];
    const openRow = (r, on) => { rows.forEach((x) => { const o = x === r && on; x.classList.toggle('open', o); x.querySelector('.lb').setAttribute('aria-expanded', o ? 'true' : 'false'); }); };
    // 開いた行の「試す」まで見えるように送る（低い画面で、下の行を開いた時に隠れた。docs/125 §13.3）
    const reveal = (r) => { if (!r || !r.classList.contains('open')) return; requestAnimationFrame(() => { const b = body.getBoundingClientRect(), q = r.getBoundingClientRect(), over = q.bottom + 28 - b.bottom; if (over > 0) body.scrollTop += Math.min(over, q.top - b.top - 8); else if (q.top < b.top) body.scrollTop -= b.top - q.top + 8; }); };
    const last = TECH.filter((t) => owned(t)).pop();
    TECH.forEach((t) => { const ok = owned(t); if (UI3 && !ok) return; const r = $('div', 'tq' + (ok ? '' : ' lock')); r.dataset.id = t.id;   // 持っていない技は並べない（docs/129）
      const lb = $('button', 'lb', `<span class="gl">${glyph(t.id)}</span><span class="tx"><span class="nm">${t.name}</span><span class="op">${ok ? t.op : lockText(t)}</span></span>${ok ? CV : ''}`); lb.type = 'button'; r.appendChild(lb);
      if (ok) { const m = $('div', 'more'); if (t.how) m.appendChild($('p', 'how', t.how));
        if (!plain) { const a = $('div', 'acts'); a.appendChild(btn('try', '<span>試す</span><i class="wind" aria-hidden="true"></i>', () => go(t.id, 'try', close), { snd: 'ui_ok', h: 'heavy' })); a.appendChild(btn('watch', UI3 ? '動きを見る' : '手本を見る', () => go(t.id, 'watch', close), { snd: 'ui_ok' })); m.appendChild(a); }
        r.appendChild(m); rows.push(r);
        lb.addEventListener('pointerdown', (e) => e.stopPropagation());
        lb.addEventListener('click', () => { openRow(r, !r.classList.contains('open')); if (K.sfx) try { K.sfx('ui_move'); } catch (e) { /* */ } reveal(r); }); }
      else lb.setAttribute('aria-disabled', 'true');
      g2.appendChild(r); });
 setTimeout(() => reveal(rows.find((x) => x.classList.contains('open'))), 60);
    // 操作の基本（2 つ）は技の後ろ。同じ指の跡で
    const g1 = $('section', 'grp ops'); g1.appendChild($('h3', '', '操作'));
    const opRow = (id, k, d) => { const r = $('div', 'op-row'); r.appendChild($('span', 'gl', glyph(id))); const x = $('div', ''); x.appendChild($('div', 'k', k)); x.appendChild($('div', 'd', d)); r.appendChild(x); return r; };
    g1.appendChild(opRow('_flick', 'はじく', '指を置いて、すぐに動かします。向きで、出る技が変わります。'));
    g1.appendChild(opRow('_hold', '長押し', `指を動かさずに ${sec()} 秒置くと、居合の構えになります。刀の鳴る音が合図です。何もせずに離すと、構えを解きます。` + (owned(byId('kuzushi')) ? '' : '崩し切りを覚えると使えます。')));
    if (!UI3) body.appendChild(g1);   // はじく・長押しは指の跡と各行の 1 行で分かる（docs/129）
  }
  // 覚えたのに修練をまだ開いていない技があれば、入口に紅の点（docs/112 §3.3）。開いたら消す（保存の shown に dj＋技の名）
  const flag = (t) => 'dj' + t.need;
  const fresh = () => { const S = SG(); if (!S || !S.progress || Q.has('skills')) return false; return TECH.some((t) => t.need && owned(t) && !S.progress.shown[flag(t)]); };
  const seen = () => { const S = SG(); if (!S || !S.taught || Q.has('skills')) return; TECH.forEach((t) => { if (t.need && owned(t)) S.taught(flag(t)); }); };
  const R_DOJO = R.dojo = { open: openList, help: (from) => openList(from || 'pause', true), TECH, owned, iaiMs };
  const addEntry = () => { const H = R.home; if (!H || !H.addEntry) return false; H.addEntry({ id: 'dojo', label: UI4 ? '技' : '修練', order: 30, badge: fresh, onOpen: (o) => { seen(); openList(o && o.from); } }); return true; };
  if (!addEntry()) window.addEventListener('DOMContentLoaded', addEntry);
  // 修練から戻った時（?dojolist）：ホームが出たら一覧を開き直す
  if (Q.has('dojolist') && !Q.has('dojo')) { let n = 0; const t = setInterval(() => { n++; if (document.querySelector('.kz-home') && R.home && R.home.sheet) { clearInterval(t); setTimeout(() => openList('home'), 250); } else if (n > 200) clearInterval(t); }, 100); }

  // ───────────────────────── 技を覚えた時の知らせ（ステージクリアの画面に重ねる） ─────────────────────────
  R.bus.on('stage:clear', (d) => { setTimeout(() => { if (!d || !d.unlock && d.stage !== 3) return; const el = document.querySelector('.res.stclear'); if (!el) return; css();
    const t = d.unlock ? TECH.find((x) => x.need === d.unlock) : null, w = document.createElement('div'); w.className = 'kz-learn';
    if (UI4) w.innerHTML = (t ? `<div class="h">技を覚えました</div><div class="nm">${t.name}</div><div class="dj-sw" aria-hidden="true"><span class="sw ${DIR[t.id] || 'd'}"><i></i></span></div>` : '') + (d.stage === 3 ? '<div class="more">飆が開きました</div>' : '');
    else w.innerHTML = (t ? `<div class="h">技を覚えました</div><div class="nm">${t.name}</div><div class="op">${t.op}</div><div class="how">${t.how}</div>` : '') + `<div class="more">${t && !UI3 ? '修練で試せます。' : ''}${d.stage === 3 ? '飆が開きました。' : ''}</div>`;
    el.appendChild(w); }, 0); });

  // ───────────────────────── 修練の場（?dojo） ─────────────────────────
  if (!Q.has('dojo')) return;
  let T = byId(Q.get('dojo')); let mode = Q.get('dm') === 'watch' ? 'watch' : 'try';
  const D = { el: null, marks: 0, done: false, sayT: 0, fg: null, bot: null };
  const $e = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  function build() { if (D.el) return; css(); const ui = document.getElementById('ui'); if (!ui) return;
    const el = D.el = $e('div', ''); el.id = 'kzDojo'; document.body.classList.add('kz-dj');   // 修練では Lv・玉鋼の HUD（meta.js）を出さない＝稼ぐ場ではない
    el.style.pointerEvents = 'none';
    el.innerHTML = `<div class="dj-top"><div class="dj-h"><span class="dj-nm">${T.name}</span><span class="dj-tag"></span><span class="dj-marks">${UI4 ? '<b class="dj-ml">成功</b>' : ''}<i></i><i></i><i></i><span>できました</span></span></div>${UI4 ? `<div class="dj-op dj-gl">${glyph(T.id)}</div>` : `<div class="dj-op">${T.op}</div>`}</div><div class="dj-say"></div><div class="dj-fg"><svg viewBox="-30 -30 60 60"><circle class="dj-rg" r="24" transform="rotate(-90)"/></svg><div class="dj-dot"></div><div class="dj-lbl">${UI4 ? '' : '構え'}</div></div><svg class="dj-far" aria-hidden="true"><line/></svg><div class="dj-wr"></div><div class="dj-ok"></div><div class="dj-cue"><i class="tl"></i><i class="rg"></i><b></b></div><div class="dj-bar"><button class="dj-back">戻る</button><button class="dj-go"></button></div>`;
    ui.appendChild(el); D.fg = el.querySelector('.dj-fg'); D.ring = el.querySelector('.dj-rg'); const L = 2 * Math.PI * 24; D.ring.style.strokeDasharray = L; D.ring.style.strokeDashoffset = L; D.ringL = L; D.cue = el.querySelector('.dj-cue'); D.wr = el.querySelector('.dj-wr'); D.ok = el.querySelector('.dj-ok'); D.far = el.querySelector('.dj-far');
    const back = el.querySelector('.dj-back'), gob = el.querySelector('.dj-go');
    // 押した時は触れの始まりだけ止め、決めるのは click（docs/154 O2：pointerdown で一覧を開くと、同じ触れの click が一覧の同じ所の「戻る」に当たり、ホームへ読み直した）
    const tap = (b, f) => { b.addEventListener('pointerdown', (e) => { e.stopPropagation(); });
      b.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); if (R.home && R.home.tapOk && !R.home.tapOk(b, e)) return; try { if (R.audio && R.audio.sfx) R.audio.sfx(b === back ? 'ui_back' : 'ui_ok'); } catch (er) { /* */ } f(); }); };
    tap(back, () => openList('dojo'));   // 戻る＝その場で技の一覧（docs/147 §4。前は ?dojolist でホームを読み直して一覧を開き直した＝読み込みが挟まった）
    tap(gob, () => setMode(mode === 'watch' ? 'try' : 'watch'));
    setMode(mode); }
  function setMode(m) { mode = m; const el = D.el; if (!el) return;
    el.querySelector('.dj-tag').textContent = m === 'watch' ? (UI3 ? '見本' : '手本') : UI4 ? '' : '修練';   // 試す時は札を出さない（印 3 つで試している事が分かる）
    el.querySelector('.dj-go').textContent = m === 'watch' ? '試す' : UI4 ? '見本' : UI3 ? '動きを見る' : '見る';
    el.querySelector('.dj-marks').style.visibility = m === 'try' ? '' : 'hidden';
    D.marks = 0; D.done = false; D.assist = true; D.helped = false; D.tw = null; D.slowBase = null; D.cutChk = null; drawMarks(); fgOff(); cueOff();
    const S = C() && C().sim && C().sim(); if (S && S.hold && S.hold.dj) S.hold = null;   // 止めの途中で見本⇄試すを替えた
    const Lv = C() && C().live; if (Lv) Lv.bot = m === 'watch' ? makeDemo() : null; }
  function drawMarks() { if (!D.el) return; const is = D.el.querySelectorAll('.dj-marks i'); is.forEach((i, k) => i.classList.toggle('on', k < D.marks)); D.el.querySelector('.dj-marks span').classList.toggle('on', D.marks >= 3); }
  function say(t, dur) { if (!D.el) return; const s = D.el.querySelector('.dj-say'); s.textContent = t; s.classList.add('on'); clearTimeout(D.sayT); D.sayT = setTimeout(() => s.classList.remove('on'), (dur || 1.8) * 1000); }
  // 指の絵：置く（点）・長押し（輪が満ちる → 構え）・はじく（点が向きへ流れて消える）
  const FG = { x: 0, y: 0, t0: 0, hold: false, raf: 0 };
  function fgAt(x, y) { FG.x = x; FG.y = y; D.fg.style.transform = `translate(${x}px,${y}px)`; const dot = D.fg.querySelector('.dj-dot'); dot.style.transition = 'none'; dot.style.transform = ''; dot.style.opacity = ''; }
  function fgDown(x, y, ring) { if (!D.fg) return; fgAt(x, y); D.fg.classList.add('on'); D.fg.classList.remove('held'); FG.t0 = performance.now(); FG.hold = !!ring; D.ring.style.strokeDashoffset = D.ringL; D.ring.style.opacity = ring ? '1' : '0';
    cancelAnimationFrame(FG.raf); if (ring) { const step = () => { if (!FG.hold) return; const u = Math.min(1, (performance.now() - FG.t0) / iaiMs()); D.ring.style.strokeDashoffset = (D.ringL * (1 - u)).toFixed(1); if (u < 1) FG.raf = requestAnimationFrame(step); }; FG.raf = requestAnimationFrame(step); } }
  function fgHeld() { if (!D.fg) return; FG.hold = false; D.ring.style.strokeDashoffset = 0; D.ring.style.opacity = '1'; D.fg.classList.add('held'); }
  function fgFlick(dir) { if (!D.fg) return; FG.hold = false; const v = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] }[dir] || [0, 1], dot = D.fg.querySelector('.dj-dot');
    D.fg.classList.add('on'); dot.style.transition = 'transform 220ms cubic-bezier(.2,.7,.3,1), opacity 220ms ease-in'; requestAnimationFrame(() => { dot.style.transform = `translate(${v[0] * 56}px,${v[1] * 56}px)`; dot.style.opacity = '0'; });
    D.fg.classList.remove('held'); D.ring.style.opacity = '0'; setTimeout(fgOff, 380); }
  function fgOff() { if (!D.fg) return; FG.hold = false; D.fg.classList.remove('on', 'held'); }
  // 試す：自分の指を、同じ絵で見せる（構えの境＝輪が満ちた所が分かるように）
  const host = () => document.getElementById('game');
  window.addEventListener('pointerdown', (e) => { if (mode !== 'try' || !D.el || e.target.closest && e.target.closest('#kzDojo .dj-bar, .pzb, .kz')) return; const rc = D.el.getBoundingClientRect(); fgDown(e.clientX - rc.left, e.clientY - rc.top, owned(byId('kuzushi')) || owned(byId('iaigiri'))); D.ptr = true; }, true);
  window.addEventListener('pointerup', () => { D.ptr = false; });
  window.addEventListener('pointerup', () => { if (mode === 'try' && FG.hold !== null) { if (D.fg && !D.fg.classList.contains('held')) fgOff(); else if (D.fg) setTimeout(fgOff, 120); } }, true);
  R.bus.on('input', (d) => { if (mode !== 'try' || !d) return; if (d.type === 'iai') fgHeld(); else if (d.type === 'flick') fgFlick(d.dir); });
  R.bus.on('iai', (d) => { if (d && !d.on && mode === 'try' && d.why === 'release') { fgOff(); if (T.need === 'kuzushi' || T.need === 'iaigiri') missMark(); } });   // 構えを解いた：文字は出さず、印が一度かすれる
  // できた・外れた
  const OKS = { hajiki: ['parry', 'perfect'], ippaku: ['perfect'], kiri: ['cut'], issen: ['issen'], mawari: ['mawari'], kazenori: ['kazenori'], kuzushi: ['kuzushi'], iaigiri: ['iaigiri'] }; let OK = OKS[T.id];
  // できた・外れた（docs/149 §15：文字の指示はやめた。できたら木人に金の輪が広がる、外れたら次の同じ瞬間で止めて見せる）
  R.bus.on('k', (ev) => { if (!ev || !D.el) return; const S = C() && C().sim && C().sim(); if (!S) return;
    if (ev.type === 'issen') { const P = S.p, E = S.e, f = S.dirPE(); if (P.tw) { if (P.z < E.z - 0.6) { P.tw.tx = E.x - f.x * 1.1; P.tw.tz = E.z - f.z * 1.1; } else P.tw = null; } }   /* 主人公が木人の手前（カメラ側）なら手前で止まる。もう横・奥に回っていればその場で斬る（手前へ戻ると、戻る間カメラを向いた） */   // 修練の一閃は木人を擦り抜けず、手前 1.1m で止まる＝倒れの間も主人公は木人を向き、カメラに背を向けたまま（擦り抜けると残心の形がカメラを向いた。docs/149 §15）
    if (OK.includes(ev.type)) { D.okT = performance.now(); D.okRt = S.rt; okBurst();
      if (mode !== 'try') return;
      if (D.helped) { D.helped = false; D.assist = false; return; }   // 止めて待った 1 回（手助け）は印に数えない
      if (!D.done) { D.marks++; drawMarks(); if (D.marks >= 3) { D.done = true; try { R.audio.sfx('ui_ok'); } catch (e) { /* */ } } } D.assist = false; return; }
    if (mode !== 'try') return;
    const miss = { hit: 1, kuzushiMiss: 1, iaigiriMiss: 1 }[ev.type] || (ev.type === 'parry' && T.id === 'ippaku') || (ev.type === 'whiff' && /^(kiri|issen|kazenori)$/.test(T.id)) || (ev.type === 'eblock' && /^(kiri|mawari)$/.test(T.id));
    if (miss) { D.assist = true; missMark(); }   // 外れた：印が一度かすれ、次の同じ瞬間で止めて指の印を出す
    if (ev.type === 'cut' && /^(kazenori|mawari)$/.test(T.id) && !D.cutChk) D.cutChk = { at: S.rt + 0.12, t0: S.rt };   // 見張りは遊びの時間（S.rt）で。前は実時間の setTimeout と performance.now で比べ、コマが重い時に、風乗りが決まった後の続きの斬り（0.4〜0.6 秒後）を「ただの斬り」と数えて手助けを立て直し、印が灯らなかった（docs/154 Q17）   // 風乗り・回り斬りの代わりにただの斬りになった
  });

  // ── 場の決まり（毎コマ）：主人公は斬られても倒れない。一閃の練習は、相手の構えを尽きる手前に置く ──
  //   風乗り（docs/147 §3.3）：弾いた後ののけぞりの間に、木人を 7m まで退かせる（前は 5m まで一気に滑らせた＝遠いと読めず、跳び斬りと同じに見えた）。秒速 7m で目に見えて離れていく
  const KZ_FAR = 7.0; let kzGt = -1;
  function rules(S) { S.p.P = 0; if (S.dev) S.dev.god = true; noKillCam();   // 立ち上げの時に present がまだ無いことがある＝毎コマ確かめる（一度だけ包む）
    if (['stalk', 'approach', 'attack'].includes(S.mode) && !S.e.tw && !S.e.path && S.e.z > S.p.z) { const lim = 1.0, tx = Math.max(S.p.x - lim, Math.min(S.p.x + lim, S.e.x)); S.e.x += (tx - S.e.x) * 0.08; }   // 木人は主人公の正面から横へ 1m より外れない（構え合いの横の回り込みで主人公が横を向いた。docs/154 O1 の残り）
    if (T.id === 'issen' && !['broken', 'falling', 'victory', 'defeat', 'arrive', 'intro'].includes(S.mode) && S.e.B < 90) S.e.B = 90;
    if (S.E && D.away0 == null) D.away0 = S.E.away || 0;
    if (T.id === 'kazenori' && S.E) { S.E.away = 0;   // 退かせない（AI の退く→近づく→打つの間が長い。遠さは下で作る）
      const dg = kzGt < 0 ? 0 : Math.max(0, Math.min(0.05, S.gt - kzGt)); kzGt = S.gt;
      if (S.counterUntil > S.gt && S.mode === 'staggered') { const f = S.dirPE(), need = KZ_FAR - f.d; if (need > 0) { const k = Math.min(need, 7 * dg); S.e.x += f.x * k; S.e.z += f.z * k; } S.counterUntil = Math.max(S.counterUntil, S.gt + 0.3); S.modeUntil = Math.max(S.modeUntil, S.gt + 0.3); }   // 退いている間は返しの間を閉じない
      if (S.pa && S.pa.kind === 'kaze' && !S.pa.hitDone && S.mode === 'staggered') S.modeUntil = Math.max(S.modeUntil, S.gt + 0.2);   // 詰めている間にのけぞりが明けて受けられない（7m を詰めるのは 0.3 秒ほど掛かる）
      if (S.e.B > 50 && !['broken', 'falling'].includes(S.mode)) S.e.B = 20; } }   // 風乗りの稽古では木人を崩し切らない（崩れ → 起き上がりの待ちで回数が減る）

  // ── 肝の瞬間（docs/147 §3）：見本でも試すでも、技を出すその瞬間に時間を止め（combat.js の教えの止め S.hold を借りる）、親指の所に大きな指の印、木人に光の輪 ──
  //   見本：止まる → 輪が締まり指が置かれる → 指が向きへ走る → 技が出る。試す：初めの 1 回と、外れた次の 1 回だけ止めて待つ（答えれば必ず決まる。印は自力の時だけ灯る）
  const KEYS = { hajiki: { kind: 'parry', dir: 'D' }, ippaku: { kind: 'parry', dir: 'D' }, kiri: { kind: 'cut', dir: 'U' }, issen: { kind: 'cut', dir: 'U' }, mawari: { kind: 'mawari', dir: 'R' }, kazenori: { kind: 'kaze', dir: 'U', far: 1 }, kuzushi: { kind: 'kuzushi', dir: 'D', hold: 1 }, iaigiri: { kind: 'iaigiri', dir: 'U', hold: 1 } };
  let K0 = KEYS[T.id] || KEYS.hajiki;
  const atk = (S) => { const a = S.action; return a && !a.resolved ? a : null; };
  const stance = (S) => !!(S.pa && S.pa.kind === 'iai');
  const slowEnd = (S) => (D.slowBase != null ? D.slowBase : S.slowUntil);   // 修練が自分で掛けたゆっくりは、窓の判定に入れない（掛けた同じコマで keyNow が偽になり、印が実 0.1 秒で消えた。docs/154 §17.3）
  const opened = (S) => S.mode === 'staggered' && S.counterUntil > S.gt && !S.pa && S.rt >= slowEnd(S) - 0.15;
  const WIN = { hajiki: [-0.11, -0.03], ippaku: [-0.04, 0.02], kuzushi: [-0.07, 0] };   // 相手の打ち（a.T）に対する答えの窓（keyNow と同じ）
  const winOf = (S) => { const w = WIN[T.id], a = atk(S); return w && a ? { a, w0: a.T + w[0], w1: a.T + w[1] } : null; };
  const preWin = (S) => { if (S.hold || S.fightOver) return false; const w = winOf(S); if (!w || S.gt < w.w0 - 0.03 || S.gt >= w.w1) return false; return T.id === 'kuzushi' ? !S.pa || stance(S) : !(S.pa && S.pa.kind === 'deflect'); };
  function keyNow(S, demo) { const a = atk(S), gt = S.gt, m = S.mode; if (S.hold || S.fightOver) return false;
    switch (T.id) {
      case 'hajiki': return !!a && gt >= a.T - 0.11 && gt < a.T - 0.03 && !(S.pa && S.pa.kind === 'deflect');
      case 'ippaku': return !!a && gt >= a.T - 0.04 && gt < a.T + 0.02 && !(S.pa && S.pa.kind === 'deflect');
      case 'kiri': return opened(S);
      case 'issen': return m === 'broken' && S.rt >= slowEnd(S) - 0.1 && !(S.pa && S.pa.hitDone === false);
      case 'mawari': return opened(S) && S.mawariOk();
      case 'kazenori': return !a && !S.pa && S.mode === 'staggered' && S.kazeOk() && S.dirPE().d >= KZ_FAR - 0.4;
      case 'kuzushi': return !!a && gt >= a.T - 0.07 && gt < a.T && (demo ? stance(S) : !S.pa || stance(S));   // 試す：斬られて怯んでいる間は構えられない＝止めない
      case 'iaigiri': return !a && ['stalk', 'approach'].includes(m) && S.dirPE().d < (demo ? 4.2 : 3.6) && (demo ? stance(S) && gt - (S.pa.t0 || gt) > 0.25 : !S.pa || stance(S));
      default: return false; } }
  const preNow = (S) => { const a = atk(S); return /^(kiri|issen|mawari|kazenori)$/.test(T.id) && !!a && S.gt >= a.T - 0.11 && S.gt < a.T - 0.03 && !(S.pa && S.pa.kind === 'deflect') && !S.hold; };   // 先に弾く段（試すの手助けだけ）
  const answer = (S) => { if (K0.dir === 'R') { const sd = (D.alt = !D.alt) ? 'R' : 'L'; S.flick(sd); return sd; } S.flick(K0.dir); return K0.dir; };
  // 画：親指の所の大きな指（点・はじく向きの尾・長押しの輪）と、木人の光の輪・風乗りの間合いの線。位置は毎コマ 3D から写す
  const CUE = { on: false, t0: 0, demo: false, dir: 'D', raf: 0 };
  const scr = (v) => { const L = window.__slice, cam = L && L.camera, cv = L && L.renderer && L.renderer.domElement; if (!cam || !cv || !D.el) return null; const p = v.clone().project(cam); if (p.z > 1) return null; const r = cv.getBoundingClientRect(), o = D.el.getBoundingClientRect(); return [r.left - o.left + (p.x + 1) / 2 * r.width, r.top - o.top + (1 - p.y) / 2 * r.height]; };
  const foe = () => R.enemy || (window.__slice && window.__slice.enemy);
  // 竹刀の先（木人の腕の形の中で、肩から一番遠い頂点）。弾き・一拍・崩し斬りの光の輪はここに付ける＝「光るのは相手の刀」
  let TIP = null; const tipW = (V3) => { const L = window.__slice, m = L && L.scene && L.scene.getObjectByName('mokujin-arm'); if (!m || !m.geometry) return null;
    if (!TIP) { const a = m.geometry.attributes.position; let best = -1; TIP = new V3(); for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), d = x * x + y * y + z * z; if (d > best) { best = d; TIP.set(x, y, z); } } }
    m.updateMatrixWorld(true); return m.localToWorld(TIP.clone()); };
  const BLADE = { hajiki: 1, ippaku: 1, kuzushi: 1 };
  function okBurst() { if (!D.ok) return; const L = window.__slice, e = foe(), V3 = L && L.THREE && L.THREE.Vector3; if (!e || !V3) return; const w = e.root.getWorldPosition(new V3()); w.y += 1.15; const p = scr(w); if (!p) return;   // 木人の胴（見えない人の型の胸ではなく、木人の根から 1.15m）
    D.ok.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`; D.ok.classList.remove('on'); void D.ok.offsetWidth; D.ok.classList.add('on'); }
  function missMark() { const m = D.el && D.el.querySelector('.dj-marks'); if (!m) return; m.classList.remove('miss'); void m.offsetWidth; m.classList.add('miss'); }
  function worldTick() { if (!D.el) return; const L = window.__slice, S = C() && C().sim && C().sim(), e = foe(), V3 = L && L.THREE && L.THREE.Vector3; if (!S || !e || !V3 || !L.hero) return;
    const ring = D.wr, ln = D.far;
    if (CUE.on && !CUE.ans && e.root && e.root.visible !== false) { const bt = BLADE[T.id] && !CUE.pre ? tipW(V3) : null; ring.classList.toggle('tip', !!bt); const p = scr(bt || (e.chest ? e.chest(new V3()) : e.root.getWorldPosition(new V3()).setY(1.2))); if (p) { ring.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`; ring.classList.add('on'); } }
    else ring.classList.remove('on');
    if (K0.far && ln) { const hp = L.hero.root.getWorldPosition(new V3()), ep = e.root.getWorldPosition(new V3()), a = scr(hp), b = scr(ep), ok = !!S.kazeOk && S.kazeOk() && !['broken', 'falling', 'intro', 'arrive'].includes(S.mode), far = S.dirPE().d;
      const show = a && b && !['intro', 'arrive', 'falling'].includes(S.mode) && far > 2.2;
      if (show) { const l = ln.firstChild; l.setAttribute('x1', a[0].toFixed(1)); l.setAttribute('y1', a[1].toFixed(1)); l.setAttribute('x2', b[0].toFixed(1)); l.setAttribute('y2', b[1].toFixed(1)); }
      ln.classList.toggle('on', !!show); ln.classList.toggle('ok', !!(show && ok)); } else if (ln) ln.classList.remove('on', 'ok'); }
  function cueShow(demo, pre) { if (!D.cue) return; CUE.pre = !!pre; if (!demo && D.ptr) { D.cue.style.left = FG.x + 'px'; D.cue.style.top = FG.y + 'px'; } else { D.cue.style.left = ''; D.cue.style.top = ''; } CUE.on = true; CUE.ans = false; CUE.t0 = performance.now(); CUE.demo = demo; CUE.dir = pre ? 'D' : K0.dir === 'R' ? (D.alt ? 'L' : 'R') : K0.dir; D.cue.className = 'dj-cue on d' + CUE.dir + (K0.hold && !pre ? ' hold' : '') + (demo ? ' demo' : ' wait'); D.cue.style.setProperty('--sx', '0px'); D.cue.style.setProperty('--sy', '0px'); fgOff(); }
  function cueSwipe() { if (!D.cue) return; const v = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] }[CUE.dir] || [0, 1]; D.cue.classList.add('go'); D.cue.style.setProperty('--sx', v[0] * 120 + 'px'); D.cue.style.setProperty('--sy', v[1] * 120 + 'px'); }
  function cueOff() { CUE.on = false; if (D.cue) D.cue.classList.remove('on', 'go', 'nudge'); }
  R.bus.on('teach', (d) => { if (!d || !d.wrong || !D.cue || !CUE.on) return; D.cue.classList.remove('nudge'); void D.cue.offsetWidth; D.cue.classList.add('nudge'); });   // 違う向き・構えずにはじいた：印が一度ふくらむ

  // ── 見本の bot：肝の前の段（先に弾く・長押しで構える）は小さな指の印で、肝は時間を止めて大きな指で見せる ──
  function makeDemo() { const B = { st: 'idle', t: 0, id: -1, cool: 0, cue: 0, ans: false }, P = () => { const r = D.el.getBoundingClientRect(); return [r.width * 0.5, r.height * 0.8]; };
    const tap = (S, dir) => { const [x, y] = P(); fgDown(x, y, false); setTimeout(() => fgFlick(dir), 90); S.flick(dir); };
    return () => { const S = C().sim(); if (!S) return; rules(S); const gt = S.gt, a = atk(S), m = S.mode;
      if (B.cue) { const u = (performance.now() - B.cue) / 1000;   // 止めの中（実時間で進める）：0.0 輪と指 → 0.75 指が走る → 0.95 技が出る → 1.4 消える
        if (u >= 0.75 && !D.cue.classList.contains('go')) cueSwipe();
        if (u >= 0.95 && !B.ans) { B.ans = true; CUE.ans = true; answer(S); B.cool = S.gt + 0.4; }
        if (u >= 1.4 || (B.ans && !S.hold && u >= 1.2)) { B.cue = 0; cueOff(); if (S.hold && S.hold.dj) S.hold = null; }
        return; }
      if (gt < B.cool) return;
      if (['arrive', 'intro', 'falling'].includes(m) || (m === 'broken' && T.id !== 'issen')) { if (B.st === 'hold') { S.iaiRelease(); fgOff(); B.st = 'idle'; } return; }
      if (keyNow(S, true)) { S.hold = { kind: K0.kind, t0: S.rt, dj: 1 }; B.cue = performance.now(); B.ans = false; if (K0.hold) fgOff(); B.st = T.id === 'iaigiri' ? 'after' : 'idle'; B.t = S.gt + 0.25; cueShow(true); return; }   // 居合斬りの後は、開いた間に斬る（小さな印）
      switch (T.id) {
        case 'kiri': case 'issen': case 'mawari': case 'kazenori': if (a && a.id !== B.id && gt >= a.T - 0.08) { B.id = a.id; tap(S, 'D'); B.cool = gt + 0.05; } break;   // 先に弾く（小さな印）
        case 'kuzushi':
          if (B.st === 'idle' && a && a.id !== B.id && gt >= a.T - 0.6) { const [x, y] = P(); fgDown(x, y, true); B.st = 'press'; B.t = performance.now(); B.id = a.id; }
          else if (B.st === 'press' && performance.now() - B.t >= iaiMs()) { if (S.iaiHold()) { fgHeld(); B.st = 'hold'; } else { fgOff(); B.st = 'idle'; } }
          else if (B.st === 'hold' && !a) { S.iaiRelease(); fgOff(); B.st = 'idle'; }
          break;
        case 'iaigiri':
          if (B.st === 'idle' && !a && !S.pa && S.dirPE().d < 3.6 && ['stalk', 'approach'].includes(m) && gt > B.t) { const [x, y] = P(); fgDown(x, y, true); B.st = 'press'; B.t0 = performance.now(); }
          else if (B.st === 'press' && performance.now() - B.t0 >= iaiMs()) { if (S.iaiHold()) { fgHeld(); B.st = 'hold'; } else { fgOff(); B.st = 'idle'; } }
          else if (B.st === 'hold' && a) { S.iaiRelease(); fgOff(); B.st = 'idle'; }   // 構えている間に打ってきた：解いて弾く（下の行）
          else if (B.st === 'hold' && !stance(S)) { B.st = 'after'; B.t = gt + 0.25; }
          else if (B.st === 'after' && gt > B.t && S.counterUntil > gt && !S.pa) { tap(S, 'U'); B.st = 'idle'; B.t = gt + 1.6; }
          else if (B.st === 'after' && gt > B.t + 1.2) B.st = 'idle';
          else if (a && a.id !== B.id && gt >= a.T - 0.08 && B.st !== 'hold' && B.st !== 'press') { B.id = a.id; tap(S, 'D'); }
          break;
        default: break;
      } }; }
  // 試す：場の決まりと、手助けの止め（初めの 1 回と外れた次の 1 回）
  D.assist = true;
  const tryTick = () => { const S = C() && C().sim && C().sim();
    if (S && mode === 'try') { rules(S); const botOn = !!(C().live && C().live.bot);   // bot に遊ばせている時（開発者モード・検査の道具）は手助けの止めを出さない＝bot は止めの答え方（居合の構え）を知らず、止まったままになった
      if (botOn && S.hold && S.hold.dj) { S.hold = null; cueOff(); }
      if (CUE.on && !S.hold && !CUE.ans && !D.slowCue) { CUE.ans = true; setTimeout(cueOff, 200); }   // 答えた（止めが解けた）
      else if (!botOn && !CUE.on && D.assist && keyNow(S, false)) { S.hold = { kind: K0.kind, t0: S.rt, dj: 1 }; D.helped = true; cueShow(false); }
      else if (!botOn && !CUE.on && D.assist && preNow(S)) { S.hold = { kind: 'parry', t0: S.rt, dj: 1 }; cueShow(false, true); }
      // 手助けの止めでない時も、技の瞬間には毎回時間をゆっくり（0.3 倍、実時間 0.7 秒）にし、指の所に向きの動く印を出す（オーナー 2026-12-12「わかるように」）
      //   相手の打ちに合わせる技（弾き・一拍・崩し）は、窓が開く少し前（遊びの 0.03 秒前）から印を出し、窓の間を実時間 0.5 秒（崩しは押し続ける分 1 秒）に延ばす＝印を見てから動けば間に合う（docs/154 Q18。前は窓の中で印を出し、実 0.1〜0.2 秒で消えた）
      else if (!botOn && !CUE.on && !D.tw && !D.assist && preWin(S) && D.slowSig !== 'w' + atk(S).id) { const w = winOf(S); D.tw = { id: w.a.id, w0: w.w0, w1: w.w1, k: 0 }; D.slowSig = 'w' + w.a.id; D.slowCue = true; cueShow(false); }
      else if (!botOn && !CUE.on && !WIN[T.id] && keyNow(S, false)) { const sig = (S.action ? S.action.id : 'n') + ':' + Math.round((S.counterUntil || 0) * 10) + ':' + S.mode; if (sig !== D.slowSig) { D.slowSig = sig; D.slowBase = S.slowUntil; S.slowUntil = Math.max(S.slowUntil, S.rt + 0.7); S.slowScale = 0.3; S.slowDur = 0.7; D.slowCue = true; cueShow(false); } }
      if (D.tw) { const a = atk(S), tw = D.tw;
        if (!a || a.id !== tw.id || S.gt >= tw.w1 || S.hold || mode !== 'try') { if (S.slowScale === tw.k && S.rt < S.slowUntil) { S.slowScale = 0.5; S.slowUntil = S.rt + 0.15; S.slowDur = 0.15; } D.tw = null; }   // 窓が閉じた・答えた：ゆっくりを短く戻す（相手の側のゆっくりは触らない）
        else { const k = S.gt < tw.w0 ? 0.25 : Math.max(0.05, (tw.w1 - tw.w0) / (K0.hold ? 1.0 : 0.5)); tw.k = k; S.slowScale = k; S.slowUntil = S.rt + 0.1; S.slowDur = 0.1; } }
      if (D.slowCue && CUE.on && !S.hold && (D.tw ? false : WIN[T.id] ? true : (!keyNow(S, false) || S.rt > S.slowUntil))) { D.slowCue = false; D.slowBase = null; CUE.ans = true; setTimeout(cueOff, 200); }
      if (D.cutChk && S.rt >= D.cutChk.at) { if (!(D.okRt != null && D.okRt >= D.cutChk.t0 - 1.5)) { D.assist = true; missMark(); } D.cutChk = null; } }
    if (D.el) worldTick();
    requestAnimationFrame(tryTick); };
  // 修練の一閃では、とどめの決めの画（カメラが主人公の正面へ回る）を使わない＝倒した後に主人公の顔がカメラを向いていた（オーナー 2026-12-12「かかしを倒したら主人公が前向き」。docs/149 §15）。
  //   倒れの間は遊びのカメラ（主人公の後ろ）のまま。present.update の後に毎コマ、倒れの間の画（cine）を外す
  // 倒れ・一閃の決めの画で、カメラが主人公の顔の前へ回らないように（docs/149 §21、O1 の時々の FAIL）：
  //   木人が主人公の横に居る時（bot の回り斬りの後など）、倒れの間の遊びのカメラは主人公の上を越えて木人の方を向き、主人公が画の下の外へ外れ、残心の振り返りの顔だけがカメラを向いた（顔とカメラの角 1〜35°）。
  //   倒れ・一閃の間、遊びのカメラで「主人公の頭が画の外」か「顔とカメラの角が 75° より狭い」コマが出たら、その倒れの間は、主人公の背の後ろ（3.8m・高さ 2.3m）から木人の方を見るカメラへ 0.3 秒で移す。倒れが済んだら 0.4 秒で遊びのカメラへ戻す。
  //   描く直前だけ置き換え、次のコマの初めに遊びのカメラの値へ戻す（cam.js のなめらかさを乱さない）。体の向きを変える案・首を戻す案・カメラを頭の後ろへ回す案は、試して足りなかった（§21）
  const BK = { w: 0, on: false, save: null }, BKOFF = Q.get('djcam') === '0';   // ?djcam=0 で前（比べる時）
  function backCam(S, rdt) { const L = window.__slice, T = L && L.THREE; if (BKOFF || !S || !T || !L.hero || !L.hero.vrm) return; const dt = Math.min(0.05, rdt || 0.016), cam = L.camera;
    const live = S.mode === 'falling' || (S.pa && S.pa.kind === 'issen'); if (!live) BK.on = false;
    const H = L.hero.vrm.humanoid, nh = H.getNormalizedBoneNode('head'); L.hero.root.updateMatrixWorld(true); const hp = nh.getWorldPosition(new T.Vector3());
    if (live && !BK.on) { const q = hp.clone().project(cam), f = new T.Vector3(0, 0, -1).applyQuaternion(nh.getWorldQuaternion(new T.Quaternion())); f.y = 0; f.normalize(); const tc = cam.position.clone().sub(hp); tc.y = 0; tc.normalize();
      if (Math.abs(q.x) > 0.95 || Math.abs(q.y) > 0.95 || q.z > 1 || f.dot(tc) > Math.cos(75 * Math.PI / 180)) BK.on = true; }
    BK.w = Math.max(0, Math.min(1, BK.w + (BK.on ? dt / 0.3 : -dt / 0.4))); if (BK.w <= 0) return;
    const fo = R.enemy || L.enemy, mk = L.scene.getObjectByName('mokujin-body'), ep = mk ? mk.getWorldPosition(new T.Vector3()) : fo && fo.root ? fo.root.getWorldPosition(new T.Vector3()) : hp.clone();
    const hr = L.hero.root.getWorldPosition(new T.Vector3()), bf = ep.clone().sub(hr); bf.y = 0; if (bf.lengthSq() < 0.01) bf.set(0, 0, -1); bf.normalize();   // 背の後ろ＝木人と反対の側
    const want = hr.clone().addScaledVector(bf, -3.8); want.y = hr.y + 2.3;   /* 少し近く高く：道の脇の柱が手前に入りにくい */ const look = hr.clone().lerp(ep, 0.35); look.y = hr.y + 1.1;
    BK.save = { p: cam.position.clone(), q: cam.quaternion.clone() }; const mq = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(want, look, new T.Vector3(0, 1, 0)));   /* カメラの向き（-z が前。Object3D の lookAt は +z を向けるので使わない） */
    const u = BK.w * BK.w * (3 - 2 * BK.w); cam.position.lerp(want, u); cam.quaternion.slerp(mq, u); cam.updateMatrixWorld(true); }
  function noKillCam() { const L = window.__slice; if (!L || !L.present || L.present._djNoKill) return; L.present._djNoKill = true; const pu = L.present.update.bind(L.present);
    L.present.update = (rdt) => { const S = C() && C().sim && C().sim(), cam = L.cam; if (BK.save) { L.camera.position.copy(BK.save.p); L.camera.quaternion.copy(BK.save.q); BK.save = null; }   /* 前のコマで置き換えたカメラを、遊びのカメラ（cam.js）の値に戻してから進める */ if (S && cam && cam.cine && (S.mode === 'falling' || (S.pa && S.pa.kind === 'issen'))) { cam.cine = null; cam.closeQ = null; cam.vistaQ = null; cam.glideReq = null; cam.gl = null; cam.init = false; } pu(rdt); backCam(S, rdt); if (S && cam && cam.cine && S.mode === 'falling') { cam.cine = null; cam.closeQ = null; cam.vistaQ = null; } }; }
  const boot = () => { if (!C() || !C().live || !document.getElementById('ui')) { setTimeout(boot, 200); return; } build(); noKillCam(); requestAnimationFrame(tryTick); };
  // 木人が起き直る時（一閃・崩し切りの後）：主人公の前（道の先）4.2m に立て直し、主人公の残心（一閃の 2.9 秒）を解く。絵の側は present.js の 'dojo:reset'
  R.bus.on('dojo:reset', () => { const S = C() && C().sim && C().sim(); if (!S) return; const P = S.p, E = S.e;
    E.tw = null; E.path = null; E.x = P.x; E.z = P.z + 4.2;   /* 起き直る前から続く木人の滑り（tween）を捨てる：残ると次のコマで位置を上書きし、木人が主人公の後ろへ戻って横から回り込んだ（docs/154 O1 の揺れ、docs/149 §14） */   /* 主人公のまっすぐ前（前は x を ±1.5m に詰めた＝主人公が道の端に居ると木人が斜め前に立ち、体が横を向いた。docs/154 O1） */ E.yaw = Math.atan2(P.x - E.x, P.z - E.z); if (S.pa && S.pa.kind === 'issen') S.pa = null; });
  R.bus.on('duel:start', () => { if (!D.el) boot(); else { const Lv = C().live; if (Lv) Lv.bot = mode === 'watch' ? makeDemo() : null; } });   // 戦いが始め直されると combat.js が bot を外すので、掛け直す
  window.addEventListener('load', () => setTimeout(boot, 300));
  // 技をその場で替える（一覧の「見本」「試す」から。読み直さない）：見出し・印・木人を置き直し、URL も替える（読み直した時に同じ技）
  R.bus.on('title', () => { if (!D.el) return; D.el.remove(); D.el = null; document.body.classList.remove('kz-dj'); mode = ''; });   // 修練の場から読み直さずにホームへ（TR、docs/156 §3.1）：修練の表示を外す。この後の技はその場で替えず、修練のページを読み直す（swap は D.el が無いと false）
  R_DOJO.swap = (id, dm) => { const t = TECH.find((x) => x.id === id); if (!t || !D.el) return false; const S = C() && C().sim && C().sim();
    if (S) { if (S.hold && S.hold.dj) S.hold = null; if (S.E && D.away0 != null) S.E.away = D.away0; if (S.iaiRelease) S.iaiRelease(); if (!['broken', 'falling', 'intro', 'arrive'].includes(S.mode)) { S.e.B = 0; R.bus.emit('dojo:reset', {}); } }
    T = t; K0 = KEYS[T.id] || KEYS.hajiki; OK = OKS[T.id]; kzGt = -1; cueOff(); fgOff();
    D.el.querySelector('.dj-nm').textContent = T.name; const g = D.el.querySelector('.dj-gl'); if (g) g.innerHTML = glyph(T.id); if (D.far) D.far.classList.remove('on', 'ok');
    try { const u = new URL(location.href); u.searchParams.set('dojo', T.id); u.searchParams.set('dm', dm); history.replaceState(history.state, '', u.pathname + u.search); } catch (e) { /* */ }
    setMode(dm === 'watch' ? 'watch' : 'try'); return true; };
  R_DOJO.step = () => { const S = C() && C().sim && C().sim(); if (S) rules(S); };   // 検査の道具が手で 1 コマずつ進める時（rAF が回らない）、修練の場の決まりを回す口
  R_DOJO.world = () => worldTick();   // 同じく、光の輪・遠い線を木人／竹刀の先に置き直す口（技の絵を焼く時。tools/p4_tech_bake.js）
  R_DOJO.cur = () => T.id;
  R_DOJO.mode = () => mode; R_DOJO.setMode = (m) => setMode(m); R_DOJO.state = D;
})();
