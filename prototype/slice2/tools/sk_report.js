// 体験の質感（docs/121 の C）：tools/sk_trace.js の記録から、緊張の曲線の図（png）と死に時間の表（md）を作る。
//   node tools/sk_report.js <名前> [比べる名前]   → shots/sk/<名前>_curve.png・shots/sk/<名前>_report.md（比べる名前があれば、図に 2 段で並べる）
//   図：横＝ゲームの秒。上から (1) 戦いの密度（1 秒ごとの 予兆＋弾き＋一拍×1.5＋斬り＋被弾×2＋とどめ×2 を 5 秒でならした値）と被弾の印、(2) 命、(3) 風と段、(4) 場面の帯（曲の気分・暗転・待ちの画面）。
//   軸は段ごとに 1 本（2 つの目盛りを 1 つの図に重ねない）。
const { launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const OUT = path.join(SLICE2, 'shots', 'sk'), names = process.argv.slice(2).filter(Boolean);
const W = { tell: 1, parry: 1, perfect: 1.5, cut: 1, hit: 2, issen: 2, block: 0.5, break: 1 };
function analyse(name) { const J = JSON.parse(fs.readFileSync(path.join(OUT, name + '.json'), 'utf8')), A = J.pages[0], D = A.data, ev = D.ev, mk = D.marks, acts = D.acts;
  const m1 = (k, v) => mk.find((m) => m.k === k && (v === undefined || m.v === v)), mAll = (k) => mk.filter((m) => m.k === k);
  // 戦いごと
  const fights = []; let cur = null;
  for (const e of ev) { if (e.y === 'fightStart') { cur = { ei: e.ei, t0: e.t, rs: e.rs, n: {} }; fights.push(cur); continue; } if (!cur) continue;
    cur.n[e.y] = (cur.n[e.y] || 0) + 1; if (e.y === 'arrived' && cur.arr == null) cur.arr = e.t; if (e.y === 'tell' && cur.tell == null) cur.tell = e.t; if (e.y === 'issen' && e.f) cur.kill = e.t; if (e.y === 'victory') cur.vic = e.t; if (e.y === 'defeat') cur.def = e.t; if (e.y === 'turn') cur.turns = (cur.turns || 0) + 1; }
  const gaps = []; for (let i = 1; i < fights.length; i++) { const a = fights[i - 1], b = fights[i]; if (a.kill != null && b.tell != null && !b.rs) gaps.push({ from: a.ei, to: b.ei, kill2start: +(b.t0 - a.kill).toFixed(2), kill2tell: +(b.tell - a.kill).toFixed(2) }); }
  // 死に時間（触れても進まない間）
  const dead = [], add = (what, sec, note) => dead.push({ what, sec: sec == null || !isFinite(sec) ? null : +sec.toFixed(2), note: note || '' });
  const f0 = fights[0], hs = m1('homeShown'), hg = acts.find((a) => /Go$/.test(a.a) && (a.a === 'homeGo' || a.a === 'cardGo'));
  if (f0) { add('ホーム：「はじめる」→ 最初の相手が現れる', hg ? f0.t0 - hg.t : null, 'home.js の幕 0.36 秒は実時間の予約（道具では 0 に見える）。足して読む'); add('最初の相手が現れる → 最初の予兆（触れても斬れない間を含む）', f0.tell != null ? f0.tell - f0.t0 : null); }
  const defs = ev.filter((e) => e.y === 'defeat'); defs.forEach((d, i) => { const go = mAll('gameover').find((m) => m.t >= d.t), sk = acts.find((a) => a.a === 'loseSkip' && a.t >= d.t), rt = acts.find((a) => a.a === 'loseRetry' && a.t >= d.t), fs2 = ev.find((e) => e.y === 'fightStart' && e.t > d.t), tl = fs2 && ev.find((e) => e.y === 'tell' && e.t > fs2.t);
    add(`負け ${i + 1}：倒れた → 記録へ飛ばせる`, sk ? sk.t - d.t : null, i ? '2 回目から 0.6 秒' : '初回 2.0 秒'); add(`負け ${i + 1}：記録へ飛ばした →「もう一度」が効く`, sk && rt ? rt.t - sk.t : null); add(`負け ${i + 1}：「もう一度」→ 相手が現れる`, rt && fs2 ? fs2.t - rt.t : null, '暗転を含む'); add(`負け ${i + 1}：相手が現れる → 最初の予兆`, fs2 && tl ? tl.t - fs2.t : null); add(`負け ${i + 1}：倒れた → 次の最初の予兆（合計）`, tl ? tl.t - d.t : null); void go; });
  const sc = m1('stage:clear'), last = fights[fights.length - 1];
  if (sc) { const rsK = acts.find((a) => a.a === 'resultSkip'), cg = acts.find((a) => a.a === 'clearGo'), nx = A.next || {};
    add('ボスのとどめ → クリアの出来事（曲が勝ちの曲へ切り替わる）', last && last.kill != null ? sc.t - last.kill : null);
    add('クリア → 結果を飛ばせる', rsK ? rsK.t - sc.t : null, 'meta.js：1.4 秒後から'); add('クリア →「次へ」が効く', (cg ? cg.t : nx.goAt) > 0 ? (cg ? cg.t : nx.goAt) - sc.t : null, 'main.js：幕の時計 1.6 秒（技の解放がある時 3.4 秒）');
    add('「次へ」→ ページを出る', nx.wallMs ? nx.wallMs / 1000 : null, 'この機械の実時間。前＝暗転 0.4 秒＋使わない相手の用意、flowcut＝次の空の色へ 0.46 秒');
    const B = J.pages[1]; if (B && B.data) { const bf = B.data.ev.find((e) => e.y === 'fightStart'), bt = B.data.ev.find((e) => e.y === 'tell'), cg2 = B.data.acts.find((a) => a.a === 'cardGo' || a.a === 'homeGo');
      add('次のステージの読み直し（この機械の実時間）', B.loadMs / 1000, 'headless の値。実機の値ではない'); add('章の札：触れる → 最初の相手', cg2 && bf ? bf.t - cg2.t : null); add('最初の相手 → 最初の予兆', bf && bt ? bt.t - bf.t : null); } }
  // 秒ごとの曲線
  const sec = D.sec, raw = sec.map((b) => Object.keys(b.n).reduce((s, k) => s + (W[k] || 0) * b.n[k], 0)), sm = raw.map((_, i) => { let s = 0, n = 0; for (let j = i - 2; j <= i + 2; j++) if (raw[j] != null) { s += raw[j]; n++; } return s / n; });
  const play = sec.filter((b) => /^(duel|intro)/.test(b.phase)), quiet = (lim) => { let run = 0, best = 0, tot = 0; sec.forEach((b, i) => { if (/^(duel|intro)$/.test(b.phase) && raw[i] <= lim) { run++; tot++; best = Math.max(best, run); } else run = 0; }); return { tot, best }; };
  const sum = { t: A.t, fights: fights.length, defeats: defs.length, clearAt: sc ? sc.t : null, playSec: play.length, quiet0: quiet(0), gapMean: gaps.length ? +(gaps.reduce((s, g) => s + g.kill2tell, 0) / gaps.length).toFixed(2) : null, gapMax: gaps.length ? Math.max(...gaps.map((g) => g.kill2tell)) : null, gapSum: +gaps.reduce((s, g) => s + g.kill2tell, 0).toFixed(1), calls: J.calls, tris: J.tris, over: J.over, errs: J.errs };
  return { name, J, fights, gaps, dead, sec, raw, sm, sum, marks: mk, ev, acts }; }
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
function svgFor(R, x0, y0, PW, tMax) { const X = (t) => x0 + (t / tMax) * PW, o = []; const INK = '#191919', SUB = '#666666', GRID = '#e6e6e6', C1 = '#257de0', C2 = '#f47230', C3 = '#00b894', CR = '#dc3c3d';
  const row = (y, h, title, max, ticks) => { o.push(`<text x="${x0}" y="${y - 6}" font-size="12" fill="${INK}" font-weight="600">${esc(title)}</text>`); for (const v of ticks) { const yy = y + h - (v / max) * h; o.push(`<line x1="${x0}" x2="${x0 + PW}" y1="${yy}" y2="${yy}" stroke="${GRID}"/><text x="${x0 - 6}" y="${yy + 4}" font-size="10" fill="${SUB}" text-anchor="end">${v}</text>`); } };
  const line = (y, h, max, vals, col, wdt) => `<polyline fill="none" stroke="${col}" stroke-width="${wdt || 2}" stroke-linejoin="round" points="${vals.map((v, i) => `${X(R.sec[i].s + 0.5).toFixed(1)},${(y + h - Math.min(1, v / max) * h).toFixed(1)}`).join(' ')}"/>`;
  const H1 = 120, H2 = 50, H3 = 50; let y = y0;
  o.push(`<text x="${x0}" y="${y - 26}" font-size="15" fill="${INK}" font-weight="700">${esc(R.name)}　ステージ ${R.J.stage}　${R.sum.clearAt ? 'クリア ' + R.sum.clearAt.toFixed(0) + ' 秒' : '未クリア'}・戦い ${R.sum.fights}・負け ${R.sum.defeats}</text>`);
  // 組の境目（最初の相手が現れる時刻）とボス
  const sets = R.marks.filter((m) => m.k === 'duel:start'); const yTop = y, yBot = y + H1 + 34 + H2 + 34 + H3 + 34 + 36 + 30 + 46;
  R.fights.forEach((f) => { o.push(`<line x1="${X(f.t0)}" x2="${X(f.t0)}" y1="${yTop}" y2="${yBot}" stroke="${f.rs ? CR : '#cfcfcf'}" stroke-dasharray="${f.rs ? '4 3' : '2 3'}"/>`); });
  void sets;
  row(y, H1, '戦いの密度（1 秒ごとの出来事の重み、5 秒でならす）　赤い点＝被弾　▼＝とどめ', 5, [0, 1, 2, 3, 4, 5]);
  o.push(`<polygon fill="${C1}" fill-opacity=".18" points="${X(0)},${y + H1} ${R.sm.map((v, i) => `${X(R.sec[i].s + 0.5).toFixed(1)},${(y + H1 - Math.min(1, v / 5) * H1).toFixed(1)}`).join(' ')} ${X(R.sec[R.sec.length - 1].s + 1)},${y + H1}"/>` + line(y, H1, 5, R.sm, C1));
  for (const e of R.ev) { if (e.y === 'hit') o.push(`<circle cx="${X(e.t)}" cy="${y + 8}" r="4" fill="${CR}" stroke="#fff" stroke-width="1.5"/>`); if (e.y === 'issen' && e.f) o.push(`<path d="M${X(e.t) - 4} ${y + H1 + 3}h8l-4 7z" fill="${INK}"/>`); }
  y += H1 + 34; row(y, H2, '命（1＝無傷）', 1, [0, 0.5, 1]); o.push(line(y, H2, 1, R.sec.map((b) => b.hp), C3));
  y += H2 + 34; row(y, H3, '風の強さ（線）と段（階段、0〜4 を 0〜1 に）', 1, [0, 0.5, 1]); o.push(line(y, H3, 1, R.sec.map((b) => b.wind), C1) + line(y, H3, 1, R.sec.map((b) => b.tier / 4), C2, 1.5));
  o.push(`<text x="${x0 + PW + 6}" y="${y + H3 - R.sec[R.sec.length - 1].wind * H3 + 4}" font-size="10" fill="${SUB}">風</text><text x="${x0 + PW + 6}" y="${y + H3 - (R.sec[R.sec.length - 1].tier / 4) * H3 + 14}" font-size="10" fill="${SUB}">段</text>`);
  y += H3 + 34; row(y, 36, '曲の音量の倍（体験の層が掛ける。1＝そのまま、0＝曲が抜けている）', 1, [0, 1]); o.push(line(y, 36, 1, R.sec.map((b) => (b.fk == null ? 1 : b.fk)), '#6a4ce2'));
  y += 36 + 30; o.push(`<text x="${x0}" y="${y - 6}" font-size="12" fill="${INK}" font-weight="600">場面の帯：上＝曲の気分、下＝入力の向き先（遊び・待ちの画面・暗転）</text>`);
  const band = (yy, key, colOf, lbOf) => { let s = 0; for (let i = 1; i <= R.sec.length; i++) { if (i === R.sec.length || R.sec[i][key] !== R.sec[s][key]) { const v = R.sec[s][key], x1 = X(R.sec[s].s), x2 = X(R.sec[i - 1].s + 1); o.push(`<rect x="${x1 + 1}" y="${yy}" width="${Math.max(1, x2 - x1 - 2)}" height="16" rx="3" fill="${colOf(v)}"/>`); if (x2 - x1 > 34) o.push(`<text x="${x1 + 5}" y="${yy + 12}" font-size="10" fill="${/boss|wipe|over|lose/.test(v) ? '#fff' : '#191919'}">${esc(lbOf(v))}</text>`); s = i; } } };
  band(y, 'mood', (v) => ({ title: '#e6e6e6', run: '#cce3fd', duel: '#9dc8f7', boss: '#1757ac', win: '#f2a600', lose: '#666666', end: '#f2a600' }[v] || '#f3f3f3'), (v) => ({ title: 'ホームの曲', run: 'ステージの曲', duel: 'ステージの曲', boss: 'ボスの曲', win: '勝ちの曲', lose: '負けの曲', end: '終幕' }[v] || v || '無音'));
  band(y + 20, 'phase', (v) => (/wipe/.test(v) ? '#191919' : /lose|over/.test(v) ? '#666666' : /home|card|title/.test(v) ? '#e6e6e6' : /clear/.test(v) ? '#f2a600' : /intro/.test(v) ? '#b6e8dc' : '#7fd9c5'), (v) => (/wipe/.test(v) ? '暗転' : /lose|over/.test(v) ? '負け' : /home|title/.test(v) ? 'ホーム' : /card/.test(v) ? '札' : /clear/.test(v) ? 'クリア' : /intro/.test(v) ? '登場' : '打ち合い'));
  y += 46; for (let t = 0; t <= tMax; t += 30) o.push(`<line x1="${X(t)}" x2="${X(t)}" y1="${y}" y2="${y + 4}" stroke="${SUB}"/><text x="${X(t)}" y="${y + 16}" font-size="10" fill="${SUB}" text-anchor="middle">${t}</text>`);
  o.push(`<text x="${x0 + PW}" y="${y + 30}" font-size="10" fill="${SUB}" text-anchor="end">ゲームの秒（縦の点線＝相手が現れた時刻、赤い破線＝負けて戻った）</text>`);
  return { svg: o.join(''), h: y + 40 - y0 }; }
(async () => { const Rs = names.map(analyse), tMax = Math.ceil(Math.max(...Rs.map((r) => r.sec[r.sec.length - 1].s + 1)) / 30) * 30, PW = Math.max(900, Math.min(2200, tMax * 4.2)), x0 = 46; let y = 50, body = '';
  for (const R of Rs) { const s = svgFor(R, x0, y, PW, tMax); body += s.svg; y += s.h + 50; }
  const Wd = x0 + PW + 40, html = `<html><body style="margin:0;background:#fff"><svg xmlns="http://www.w3.org/2000/svg" width="${Wd}" height="${y}" font-family="'Noto Sans CJK JP','Noto Sans JP',sans-serif">${body}</svg></body></html>`;
  const b = await launch(), p = await b.newPage({ viewport: { width: Wd, height: y }, deviceScaleFactor: 2 }); await p.setContent(html); await p.screenshot({ path: path.join(OUT, names.join('_vs_') + '_curve.png') }); await b.close();
  let md = ''; for (const R of Rs) { md += `### ${R.name}（ステージ ${R.J.stage}、seed ${R.J.seed}${R.J.extra ? '、' + R.J.extra : ''}）\n\n`;
    md += `- 通しの長さ ${R.sum.t} 秒、クリア ${R.sum.clearAt != null ? R.sum.clearAt.toFixed(1) + ' 秒' : 'なし'}、戦い ${R.sum.fights}、負け ${R.sum.defeats}。描く回数の最大 ${R.sum.calls}、三角形の最大 ${R.sum.tris}、越えたコマ ${R.sum.over}、エラー ${R.sum.errs.length}\n`;
    md += `- 遊びの中で出来事が 0 の秒：合計 ${R.sum.quiet0.tot} 秒（${R.sum.playSec} 秒のうち）、最長の続き ${R.sum.quiet0.best} 秒\n- とどめ → 次の相手の最初の予兆：平均 ${R.sum.gapMean} 秒、最長 ${R.sum.gapMax} 秒、合計 ${R.sum.gapSum} 秒\n\n`;
    md += '| 死に時間 | 秒 | 注 |\n|---|---|---|\n' + R.dead.map((d) => `| ${d.what} | ${d.sec == null ? '—' : d.sec} | ${d.note} |`).join('\n') + '\n\n';
    md += '| とどめ → 次 | ' + R.gaps.map((g) => `${g.from + 1}→${g.to + 1}`).join(' | ') + ' |\n|---|' + R.gaps.map(() => '---').join('|') + '|\n| 現れるまで | ' + R.gaps.map((g) => g.kill2start).join(' | ') + ' |\n| 最初の予兆まで | ' + R.gaps.map((g) => g.kill2tell).join(' | ') + ' |\n\n'; }
  fs.writeFileSync(path.join(OUT, names.join('_vs_') + '_report.md'), md); console.log(md); })();
