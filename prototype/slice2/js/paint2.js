// (A) の続き：建物の正面8種・側面2種・小物の升・路面・植木の板・(C) 遠景の描いた板・細部の繰り返し
import * as THREE from 'three';
import { mulberry, hsl, JP, canvas, Pair, grunge, drip, wallPattern, windowAt, acUnit, pipe, signText, door } from './paint.js';
import { STAGE } from './mat.js';
// ステージごとの看板の文字（docs/89 S-1：ステージ1〜4 が同じ看板だった）。下絵は起動時に描くので、文字を替えても絵の容量は増えない。
//   fr：正面の看板（FRONTS の番号 → [看板, 小さな添え書き]）。sleeve：袖看板 6 枚 [文字, 地, 字]。pole：電柱の広告
const SIGNS = {
  '2': { fr: { 3: ['甘味処 あかね', 'あんみつ・かき氷・おしるこ'], 4: ['金物 かねた', '包丁研ぎ・合鍵'], 5: ['酒処 ゆうひ', ''], 7: ['夕凪接骨院', 'YUNAGI BONESETTER'] },
    sleeve: [['金魚', '#f6efe0', '#c4362a'], ['甘味', '#5a2a22', '#f6d9a0'], ['団子', '#f2e6cc', '#9a3a28'], ['紙', '#e8dcc0', '#3a2a22'], ['茶', '#2e3a2a', '#e8d9a8'], ['氷', '#f4f6f6', '#2a5aa8']], pole: '朱屋呉服店' },
  '3': { fr: { 3: ['川口商店', 'KAWAGUCHI SHOTEN'], 4: ['釣具 むくどり', '餌・仕掛け・貸し竿'], 5: ['小料理 かわせみ', ''], 7: ['どてした医院', 'DOTESHITA CLINIC'] },
    sleeve: [['釣具', '#25354f', '#e8e0c8'], ['銭湯', '#f2efe6', '#2a5a8a'], ['米', '#e9e2cc', '#3a3a3a'], ['質', '#2a2a30', '#e8d8a8'], ['ラーメン', '#c7352a', '#fbeeca'], ['酒', '#3a2e4f', '#f1e0a8']], pole: '星見ボート' },
  '4': { fr: { 3: ['閉店売りつくし', 'ありがとうございました'], 4: ['貸店舗', 'TENANT WANTED'], 5: ['スナック 灯', ''], 7: ['高架下歯科', 'KOKASHITA DENTAL'] },
    sleeve: [['スナック', '#2a1f3a', '#f0a8d0'], ['麻雀', '#1f3a2a', '#f0e8c8'], ['カラオケ', '#3a2050', '#f8e070'], ['ホルモン', '#c7352a', '#fbeeca'], ['質', '#2a2a30', '#e8d8a8'], ['貸', '#f2f2ee', '#2a2a30']], pole: '再開発の説明会' },
};
const SG = SIGNS[STAGE] || null;

const FRONTS = [
  { wm: 8.0, hm: 6.4, floors: 2, wall: 'mortar', col: '#d9cfc0', ground: 'house', seed: 11 },
  { wm: 7.0, hm: 6.6, floors: 2, wall: 'siding', col: '#9fb0bd', ground: 'house', seed: 12 },
  { wm: 10.0, hm: 9.0, floors: 3, wall: 'mortar', col: '#cfc4c4', ground: 'apart', seed: 13 },
  { wm: 8.0, hm: 6.8, floors: 2, wall: 'mortar', col: '#e2d6bf', ground: 'shop', sign: 'やまね青果店', seed: 14 },
  { wm: 6.5, hm: 6.6, floors: 2, wall: 'tile', col: '#b98f7c', ground: 'shutter', sign: 'クリーニング', seed: 15 },
  { wm: 8.0, hm: 11.0, floors: 4, wall: 'tile', col: '#a79d98', ground: 'izakaya', sign: '酒処 なぎ', seed: 16 },
  { wm: 7.5, hm: 5.8, floors: 2, wall: 'wood', col: '#6b5446', ground: 'house', seed: 17 },
  { wm: 9.0, hm: 7.2, floors: 2, wall: 'concrete', col: '#b5b3b6', ground: 'clinic', sign: 'みなと歯科', seed: 18 },
];

function front(P, f) {
  const sg = SG && SG.fr[FRONTS.indexOf(f)], sign = sg ? sg[0] : f.sign, sub = (d) => (sg ? sg[1] : d);   // ステージごとの看板（S-1）
  const r = mulberry(f.seed * 7919), g = P.a, e = P.e, W = f.wm, H = f.hm, fh = (H - 0.4) / f.floors;
  wallPattern(g, r, f.wall, 0, 0, W, H, f.col); grunge(g, r, 0, 0, W, H);
  // 軒・笠木
  g.fillStyle = 'rgba(40,38,52,0.9)'; g.fillRect(0, 0, W, 0.14); g.fillStyle = 'rgba(10,10,30,0.35)'; g.fillRect(0, 0.14, W, 0.22);
  for (let i = 0; i < 14; i++) drip(g, r, r() * W, 0.2, 0.4 + r() * 1.6, 0.03 + r() * 0.07, 0.22);
  // 上の階
  for (let fl = 0; fl < f.floors - 1; fl++) {
    const y0 = 0.4 + fl * fh, nW = f.ground === 'apart' ? 4 : (W > 7.5 ? 3 : 2), ww = f.ground === 'apart' ? 1.5 : 1.55 + r() * 0.3, wh = 1.25;
    for (let i = 0; i < nW; i++) {
      const x = (W / nW) * (i + 0.5) - ww / 2 + (r() - 0.5) * 0.2, y = y0 + fh - wh - 0.95;
      windowAt(P, r, x, y, ww, wh, { lit: r() < 0.42, transom: r() < 0.4 });
      if (r() < 0.55) acUnit(g, r, x + ww * 0.1, y + wh + 0.32, 0.85);
      if (r() < 0.3) { g.fillStyle = '#8a8f98'; g.fillRect(x - 0.1, y + wh * 0.35, ww + 0.2, 0.025); for (let k = 0; k < 4; k++) { g.fillStyle = hsl(r() * 360, 30, 70 + r() * 20); g.fillRect(x + k * ww / 4 + 0.03, y + wh * 0.37, ww / 4 - 0.08, 0.35 + r() * 0.3); } }   // 洗濯物
    }
    if (f.ground === 'apart' || r() < 0.5) {   // ベランダの手すり
      const by = y0 + fh - 0.95; g.fillStyle = 'rgba(10,10,30,0.4)'; g.fillRect(0.2, by + 0.05, W - 0.4, 0.95); g.fillStyle = f.wall === 'wood' ? '#55443a' : '#c9c5c2'; g.fillRect(0.2, by, W - 0.4, 0.9);
      grunge(g, r, 0.2, by, W - 0.4, 0.9, { k: 0.3, base: false, streaks: 30 }); g.fillStyle = '#e9e6e2'; g.fillRect(0.15, by - 0.04, W - 0.3, 0.07);
      for (let i = 0; i < 9; i++) drip(g, r, 0.3 + r() * (W - 0.6), by + 0.9, 0.3 + r() * 0.8, 0.04, 0.28);
    }
    g.fillStyle = 'rgba(15,15,40,0.22)'; g.fillRect(0, y0 + fh - 0.02, W, 0.035);
  }
  pipe(g, 0.18, 0.2, H - 0.05); if (r() < 0.6) pipe(g, W - 0.3, 0.2, H - 0.05, '#8d7f78');
  // 1階
  const gy = H - fh, gh = fh;
  if (f.ground === 'house' || f.ground === 'apart') {
    const dx = f.ground === 'apart' ? 0.8 : W * 0.62; door(P, r, dx, H - 2.05, 0.9, 2.05, f.wall === 'wood' ? '#3d2f2a' : hsl(20 + r() * 190, 25, 30));
    g.fillStyle = '#fff3c8'; g.beginPath(); g.arc(dx + 1.15, H - 1.95, 0.07, 0, 7); g.fill(); e.fillStyle = '#fff'; e.beginPath(); e.arc(dx + 1.15, H - 1.95, 0.09, 0, 7); e.fill();   // 玄関灯
    const lg = g.createRadialGradient(dx + 1.15, H - 1.95, 0, dx + 1.15, H - 1.95, 1.3); lg.addColorStop(0, 'rgba(255,200,120,0.5)'); lg.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = lg; g.fillRect(dx - 0.3, H - 3.3, 3, 3);
    g.fillStyle = '#e8e4dc'; g.fillRect(dx + 1.05, H - 1.55, 0.3, 0.1); g.fillStyle = '#39445c'; g.font = `700 0.07px ${JP}`; g.textAlign = 'center'; g.fillText('山根', dx + 1.2, H - 1.47);   // 表札
    g.fillStyle = '#7d2f2a'; g.fillRect(dx + 1.05, H - 1.35, 0.3, 0.2);   // 郵便受け
    const n = f.ground === 'apart' ? 3 : 1;
    for (let i = 0; i < n; i++) { const x = f.ground === 'apart' ? 2.6 + i * 2.4 : 0.9; windowAt(P, r, x, H - 2.1, 1.6, 1.15, { lit: r() < 0.5 }); if (r() < 0.6) acUnit(g, r, x + 0.3, H - 0.62); }
    g.fillStyle = '#6f7480'; g.fillRect(W - 1.1, H - 1.3, 0.34, 0.42); g.fillStyle = '#c9ccd0'; g.beginPath(); g.arc(W - 0.93, H - 1.1, 0.1, 0, 7); g.fill(); pipe(g, W - 0.95, H - 0.9, H, '#77736e', 0.04);   // ガスのメーター
  } else if (f.ground === 'shop') {
    // 硝子戸の店：灯った棚の描き込み
    signText(P, sign, 0.5, gy - 0.25, W - 1, 0.7, { bg: '#f3ead2', fg: '#28507a', sub: sub('YAMANE FRUITS & VEGETABLES'), lit: 0.25 });
    const sx = 0.6, sw = W - 1.2, sy = gy + 0.75, sh = gh - 0.75; g.fillStyle = '#3b3a44'; g.fillRect(sx - 0.07, sy - 0.07, sw + 0.14, sh + 0.07);
    const gg = g.createLinearGradient(0, sy, 0, sy + sh); gg.addColorStop(0, '#f6d9a0'); gg.addColorStop(0.5, '#d9a468'); gg.addColorStop(1, '#8a5a3c'); g.fillStyle = gg; g.fillRect(sx, sy, sw, sh);
    const eg = e.createLinearGradient(0, sy, 0, sy + sh); eg.addColorStop(0, '#b0b0b0'); eg.addColorStop(1, '#585858'); e.fillStyle = eg; e.fillRect(sx, sy, sw, sh);
    // 奥の壁：棚と品物（奥は暗く小さく）
    for (let row = 0; row < 3; row++) { const yy = sy + 0.25 + row * 0.42; g.fillStyle = 'rgba(70,40,26,0.85)'; g.fillRect(sx, yy + 0.3, sw, 0.035); g.fillStyle = 'rgba(40,20,14,0.35)'; g.fillRect(sx, yy + 0.335, sw, 0.07);
      for (let x = sx + 0.04; x < sx + sw - 0.1;) { const bw = 0.05 + r() * 0.09, bh = 0.1 + r() * 0.16; g.fillStyle = hsl([8, 28, 44, 95, 190, 350][r() * 6 | 0] + r() * 10, 45 + r() * 20, 34 + r() * 22); g.fillRect(x, yy + 0.3 - bh, bw, bh); g.fillStyle = 'rgba(255,240,210,0.35)'; g.fillRect(x + bw * 0.15, yy + 0.3 - bh, bw * 0.2, bh); if (r() < 0.4) { g.fillStyle = 'rgba(250,246,235,0.9)'; g.fillRect(x, yy + 0.3 - bh * 0.6, bw, bh * 0.25); } x += bw + 0.008 + r() * 0.03; } }
    // 吊り下げの灯り
    for (let i = 0; i < 3; i++) { const lx = sx + sw * (0.2 + i * 0.3), ly = sy + 0.16; const lg = g.createRadialGradient(lx, ly, 0, lx, ly, 0.9); lg.addColorStop(0, 'rgba(255,250,225,0.95)'); lg.addColorStop(0.15, 'rgba(255,235,180,0.5)'); lg.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = lg; g.fillRect(lx - 0.9, ly - 0.3, 1.8, 1.4); e.fillStyle = '#fff'; e.beginPath(); e.arc(lx, ly, 0.07, 0, 7); e.fill(); g.fillStyle = '#3a2a22'; g.fillRect(lx - 0.005, sy, 0.01, 0.1); }
    // 店番の人影
    { const px = sx + sw * 0.78, py = sy + sh; g.fillStyle = 'rgba(52,34,40,0.92)'; g.beginPath(); g.arc(px, py - 1.5, 0.11, 0, 7); g.fill(); g.beginPath(); g.moveTo(px - 0.22, py - 0.6); g.quadraticCurveTo(px - 0.24, py - 1.36, px, py - 1.38); g.quadraticCurveTo(px + 0.24, py - 1.36, px + 0.22, py - 0.6); g.fill(); g.fillStyle = 'rgba(200,210,200,0.8)'; g.fillRect(px - 0.17, py - 1.2, 0.34, 0.6); e.fillStyle = 'rgba(0,0,0,0.6)'; e.fillRect(px - 0.24, py - 1.62, 0.48, 1.1); }
    // 手前の台：木箱に盛った果物と野菜、値札
    for (let k = 0; k < 2; k++) { const yy = sy + sh - 0.95 + k * 0.42, tilt = 0.3; g.fillStyle = 'rgba(40,22,16,0.5)'; g.fillRect(sx, yy + 0.34, sw, 0.1);
      for (let x = sx + 0.05; x < sx + sw - 0.5; x += 0.56) { const hue = [28, 8, 52, 110, 32, 0, 85, 280][(r() * 8) | 0]; g.fillStyle = '#9a6a42'; g.fillRect(x, yy + 0.1, 0.52, tilt); g.strokeStyle = 'rgba(60,34,20,0.8)'; g.lineWidth = 0.012; g.strokeRect(x, yy + 0.1, 0.52, tilt); g.beginPath(); g.moveTo(x, yy + 0.25); g.lineTo(x + 0.52, yy + 0.25); g.stroke();
        for (let i = 0; i < 16; i++) { const fx = x + 0.05 + r() * 0.42, fy = yy + 0.02 + r() * 0.14, fr = 0.035 + r() * 0.02; g.fillStyle = hsl(hue + r() * 12, 70, 40 + r() * 14); g.beginPath(); g.arc(fx, fy, fr, 0, 7); g.fill(); g.fillStyle = 'rgba(255,245,220,0.55)'; g.beginPath(); g.arc(fx - fr * 0.3, fy - fr * 0.35, fr * 0.3, 0, 7); g.fill(); g.fillStyle = 'rgba(40,10,20,0.25)'; g.beginPath(); g.arc(fx + fr * 0.2, fy + fr * 0.3, fr * 0.6, 0, 3.14); g.fill(); }
        g.fillStyle = '#f7f2e4'; g.fillRect(x + 0.16, yy + 0.14, 0.2, 0.11); g.fillStyle = '#b3302a'; g.font = `800 0.075px ${JP}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(98 + ((r() * 9) | 0) * 50), x + 0.26, yy + 0.2); e.fillStyle = 'rgba(0,0,0,0.25)'; e.fillRect(x, yy, 0.52, 0.4); } }
    g.fillStyle = '#3b3a44'; e.fillStyle = '#000'; for (let i = 1; i < 4; i++) { g.fillRect(sx + sw * i / 4 - 0.025, sy, 0.05, sh); e.fillRect(sx + sw * i / 4 - 0.025, sy, 0.05, sh); }
    for (let i = 0; i < 3; i++) { const px = sx + 0.2 + r() * (sw - 0.8), pw = 0.3 + r() * 0.2; g.fillStyle = hsl(r() * 360, 20, 88); g.fillRect(px, sy + 0.5 + r() * 0.6, pw, pw * 1.4); e.fillStyle = 'rgba(0,0,0,0.5)'; e.fillRect(px, sy + 0.5, pw, pw * 1.4); }  // 貼り紙
  } else if (f.ground === 'shutter') {
    signText(P, sign, 0.4, gy - 0.3, W - 0.8, 0.75, { bg: '#56708a', fg: '#f3efe4', sub: sub('ドライ・仕上げ・即日'), subc: '#ece0b0' });
    const sx = 0.5, sw = W - 2.4, sy = gy + 0.7, sh = gh - 0.7; g.fillStyle = '#b3b6b8'; g.fillRect(sx, sy, sw, sh);
    for (let yy = sy; yy < sy + sh; yy += 0.09) { g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(sx, yy, sw, 0.02); g.fillStyle = 'rgba(10,10,40,0.22)'; g.fillRect(sx, yy + 0.06, sw, 0.03); }
    for (let i = 0; i < 40; i++) { const rx = sx + r() * sw, ry = sy + sh - r() * r() * sh; const rr = 0.05 + r() * 0.3; const gr = g.createRadialGradient(rx, ry, 0, rx, ry, rr); gr.addColorStop(0, `rgba(140,70,35,${0.2 + r() * 0.3})`); gr.addColorStop(1, 'rgba(140,70,35,0)'); g.fillStyle = gr; g.fillRect(rx - rr, ry - rr, rr * 2, rr * 2); }
    g.fillStyle = '#f4f0e6'; g.fillRect(sx + sw * 0.3, sy + sh * 0.3, 0.6, 0.42); g.fillStyle = '#b0352e'; g.font = `800 0.13px ${JP}`; g.textAlign = 'center'; g.fillText('本日定休', sx + sw * 0.3 + 0.3, sy + sh * 0.3 + 0.22);
    door(P, r, W - 1.6, H - 2.05, 0.9, 2.05, '#5d6b73'); grunge(g, r, sx, sy, sw, sh, { k: 0.4 });
  } else if (f.ground === 'izakaya') {
    g.fillStyle = '#3a2a26'; g.fillRect(0.3, gy + 0.1, W - 0.6, gh - 0.1); wallPattern(g, r, 'wood', 0.3, gy + 0.1, W - 0.6, gh - 0.1, '#4a342c');
    signText(P, sign, 0.8, gy - 0.2, W - 1.6, 0.8, { bg: '#2a1f1c', fg: '#f3d9a0', lit: 0.0 });
    const dx = W * 0.3, dw = 1.9; g.fillStyle = '#ffd994'; g.fillRect(dx, H - 2.0, dw, 2.0); e.fillStyle = '#fff'; e.fillRect(dx, H - 2.0, dw, 2.0);
    g.strokeStyle = '#4a3026'; g.lineWidth = 0.035; for (let i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(dx + dw * i / 6, H - 2); g.lineTo(dx + dw * i / 6, H); g.stroke(); e.fillStyle = '#000'; e.fillRect(dx + dw * i / 6 - 0.02, H - 2, 0.04, 2); } for (let j = 0; j < 5; j++) { g.beginPath(); g.moveTo(dx, H - 2 + j * 0.4); g.lineTo(dx + dw, H - 2 + j * 0.4); g.stroke(); }
    for (let i = 0; i < 4; i++) { const nx = dx - 0.05 + i * (dw + 0.1) / 4; g.fillStyle = '#27365f'; g.fillRect(nx, H - 2.15, (dw + 0.1) / 4 - 0.03, 0.75); e.fillStyle = 'rgba(0,0,0,1)'; e.fillRect(nx, H - 2.15, (dw + 0.1) / 4 - 0.03, 0.75); g.fillStyle = '#f2ecdc'; g.font = `800 0.34px ${JP}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('酒処なぎ'[i], nx + dw / 8, H - 1.75); }   // 暖簾
    for (const lx of [dx - 0.55, dx + dw + 0.5]) { g.fillStyle = '#e8402a'; g.beginPath(); g.ellipse(lx, H - 1.75, 0.2, 0.3, 0, 0, 7); g.fill(); e.fillStyle = '#fff'; e.beginPath(); e.ellipse(lx, H - 1.75, 0.2, 0.3, 0, 0, 7); e.fill(); g.fillStyle = '#231816'; g.fillRect(lx - 0.12, H - 2.08, 0.24, 0.05); g.fillRect(lx - 0.12, H - 1.47, 0.24, 0.05); g.font = `800 0.2px ${JP}`; g.fillText('酒', lx, H - 1.74);
      const lg = g.createRadialGradient(lx, H - 1.75, 0, lx, H - 1.75, 1.2); lg.addColorStop(0, 'rgba(255,90,50,0.45)'); lg.addColorStop(1, 'rgba(255,90,50,0)'); g.fillStyle = lg; g.fillRect(lx - 1.2, H - 2.95, 2.4, 2.4); }   // 赤提灯
    signText(P, '営業中', W - 1.6, H - 1.5, 0.35, 1.0, { vertical: true, bg: '#efe8d6', fg: '#2a2a30' });
  } else if (f.ground === 'clinic') {
    signText(P, sign, 0.6, gy - 0.1, 3.6, 0.6, { bg: '#f4f6f6', fg: '#2c7a78', sub: sub('MINATO DENTAL CLINIC'), subc: '#6aa', lit: 0.5 });
    const sx = 0.7, sw = 3.4; g.fillStyle = '#d7efe9'; g.fillRect(sx, H - 2.3, sw, 2.3); e.fillStyle = '#555'; e.fillRect(sx, H - 2.3, sw, 2.3);
    for (let i = 0; i < 17; i++) for (let j = 0; j < 11; j++) { const bx = sx + i * 0.2, by = H - 2.3 + j * 0.2 + 0.05; g.fillStyle = hsl(165 + r() * 30, 30 + r() * 20, 55 + r() * 25); g.fillRect(bx + 0.012, by + 0.012, 0.176, 0.176); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(bx + 0.03, by + 0.03, 0.06, 0.05); g.fillStyle = 'rgba(20,50,60,0.25)'; g.fillRect(bx + 0.1, by + 0.1, 0.07, 0.07); e.fillStyle = `rgba(0,0,0,${r() * 0.5})`; e.fillRect(bx, by, 0.2, 0.2); }
    g.fillStyle = '#6f8f8c'; g.fillRect(sx - 0.06, H - 2.36, sw + 0.12, 0.06); grunge(g, r, sx, H - 2.3, sw, 2.3, { k: 0.3 });   // ガラスブロック
    door(P, r, 5.0, H - 2.15, 1.0, 2.15, '#4c6a6c'); windowAt(P, r, 6.6, H - 2.2, 1.7, 1.2, { lit: true, curtain: 0.2 });
  }
  // 地面との境の基礎
  g.fillStyle = 'rgba(90,88,96,0.9)'; g.fillRect(0, H - 0.22, W, 0.22); grunge(g, r, 0, H - 0.22, W, 0.22, { k: 0.2 });
  // 貼り紙・小さな看板（世界の置き物）
  if (f.seed % 2) { g.fillStyle = '#ece6d4'; g.fillRect(W - 0.9, H - 1.9, 0.42, 0.6); g.fillStyle = '#2b3f7a'; g.font = `800 0.09px ${JP}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('止まるな', W - 0.69, H - 1.75); g.fillStyle = '#555'; g.font = `600 0.045px ${JP}`; g.fillText('さがしています', W - 0.69, H - 1.45); g.fillStyle = '#9a9488'; g.fillRect(W - 0.82, H - 1.68, 0.26, 0.18); }
}

function side(P, s) {
  const r = mulberry(s.seed * 104729), g = P.a, W = s.wm, H = s.hm;
  wallPattern(g, r, s.wall, 0, 0, W, H, s.col); grunge(g, r, 0, 0, W, H, { k: 1.4, streaks: 50 });
  g.fillStyle = 'rgba(40,38,52,0.9)'; g.fillRect(0, 0, W, 0.12);
  for (let fl = 0; fl < 2; fl++) for (let i = 0; i < 2; i++) if (r() < 0.75) { const x = 1.2 + i * 3.6 + r() * 0.8, y = 1.2 + fl * 3.0; windowAt(P, r, x, y, 0.9 + r() * 0.6, 0.9, { lit: r() < 0.35, mull: 2 }); if (r() < 0.5) acUnit(g, r, x - 0.1, y + 1.5, 0.9); }
  pipe(g, W * 0.5, 0.15, H, '#a9a6a2'); pipe(g, 0.4, 2.2, H, '#8a7f7a', 0.05);
  g.fillStyle = '#6f7480'; g.fillRect(W - 1.4, H - 1.5, 0.5, 0.6); for (let i = 0; i < 3; i++) pipe(g, W - 1.32 + i * 0.14, H - 0.9, H, '#5d5a58', 0.03);
  // 蔦
  for (let k = 0; k < 2; k++) { const bx = r() * W, top = H * (0.25 + r() * 0.4); for (let i = 0; i < 2600; i++) { const t = r() * r(), x = bx + (r() - 0.5) * (r() - 0.5) * 2 * (0.5 + (1 - t) * 2.4), y = H - t * (H - top) * (0.6 + r() * 0.4); g.fillStyle = hsl(95 + r() * 50, 28 + r() * 25, 12 + r() * 24, 0.9); g.beginPath(); g.ellipse(x, y, 0.025 + r() * 0.03, 0.018 + r() * 0.02, r() * 3, 0, 7); g.fill(); } }
  g.fillStyle = 'rgba(90,88,96,0.9)'; g.fillRect(0, H - 0.22, W, 0.22);
}

// 小物の升（px 座標）。uv は v が下向き
export const CELL = {};
const cell = (name, x, y, w, h, wm, hm) => (CELL[name] = { x, y, w, h, wm, hm, tex: 2 });

// ステージごとの看板の小さな下絵（docs/89 S-1）。焼いた街の絵（KTX2）は全ステージ共通なので、看板だけを起動時に描いて上から貼る。
//   1024×768（ミップ込み約 4.2MB）。袖看板 6 枚（128×384）・電柱の広告（128×256）・正面の看板 4 本（120px/m の帯）。SIGNS の無いステージ（1・5）は null
const SG_RECT = { shop: [0.5, -0.25, -1, 0.7], shutter: [0.4, -0.3, -0.8, 0.75], izakaya: [0.8, -0.2, -1.6, 0.8], clinic: [0.6, -0.1, 3.6, 0.6] };   // 正面の絵の上の看板の位置（x, gy からの y, 幅（負なら W から引く）, 高さ）＝ front() と同じ
export function makeStageSigns() {
  if (!SG) return null;
  const P = new Pair(1024, 768), g = P.a, r = mulberry(5151), cells = {}, fr = {};
  const C = (name, x, y, w, h, wm, hm, fn) => { cells[name] = { x, y, w, h }; P.cell(x, y, w, h, wm, hm); fn(wm, hm); };
  SG.sleeve.forEach(([t, bg, fg], i) => C('sleeve' + i, i * 128, 0, 128, 384, 0.5, 1.5, (W, H) => { signText(P, t, 0, 0, W, H, { vertical: true, bg, fg, lit: 0.42 }); grunge(g, r, 0, 0, W, H, { k: 0.1, base: false, streaks: 40 }); }));
  C('poleAd', 768, 0, 128, 256, 0.45, 0.9, (W, H) => { signText(P, SG.pole, 0, 0, W, H, { vertical: true, bg: '#f2efe6', fg: '#b3352c' }); g.fillStyle = '#2c4a8c'; g.fillRect(0, H - 0.14, W, 0.14); });
  let row = 0;
  for (const [i, [t, sb]] of Object.entries(SG.fr)) { const f = FRONTS[+i], R = SG_RECT[f.ground]; if (!R) continue; const W = f.wm, H = f.hm, gy = H - (H - 0.4) / f.floors;
    const sw = R[2] < 0 ? W + R[2] : R[2], sh = R[3], px = Math.round(sw * 120), py = Math.round(sh * 120);
    const o = f.ground === 'shop' ? { bg: '#f3ead2', fg: '#28507a', sub: sb, lit: 0.25 } : f.ground === 'shutter' ? { bg: '#56708a', fg: '#f3efe4', sub: sb, subc: '#ece0b0' } : f.ground === 'izakaya' ? { bg: '#2a1f1c', fg: '#f3d9a0', lit: 0.0 } : { bg: '#f4f6f6', fg: '#2c7a78', sub: sb, subc: '#6aa', lit: 0.5 };
    C('fr' + i, 0, 384 + row * 96, px, py, sw, sh, () => { signText(P, t, 0, 0, sw, sh, o); grunge(g, r, 0, 0, sw, sh, { k: 0.12, base: false, streaks: 20 }); });
    fr[i] = { x: R[0], y: gy + R[1], w: sw, h: sh }; row++; }
  P.end(); const tex = P.texture(); return { tex, cells, fr, S: [1024, 768] };
}
export function makeAtlases() {
  const out = { tex: [], fronts: [], sides: [] };
  for (let a = 0; a < 2; a++) {
    const P = new Pair(2048, 2048);
    for (let i = 0; i < 4; i++) { const f = FRONTS[a * 4 + i], x = (i % 2) * 1024, y = (i >> 1) * 1024; P.cell(x, y, 1024, 1024, f.wm, f.hm); front(P, f); out.fronts.push({ tex: a, x, y, w: 1024, h: 1024, wm: f.wm, hm: f.hm, kind: f.ground }); }
    P.end(); out.tex.push(P.texture());
  }
  const P = new Pair(2048, 2048);
  const SD = [{ wm: 8, hm: 7, wall: 'mortar', col: '#cdc3b8', seed: 3 }, { wm: 8, hm: 7, wall: 'tin', col: '#7f96a3', seed: 4 }];
  SD.forEach((s, i) => { P.cell(i * 1024, 0, 1024, 1024, s.wm, s.hm); side(P, s); out.sides.push({ tex: 2, x: i * 1024, y: 0, w: 1024, h: 1024, wm: s.wm, hm: s.hm }); });
  props(P); P.end(); out.tex.push(P.texture());
  return out;
}

function props(P) {
  const g = P.a, e = P.e; let r = mulberry(4242);
  const C = (name, x, y, w, h, wm, hm, fn) => { cell(name, x, y + 1024, w, h, wm, hm); P.cell(x, y + 1024, w, h, wm, hm); fn(wm, hm); };
  C('white', 0, 0, 32, 32, 1, 1, () => { g.fillStyle = '#fff'; g.fillRect(0, 0, 1, 1); });
  C('glow', 32, 0, 32, 32, 1, 1, () => { g.fillStyle = '#fff'; g.fillRect(0, 0, 1, 1); e.fillStyle = '#fff'; e.fillRect(0, 0, 1, 1); });
  // 自販機 ×2
  [['vendA', '#d8e2ea', '#2c62b8'], ['vendB', '#e9e4dc', '#c33a30']].forEach(([n, body, acc], i) => C(n, 64 + i * 260, 0, 256, 468, 1.0, 1.83, (W, H) => {
    g.fillStyle = body; g.fillRect(0, 0, W, H); g.fillStyle = acc; g.fillRect(0, 0, W, 0.16); g.fillStyle = '#fff'; g.font = `800 0.09px ${JP}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i ? 'つめた〜い' : 'DRINK', W / 2, 0.085);
    g.fillStyle = '#f8fbff'; g.fillRect(0.06, 0.2, W - 0.12, 0.92); e.fillStyle = '#fff'; e.fillRect(0.06, 0.2, W - 0.12, 0.92);
    for (let row = 0; row < 3; row++) { for (let k = 0; k < 8; k++) { const x = 0.09 + k * (W - 0.18) / 8, y = 0.24 + row * 0.3; g.fillStyle = hsl(r() * 360, 65, 45 + r() * 20); g.fillRect(x, y, 0.075, 0.17); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x + 0.01, y + 0.05, 0.055, 0.04); e.fillStyle = 'rgba(0,0,0,0.45)'; e.fillRect(x, y, 0.075, 0.17); g.fillStyle = k % 3 ? '#3d6fd0' : '#d0473d'; g.fillRect(x + 0.005, y + 0.2, 0.065, 0.035); }
      g.fillStyle = 'rgba(150,160,170,0.8)'; g.fillRect(0.06, 0.24 + row * 0.3 + 0.245, W - 0.12, 0.012); }
    g.fillStyle = '#2a2d34'; g.fillRect(W - 0.26, 1.2, 0.16, 0.24); g.fillStyle = '#7ef0a0'; g.fillRect(W - 0.24, 1.22, 0.12, 0.04); e.fillStyle = '#aaa'; e.fillRect(W - 0.24, 1.22, 0.12, 0.04);
    g.fillStyle = '#1e2026'; g.fillRect(0.12, 1.52, W - 0.24, 0.2); g.fillStyle = 'rgba(0,0,30,0.15)'; g.fillRect(0, H - 0.1, W, 0.1); grunge(g, r, 0, 1.1, W, H - 1.1, { k: 0.15, streaks: 60 });
  }));
  // 袖看板 ×6（内照式）
  (SG ? SG.sleeve : [['理容', '#f4f1ea', '#b5352e'], ['酒', '#27304f', '#f1e0a8'], ['中華そば', '#c7352a', '#fbeeca'], ['喫茶', '#3c2a22', '#f0c98a'], ['薬', '#f2f6f2', '#2f8a56'], ['たばこ', '#f6efe0', '#a3322c']]).forEach(([t, bg, fg], i) =>
    C('sleeve' + i, 600 + i * 132, 0, 128, 384, 0.5, 1.5, (W, H) => { signText(P, t, 0, 0, W, H, { vertical: true, bg, fg, lit: 0.42 }); grunge(g, r, 0, 0, W, H, { k: 0.1, base: false, streaks: 40 }); }));
  C('stripe', 1400, 0, 64, 256, 0.3, 1.2, (W, H) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#e0b63a' : '#24252c'; g.beginPath(); g.moveTo(0, i * 0.2 - 0.2); g.lineTo(W, i * 0.2); g.lineTo(W, i * 0.2 + 0.2); g.lineTo(0, i * 0.2); g.fill(); } grunge(g, r, 0, 0, W, H, { k: 0.1 }); });
  C('poleAd', 1470, 0, 128, 256, 0.45, 0.9, (W, H) => { signText(P, SG ? SG.pole : '山根医院', 0, 0, W, H, { vertical: true, bg: '#f2efe6', fg: '#b3352c' }); g.fillStyle = '#2c4a8c'; g.fillRect(0, H - 0.14, W, 0.14); });
  // (B) の立体に被せる無地の壁（色は頂点色で付ける。ここは塗りむら・雨染み・裾の汚れだけ）
  C('wallPlain', 1616, 0, 430, 508, 8, 6.4, (W, H) => { g.fillStyle = '#e9e6e2'; g.fillRect(0, 0, W, H); grunge(g, r, 0, 0, W, H, { k: 1.6, streaks: 70, strokes: 1400 }); for (let i = 0; i < 24; i++) drip(g, r, r() * W, 2.4 + r() * 2, 0.5 + r() * 1.4, 0.04 + r() * 0.06, 0.2); });
  // 灯った部屋の中（窓の奥。位置で切り取って使う）
  C('room', 1400, 262, 210, 246, 3.6, 3.0, (W, H) => { const gg = g.createLinearGradient(0, 0, 0, H); gg.addColorStop(0, '#ffe6ae'); gg.addColorStop(0.6, '#e9a860'); gg.addColorStop(1, '#a8683e'); g.fillStyle = gg; g.fillRect(0, 0, W, H); e.fillStyle = '#d0d0d0'; e.fillRect(0, 0, W, H);
    for (let k = 0; k < 2; k++) { const ox = k * 1.8; const lg = g.createRadialGradient(ox + 0.9, 0.35, 0, ox + 0.9, 0.35, 1.0); lg.addColorStop(0, 'rgba(255,255,240,1)'); lg.addColorStop(0.12, 'rgba(255,245,200,0.6)'); lg.addColorStop(1, 'rgba(255,230,170,0)'); g.fillStyle = lg; g.fillRect(ox, 0, 1.8, 1.6); e.fillStyle = '#fff'; e.beginPath(); e.arc(ox + 0.9, 0.35, 0.1, 0, 7); e.fill();
      for (let i = 0; i < 3; i++) { const fw = 0.3 + r() * 0.5, fh = 0.6 + r() * 1.3, fx = ox + r() * (1.8 - fw); g.fillStyle = hsl(15 + r() * 25, 40, 20 + r() * 14, 0.85); g.fillRect(fx, H - fh, fw, fh); e.fillStyle = 'rgba(0,0,0,0.6)'; e.fillRect(fx, H - fh, fw, fh); for (let q = 1; q < 5; q++) { g.fillStyle = hsl(r() * 360, 45, 50, 0.8); g.fillRect(fx + 0.03, H - fh + q * fh / 5, fw - 0.06, 0.06); } }
      g.fillStyle = 'rgba(60,36,40,0.5)'; g.fillRect(ox + 1.76, 0, 0.08, H); } });
  // ブロック塀・瓦・トタン・日よけ・コンクリート柱・砂利と線路・踏切の板
  C('block', 0, 480, 1024, 192, 8, 1.5, (W, H) => { wallPattern(g, r, 'block', 0, 0, W, H, '#a9a6a8'); grunge(g, r, 0, 0, W, H, { k: 0.8, streaks: 60 }); g.fillStyle = '#c4c1c0'; g.fillRect(0, 0, W, 0.06); for (let x = 1; x < W; x += 2) for (const y of [0.3]) { g.fillStyle = 'rgba(20,20,40,0.7)'; for (let k = 0; k < 3; k++) g.fillRect(x + k * 0.1, y, 0.06, 0.12); }
    for (let i = 0; i < 200; i++) { g.fillStyle = hsl(90 + r() * 40, 30, 20 + r() * 15, 0.7); g.beginPath(); g.arc(r() * W, H - r() * r() * 0.3, 0.02 + r() * 0.03, 0, 7); g.fill(); } });
  C('roof', 1024, 520, 512, 256, 4, 2, (W, H) => { g.fillStyle = '#39415a'; g.fillRect(0, 0, W, H); for (let y = 0, j = 0; y < H; y += 0.2, j++) { for (let x = -(j % 2) * 0.13; x < W; x += 0.26) { const v = r(); g.fillStyle = `rgba(${v < 0.5 ? '255,230,220' : '10,10,40'},${Math.abs(v - 0.5) * 0.3})`; g.fillRect(x, y, 0.25, 0.19); g.fillStyle = 'rgba(255,240,230,0.20)'; g.fillRect(x + 0.02, y + 0.01, 0.2, 0.02); } g.fillStyle = 'rgba(8,8,26,0.5)'; g.fillRect(0, y + 0.17, W, 0.03); } grunge(g, r, 0, 0, W, H, { k: 0.3, base: false }); });
  C('awning', 1540, 520, 256, 128, 2, 1, (W, H) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#e9e2d0' : '#3f7a66'; g.fillRect(i * W / 8, 0, W / 8, H); } grunge(g, r, 0, 0, W, H, { k: 0.2, streaks: 80, base: false }); g.fillStyle = 'rgba(10,10,40,0.3)'; g.fillRect(0, H - 0.08, W, 0.08); });
  C('pole', 1800, 520, 64, 256, 0.5, 2, (W, H) => { g.fillStyle = '#9a9794'; g.fillRect(0, 0, W, H); grunge(g, r, 0, 0, W, H, { k: 0.3, streaks: 30, base: false }); for (let y = 0.2; y < H; y += 0.5) { g.fillStyle = 'rgba(40,40,50,0.35)'; g.fillRect(0, y, W, 0.012); } });
  C('track', 0, 680, 512, 256, 3, 1.5, (W, H) => { g.fillStyle = '#5d5550'; g.fillRect(0, 0, W, H); { const q = mulberry(7607); for (let i = 0; i < 5200; i++) { g.fillStyle = hsl(15 + r() * 25, 12 + r() * 14, 22 + r() * 30); const s = 0.015 + r() * 0.03, x = r() * W, y = r() * H, a = 0.6 + r() * 0.6; if (KAS) { g.beginPath(); g.ellipse(x + s / 2, y + s * a / 2, s * (0.5 + q() * 0.2), s * a * (0.5 + q() * 0.2), q() * 3.14, 0, 7); g.fill(); } else g.fillRect(x, y, s, s * a); } }   /* 砂利（B-28b）：四角は寄りで色の四角のモザイクに見えた（踏切は主人公の真下を通る）→ 丸みのある石。乱数の使い方は前と同じ */
    for (let x = 0.2; x < W; x += 0.6) { g.fillStyle = '#4a3e36'; g.fillRect(x, 0.05, 0.22, H - 0.1); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x + 0.2, 0.05, 0.03, H - 0.1); }
    for (const y of [0.2, 1.27]) { g.fillStyle = '#3a2f2c'; g.fillRect(0, y - 0.02, W, 0.1); g.fillStyle = '#c9b9b0'; g.fillRect(0, y, W, 0.035); e.fillStyle = '#333'; e.fillRect(0, y, W, 0.035); } });
  C('plank', 520, 680, 256, 256, 2, 2, (W, H) => { g.fillStyle = '#6a625c'; g.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 0.25) { g.fillStyle = 'rgba(10,10,20,0.5)'; g.fillRect(0, y, W, 0.02); } grunge(g, r, 0, 0, W, H, { k: 0.5, base: false }); for (const y of [0.3, 1.7]) { g.fillStyle = '#b9ada6'; g.fillRect(0, y, W, 0.05); } });
  // 標識：止まるな／30／踏切注意／クロスバック／電柱広告／カーブミラー
  C('sgStop', 780, 680, 128, 128, 0.6, 0.6, (W) => { g.fillStyle = '#2f4f9c'; g.beginPath(); g.arc(W / 2, W / 2, W * 0.48, 0, 7); g.fill(); g.strokeStyle = '#eef0f4'; g.lineWidth = 0.03; g.beginPath(); g.arc(W / 2, W / 2, W * 0.42, 0, 7); g.stroke(); g.fillStyle = '#f2f4f8'; g.font = `800 0.12px ${JP}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('止まるな', W / 2, W / 2 - 0.02); g.font = `800 0.06px ${JP}`; g.fillText('KEEP MOVING', W / 2, W / 2 + 0.11); });
  C('sg30', 912, 680, 128, 128, 0.6, 0.6, (W) => { g.fillStyle = '#f1f1ee'; g.beginPath(); g.arc(W / 2, W / 2, W * 0.48, 0, 7); g.fill(); g.strokeStyle = '#c23a30'; g.lineWidth = 0.07; g.beginPath(); g.arc(W / 2, W / 2, W * 0.42, 0, 7); g.stroke(); g.fillStyle = '#2b3f8a'; g.font = `800 0.3px ${JP}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('30', W / 2, W / 2 + 0.02); });
  C('lampR', 1504, 780, 64, 64, 1, 1, (W) => { g.fillStyle = '#16161c'; g.fillRect(0, 0, 1, 1); g.fillStyle = '#ff3a26'; g.beginPath(); g.arc(0.5, 0.5, 0.4, 0, 7); g.fill(); e.fillStyle = '#fff'; e.beginPath(); e.arc(0.5, 0.5, 0.38, 0, 7); e.fill(); });
  C('lampOff', 1572, 780, 64, 64, 1, 1, () => { g.fillStyle = '#16161c'; g.fillRect(0, 0, 1, 1); g.fillStyle = '#5a1c18'; g.beginPath(); g.arc(0.5, 0.5, 0.4, 0, 7); g.fill(); });
  C('acFront', 1640, 780, 128, 96, 0.8, 0.6, () => { g.fillStyle = '#cfcdc6'; g.fillRect(0, 0, 0.8, 0.6); acUnit(g, r, 0.01, 0.02, 1); });
  C('shopSign', 1044, 660, 512, 112, 3.2, 0.7, (W, H) => { signText(P, '純喫茶 かたわれ', 0, 0, W, H, { bg: '#3c2a22', fg: '#f0c98a', lit: 0.45 }); });
}

// 路面（繰り返し）。alpha＝濡れ（水たまり）
// かすれ（docs/121 B-28）：塗料の欠けを、軸に揃った角の立った四角でなく、粒（小さな楕円）・走る向きの擦れ（丸い端の細い線）・不定形の欠け（ゆがんだ多角形）で描く。
//   四角の並びは、寄りで「拡大した低解像の絵」のモザイクに見えた（S2 の路側の白線・止まれ）。?kasure=0 で前。
//   元の乱数は前と同じ回数だけ進め（後に続く絵を変えない）、形は別の乱数 q で決める。fill＝塗る色の関数（a＝濃さ）
export const KAS = (() => { try { return new URLSearchParams(location.search).get('kasure') !== '0'; } catch (e) { return true; } })();
export function kasure(g, q, x0, y0, w, h, n, fill, sz = 1) {
  for (let i = 0; i < n.grain; i++) { const rx = (0.004 + q() * 0.011) * sz; g.fillStyle = fill(0.25 + q() * 0.5); g.beginPath(); g.ellipse(x0 + q() * w, y0 + q() * h, rx, rx * (1 + q() * 1.8), (q() - 0.5) * 0.8, 0, 7); g.fill(); }
  g.lineCap = 'round'; for (let i = 0; i < n.streak; i++) { const x = x0 + q() * w, y = y0 + q() * h, L = (0.08 + q() * 0.5) * sz; g.strokeStyle = fill(0.12 + q() * 0.25); g.lineWidth = (0.004 + q() * 0.014) * sz; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (q() - 0.5) * 0.02 * sz, y + L * 0.5, x + (q() - 0.5) * 0.03 * sz, y + L); g.stroke(); } g.lineCap = 'butt';
  for (let i = 0; i < n.chip; i++) { const cx = x0 + q() * w, cy = y0 + q() * h, R = (0.01 + q() * 0.028) * sz, k = 5 + Math.floor(q() * 4), a0 = q() * 6.283; g.fillStyle = fill(0.5 + q() * 0.4); g.beginPath();
    for (let j = 0; j < k; j++) { const a = a0 + j / k * 6.283, rr = R * (0.45 + q() * 0.75); g[j ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * (1.2 + 0.6 * q())); } g.closePath(); g.fill(); } }
export function makeRoad() {
  const W = 1024, H = 2048, c = canvas(W, H), g = c.getContext('2d'), ec = canvas(W, H), e = ec.getContext('2d'), r = mulberry(99);
  const wm = 6.4, hm = 12.8, s = W / wm; g.scale(s, s); e.scale(s, s);
  e.fillStyle = '#000'; e.fillRect(0, 0, wm, hm);
  g.fillStyle = '#4a4b58'; g.fillRect(0, 0, wm, hm);
  const wrapY = (fn) => { for (const o of [-hm, 0, hm]) { g.save(); g.translate(0, o); e.save(); e.translate(0, o); fn(); g.restore(); e.restore(); } };
  for (let i = 0; i < 9; i++) { const x = 0.6 + r() * 4.6, y = r() * hm, w = 0.6 + r() * 2.2, h = 0.8 + r() * 3; const d = r() < 0.5; wrapY(() => { g.fillStyle = d ? 'rgba(30,30,44,0.35)' : 'rgba(120,118,128,0.22)'; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(20,20,30,0.4)'; g.lineWidth = 0.02; g.strokeRect(x, y, w, h); }); }   // 補修の継ぎ
  for (let i = 0; i < 26000; i++) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(200,195,205,${0.05 + r() * 0.16})` : `rgba(14,14,26,${0.08 + r() * 0.2})`; const sz = 0.008 + r() * 0.03, x = r() * wm, y = r() * hm; if (KAS) { const k = (i * 0.6180339) % 1; g.beginPath(); g.ellipse(x + sz / 2, y + sz / 2, sz * (0.38 + 0.3 * k), sz * (0.62 - 0.3 * k), k * 3.14, 0, 7); g.fill(); } else g.fillRect(x, y, sz, sz); }   /* 骨材の粒（B-28）：正方形は寄りで四角の点の並びに見えた → 向きと縦横の違う小さな楕円。乱数の使い方は前と同じ */   // 骨材の粒
  for (let i = 0; i < 60; i++) { const cx = r() * wm, cy = r() * hm, rad = 0.4 + r() * 1.6, d = r() < 0.6; wrapY(() => { const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rad); const col = d ? '20,20,40' : '150,140,150'; gr.addColorStop(0, `rgba(${col},${0.08 + r() * 0.1})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2); }); }
  // ひび（docs/121 A-5 §9）：旧は同じ太さの折れ線が規則正しく折れて、拡大すると「稲妻の記号」に見えた。向きを少しずつ変えながら進み、太さが途中で変わって先へ細り、
  //   ときどき鋭く折れ、枝が 1〜2 本出る形にした。場所（始点）と本数は前のまま。後に続く絵が変わらないよう、元の乱数は前と同じ回数だけ進め、形は別の乱数で決める
  for (let i = 0; i < 14; i++) { const x0 = r() * wm, y0 = r() * hm; for (let k = 0; k < 28; k++) r();
    const q = mulberry(4241 + i * 131); g.strokeStyle = 'rgba(12,12,22,0.55)'; g.lineCap = 'round';
    const run = (x, y, a, n, w0) => { const br = []; for (let k = 0; k < n; k++) { const t = k / n; a += (q() - 0.5) * 0.7 + (q() < 0.16 ? (q() - 0.5) * 1.9 : 0); const len = 0.05 + q() * 0.17, nx = x + Math.cos(a) * len, ny = y + Math.sin(a) * len;
        g.lineWidth = w0 * (1 - 0.75 * t) * (0.55 + 0.9 * q()); g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); if (q() < 0.13 && k > 1 && k < n - 2) br.push([nx, ny, a + (q() < 0.5 ? -1 : 1) * (0.5 + q() * 0.7)]); x = nx; y = ny; } return br; };
    const brs = run(x0, y0, Math.PI * (0.2 + 0.6 * q()), 11 + Math.floor(q() * 8), 0.017); for (const [bx, by, ba] of brs.slice(0, 2)) run(bx, by, ba, 3 + Math.floor(q() * 4), 0.009); }
  g.lineCap = 'butt';
  // タイヤの跡（縦の帯）
  for (const x of [1.9, 2.5, 3.9, 4.5]) { const gr = g.createLinearGradient(x - 0.3, 0, x + 0.3, 0); gr.addColorStop(0, 'rgba(20,20,34,0)'); gr.addColorStop(0.5, 'rgba(20,20,34,0.16)'); gr.addColorStop(1, 'rgba(20,20,34,0)'); g.fillStyle = gr; g.fillRect(x - 0.3, 0, 0.6, hm); }
  // 路側の白線（かすれ）
  for (const x of [0.78, wm - 0.90]) { g.fillStyle = '#d8d5cf'; g.fillRect(x, 0, 0.12, hm); if (KAS) { for (let i = 0; i < 3500; i++) r(); kasure(g, mulberry(7301 + Math.round(x * 100)), x, 0, 0.12, hm, { grain: 900, streak: 70, chip: 60 }, (a) => `rgba(74,75,88,${a})`); } else for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(74,75,88,${0.3 + r() * 0.6})`; g.fillRect(x + r() * 0.12, r() * hm, 0.01 + r() * 0.04, 0.02 + r() * 0.2); } }
  // 側溝の蓋
  for (const x of [0, wm - 0.52]) { for (let y = 0; y < hm; y += 0.6) { g.fillStyle = hsl(240, 5, 58 + r() * 10); g.fillRect(x + 0.02, y + 0.01, 0.5, 0.58); g.fillStyle = 'rgba(15,15,25,0.8)'; g.fillRect(x + 0.2, y + 0.05, 0.14, 0.035); g.fillRect(x + 0.2, y + 0.5, 0.14, 0.035); if (r() < 0.12) { g.fillStyle = '#34363e'; g.fillRect(x + 0.04, y + 0.04, 0.46, 0.52); for (let k = 0; k < 9; k++) { g.fillStyle = '#7d8088'; g.fillRect(x + 0.06 + k * 0.05, y + 0.05, 0.02, 0.5); } } }
    const gr = g.createLinearGradient(x, 0, x + 0.52, 0); gr.addColorStop(x ? 0 : 1, 'rgba(20,20,30,0.3)'); gr.addColorStop(x ? 1 : 0, 'rgba(20,20,30,0)'); g.fillStyle = gr; g.fillRect(x, 0, 0.52, hm);
    for (let i = 0; i < 260; i++) { g.fillStyle = hsl(80 + r() * 50, 30, 18 + r() * 16, 0.8); const xx = x + (x ? 0 : 0.5) + (r() - 0.5) * 0.08; g.beginPath(); g.ellipse(xx, r() * hm, 0.012 + r() * 0.02, 0.02 + r() * 0.04, r() * 3, 0, 7); g.fill(); } }   // 継ぎ目の草
  // 水たまり（濡れ）：不定形。alpha に入れる
  for (let i = 0; i < 5; i++) { const cx = (r() < 0.5 ? 0.75 + r() * 0.9 : 4.7 + r() * 0.9), cy = r() * hm, n = 2 + (r() * 3 | 0); wrapY(() => { for (let k = 0; k < n; k++) { const px = cx + (r() - 0.5) * 0.5, py = cy + (r() - 0.5) * 1.6, rx = 0.12 + r() * 0.28, ry = 0.3 + r() * 0.8; const gr = e.createRadialGradient(px, py, 0, px, py, 1); e.save(); e.translate(px, py); e.scale(rx, ry); const g2 = e.createRadialGradient(0, 0, 0, 0, 0, 1); g2.addColorStop(0, '#fff'); g2.addColorStop(0.3, 'rgba(255,255,255,0.85)'); g2.addColorStop(1, 'rgba(255,255,255,0)');   /* 縁はなだらかに：mat.js のノイズが縁を削れる幅を作る（急な縁は貼った楕円に見えた。docs/98） */ e.fillStyle = g2; e.fillRect(-1, -1, 2, 2); e.restore();
      g.save(); g.translate(px, py); g.scale(rx * 1.25, ry * 1.15); const g3 = g.createRadialGradient(0, 0, 0, 0, 0, 1); g3.addColorStop(0, 'rgba(22,22,38,0.5)'); g3.addColorStop(1, 'rgba(22,22,38,0)'); g.fillStyle = g3; g.fillRect(-1, -1, 2, 2); g.restore(); } }); }
  const A = g.getImageData(0, 0, W, H).data, E = e.getImageData(0, 0, W, H).data; for (let i = 0; i < A.length; i += 4) A[i + 3] = E[i];
  const t = new THREE.DataTexture(new Uint8Array(A.buffer), W, H, THREE.RGBAFormat, THREE.UnsignedByteType); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 16; t.needsUpdate = true; t.userData.bytes = W * H * 4 * 1.333;
  return { tex: t, wm, hm };
}

// 細部の繰り返し（R＝細かい筆むら、G＝大きなむら）
export function makeDetail() {
  const N = 256, c = canvas(N, N), g = c.getContext('2d'), r = mulberry(7); g.fillStyle = 'rgb(128,128,0)'; g.fillRect(0, 0, N, N);
  const d = g.getImageData(0, 0, N, N), a = d.data, f = new Float32Array(N * N), f2 = new Float32Array(N * N);
  // 箱のぼかし（横→縦を it 回、端は回り込む）。docs/127 §8.33：足す順と型は前のまま、回り込みの添え字（%）を先に表にする＝画素はビット単位で同じ、起動で約 4 割速い
  const blur = (src, rad, it) => { const d = 2 * rad + 1, wr = new Int32Array(N + 2 * rad); for (let i = 0; i < wr.length; i++) wr[i] = (i - rad + N) % N; let s = src;
    for (let k = 0; k < it; k++) { const o = new Float32Array(N * N); for (let y = 0; y < N; y++) { const b = y * N; for (let x = 0; x < N; x++) { let v = 0; for (let j = 0; j < d; j++) v += s[b + wr[x + j]]; o[b + x] = v / d; } }
      const o2 = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (let j = 0; j < d; j++) v += o[wr[y + j] * N + x]; o2[y * N + x] = v / d; } s = o2; } return s; };
  for (let i = 0; i < N * N; i++) { f[i] = r(); f2[i] = r(); }
  const b1 = blur(f, 1, 1), b2 = blur(f2, 9, 2); let mn = 1, mx = 0; for (const v of b2) { mn = Math.min(mn, v); mx = Math.max(mx, v); }
  for (let i = 0; i < N * N; i++) { a[i * 4] = Math.max(0, Math.min(255, (0.5 + (b1[i] - 0.5) * 1.6 + (f[i] - 0.5) * 0.25) * 255)); a[i * 4 + 1] = (b2[i] - mn) / (mx - mn) * 255; a[i * 4 + 2] = 0; a[i * 4 + 3] = 255; }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.userData.bytes = N * N * 4 * 1.333; return t;
}

// 植木・自転車などの「抜き」の板（本物の alpha）
export const FCELL = {};
export function makeFoliage() {
  const W = 1024, H = 1024, c = canvas(W, H), g = c.getContext('2d'), r = mulberry(31);
  const C = (name, x, y, w, h, wm, hm, fn) => { FCELL[name] = { x, y, w, h, wm, hm }; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.setTransform(w / wm, 0, 0, h / hm, x, y); fn(wm, hm); g.restore(); g.setTransform(1, 0, 0, 1, 0, 0); };
  const leaves = (cx, cy, rx, ry, n, hue, o = {}) => { for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()); const x = cx + Math.cos(a) * d * rx, y = cy + Math.sin(a) * d * ry; const up = 1 - (y - (cy - ry)) / (2 * ry); const L = 12 + up * 20 + r() * 12;
      g.fillStyle = hsl(hue + 22 + r() * 36 - up * 26, 30 + r() * 22, L); g.beginPath(); g.ellipse(x, y, (o.s ?? 0.06) * (0.6 + r()), (o.s ?? 0.06) * (0.35 + r() * 0.4), r() * 3.14, 0, 7); g.fill(); } };
  C('tree', 0, 0, 512, 512, 5, 5, (W, H) => { g.strokeStyle = '#3a2c28'; g.lineCap = 'round'; const br = (x, y, a, l, w, d) => { const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); if (d > 0) { br(x2, y2, a - 0.3 - r() * 0.4, l * 0.72, w * 0.65, d - 1); br(x2, y2, a + 0.3 + r() * 0.4, l * 0.72, w * 0.65, d - 1); } }; br(W / 2, H, -Math.PI / 2, 1.3, 0.2, 4);
    for (let k = 0; k < 16; k++) leaves(W / 2 + (r() - 0.5) * 3.0, 1.9 + (r() - 0.5) * 2.2, 0.6 + r() * 0.5, 0.45 + r() * 0.4, 900, 105, { s: 0.035 }); });
  C('hedge', 512, 0, 512, 160, 4, 1.25, (W, H) => { for (let k = 0; k < 14; k++) leaves(0.3 + k * 0.26 + r() * 0.2, 0.72 + r() * 0.12, 0.42, 0.50, 620, 110 + (r() < 0.2 ? -40 : 0), { s: 0.028 }); g.fillStyle = hsl(110, 30, 14); g.fillRect(0.15, H - 0.12, W - 0.3, 0.12); for (let i = 0; i < 40; i++) { g.fillStyle = hsl(330 + r() * 40, 60, 70); g.beginPath(); g.arc(0.2 + r() * (W - 0.4), 0.3 + r() * 0.7, 0.025, 0, 7); g.fill(); } });
  C('pots', 512, 170, 512, 256, 3, 1.5, (W, H) => { for (let k = 0; k < 5; k++) { const x = 0.3 + k * 0.6, pw = 0.16 + r() * 0.08, ph = 0.22 + r() * 0.12; g.fillStyle = hsl(14 + r() * 14, 40 + r() * 20, 34 + r() * 16); g.beginPath(); g.moveTo(x - pw, H - ph); g.lineTo(x + pw, H - ph); g.lineTo(x + pw * 0.75, H); g.lineTo(x - pw * 0.75, H); g.fill(); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x - pw, H - ph, pw * 2, 0.03);
      const hh = 0.35 + r() * 0.6; if (k % 2) { g.strokeStyle = hsl(100, 35, 22); g.lineWidth = 0.02; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(x, H - ph); g.quadraticCurveTo(x + (r() - 0.5) * 0.3, H - ph - hh * 0.6, x + (r() - 0.5) * 0.7, H - ph - hh * (0.5 + r() * 0.5)); g.stroke(); } } leaves(x, H - ph - hh * 0.55, 0.22 + r() * 0.1, hh * 0.5, 420, 95 + r() * 40, { s: 0.022 });
      if (r() < 0.6) for (let i = 0; i < 9; i++) { g.fillStyle = hsl([350, 40, 280, 20][k % 4] + r() * 20, 70, 68); g.beginPath(); g.arc(x + (r() - 0.5) * 0.4, H - ph - hh * (0.3 + r() * 0.6), 0.03, 0, 7); g.fill(); } } });
  C('bike', 512, 440, 400, 256, 1.8, 1.15, (W, H) => { g.strokeStyle = '#2a2d38'; g.lineWidth = 0.035; for (const x of [0.36, 1.42]) { g.beginPath(); g.arc(x, H - 0.34, 0.32, 0, 7); g.stroke(); g.lineWidth = 0.008; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(x, H - 0.34); g.lineTo(x + Math.cos(i * 0.5236) * 0.32, H - 0.34 + Math.sin(i * 0.5236) * 0.32); g.stroke(); } g.lineWidth = 0.035; }
    g.strokeStyle = '#7a8fa6'; g.lineWidth = 0.04; g.beginPath(); g.moveTo(0.36, H - 0.34); g.lineTo(0.72, H - 0.78); g.lineTo(1.28, H - 0.8); g.lineTo(1.42, H - 0.34); g.moveTo(0.72, H - 0.78); g.lineTo(0.86, H - 0.34); g.lineTo(0.36, H - 0.34); g.moveTo(0.86, H - 0.34); g.lineTo(1.28, H - 0.8); g.lineTo(1.24, H - 1.0); g.stroke();
    g.fillStyle = '#23252c'; g.fillRect(0.6, H - 0.86, 0.26, 0.06); g.strokeStyle = '#23252c'; g.beginPath(); g.moveTo(1.12, H - 1.02); g.lineTo(1.36, H - 0.98); g.stroke(); g.strokeStyle = '#8a8f98'; g.lineWidth = 0.02; g.strokeRect(1.3, H - 0.95, 0.3, 0.24); for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(1.3 + i * 0.06, H - 0.95); g.lineTo(1.3 + i * 0.06, H - 0.71); g.stroke(); } });
  C('weeds', 0, 520, 512, 128, 4, 1, (W, H) => { for (let i = 0; i < 520; i++) { const x = r() * W, hh = 0.1 + r() * r() * 0.8; g.strokeStyle = hsl(80 + r() * 50, 30 + r() * 25, 16 + r() * 26); g.lineWidth = 0.012 + r() * 0.016; g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x + (r() - 0.5) * 0.1, H - hh * 0.6, x + (r() - 0.5) * 0.35, H - hh); g.stroke(); } });
  C('fence', 0, 660, 512, 256, 4, 2, (W, H) => { g.strokeStyle = 'rgba(120,130,140,0.9)'; g.lineWidth = 0.014; for (let i = -20; i < 40; i++) { g.beginPath(); g.moveTo(i * 0.14, 0); g.lineTo(i * 0.14 + H, H); g.stroke(); g.beginPath(); g.moveTo(i * 0.14, 0); g.lineTo(i * 0.14 - H, H); g.stroke(); } g.strokeStyle = '#8a9098'; g.lineWidth = 0.06; g.strokeRect(0.03, 0.03, W - 0.06, H - 0.03); g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke(); });
  C('tomare', 520, 700, 160, 320, 1.6, 3.2, (W, H) => { g.fillStyle = '#e4e0d6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 1.0px ${JP}`; ['止', 'ま', 'れ'].forEach((ch, k) => { g.save(); g.translate(W / 2, 0.55 + k * 1.05); g.scale(1.25, 1.0); g.fillText(ch, 0, 0); g.restore(); }); g.globalCompositeOperation = 'destination-out'; if (KAS) { for (let i = 0; i < 7000; i++) r(); kasure(g, mulberry(7411), 0, 0, W, H, { grain: 700, streak: 60, chip: 90 }, (a) => `rgba(0,0,0,${a})`, 1.4); } else for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(0,0,0,${0.3 + r() * 0.7})`; g.fillRect(r() * W, r() * H, 0.02 + r() * 0.12, 0.01 + r() * 0.04); } g.globalCompositeOperation = 'source-over'; });
  C('manhole', 690, 700, 128, 128, 0.7, 0.7, (W) => { g.fillStyle = '#5a5556'; g.beginPath(); g.arc(W / 2, W / 2, W * 0.48, 0, 7); g.fill(); g.strokeStyle = '#2c2a30'; g.lineWidth = 0.014; for (let i = 1; i < 6; i++) { g.beginPath(); g.arc(W / 2, W / 2, W * 0.48 * i / 6, 0, 7); g.stroke(); } for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(W / 2, W / 2); g.lineTo(W / 2 + Math.cos(i * 0.5236) * W * 0.48, W / 2 + Math.sin(i * 0.5236) * W * 0.48); g.stroke(); } });
  C('xbuck', 830, 700, 192, 192, 1.2, 1.2, (W) => { for (const s of [1, -1]) { g.save(); g.translate(W / 2, W / 2); g.rotate(s * 0.62); for (let i = -4; i < 4; i++) { g.fillStyle = (i + 8) % 2 ? '#e2b83a' : '#22232a'; g.fillRect(i * 0.15, -0.075, 0.15, 0.15); } g.restore(); } });
  C('zebra', 690, 840, 128, 64, 2, 1, (W, H) => { g.fillStyle = '#dedad0'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out'; if (KAS) { for (let i = 0; i < 2500; i++) r(); kasure(g, mulberry(7523), 0, 0, W, H, { grain: 260, streak: 30, chip: 40 }, (a) => `rgba(0,0,0,${a})`, 1.6); } else for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(0,0,0,${0.3 + r() * 0.7})`; g.fillRect(r() * W, r() * H, 0.02 + r() * 0.2, 0.01 + r() * 0.03); } g.globalCompositeOperation = 'source-over'; });
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.bytes = W * H * 4 * 1.333; return t;
}

// (C) 遠景の描いた板：4段（上から 中景の屋根並み／低層とマンション／高層の街／遠い山と街の霞）。逆光の陰と縁の光、窓の灯りを描き込む
export const BOARD_ROWS = [{ rep: 2, rot: 0.0, R: 215, H: 56, yb: -1, gw: 0.045, gmax: 62 }, { rep: 1, rot: 0.31, R: 430, H: 130, yb: -2, gw: 0.028, gmax: 56 }, { rep: 1, rot: 0.57, R: 900, H: 300, yb: -6, gw: 0.024, gmax: 54 }, { rep: 2, rot: 0.13, R: 2600, H: 420, yb: -30, gw: 0.02, gmax: 100 }];
export function makeBoards(sunU = 0.486) {
  const W = 4096, H = 1024, c = canvas(W, H), g = c.getContext('2d'), r = mulberry(555);
  let cur = BOARD_ROWS[0];
  // 太陽の方角では輪郭を低くする（道の先に日が落ちる構図を守る）
  const cap = (x, h) => { let best = 9; for (let k = 0; k < cur.rep; k++) { const gc = ((sunU * cur.rep + cur.rot) % 1 + k) / cur.rep * 0 + (((sunU + k / cur.rep) * cur.rep + cur.rot) % 1); let d = Math.abs(x / W - gc); d = Math.min(d, 1 - d); best = Math.min(best, d / (cur.gw * cur.rep)); } return best < 1 ? Math.min(h, cur.gmax * (0.55 + 0.45 * best * best) * (0.7 + 0.3 * r())) : best < 1.6 ? Math.min(h, cur.gmax * 1.5) : h; };
  const row = (i, fn) => { cur = BOARD_ROWS[i]; g.save(); g.translate(0, i * 256); g.beginPath(); g.rect(0, 0, W, 256); g.clip(); fn(); g.restore(); };
  const bld = (x, w, h, base, o = {}) => {   // 逆光の建物：体は青紫、右（太陽側）の縁と屋上が桃〜金、窓の灯り
    h = cap(x + w / 2, h); const y = 256 - h, hue = 228 + r() * 26, L = base + r() * 6; const gr = g.createLinearGradient(0, y, 0, 256); gr.addColorStop(0, hsl(hue, 30, L + 5)); gr.addColorStop(1, hsl(hue - 8, 26, L - 2)); g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.fillStyle = hsl(hue + 8, 30, L - 6); g.fillRect(x, y, w * (0.25 + r() * 0.2), h);   // 陰の面
    g.fillStyle = `rgba(255,170,130,${o.rim ?? 0.75})`; g.fillRect(x + w - 1.5, y, 1.5, h); g.fillStyle = `rgba(255,205,160,${o.rim ?? 0.75})`; g.fillRect(x, y, w, 1.2);
    const ww = o.ww ?? 3, wh = o.wh ?? 2, gx = ww + (o.gx ?? 2), gy = wh + (o.gy ?? 3);
    for (let yy = y + 4; yy < 252; yy += gy) for (let xx = x + 2; xx < x + w - ww - 1; xx += gx) { const v = r(); if (v < (o.lit ?? 0.22)) { g.fillStyle = v < 0.03 ? '#fff6e0' : hsl(34 + r() * 14, 100, 78 + r() * 14); g.fillRect(xx, yy, ww, wh); } else if (v < 0.6) { g.fillStyle = hsl(hue - 10, 28, L - 8 + r() * 5); g.fillRect(xx, yy, ww, wh); } else if (v > 0.93) { g.fillStyle = 'rgba(255,150,130,0.55)'; g.fillRect(xx, yy, ww, wh); } }
    if (o.top && h > 70 && r() < 0.6) { const tw = w * (0.2 + r() * 0.3), tx = x + r() * (w - tw); g.fillStyle = hsl(hue, 28, L - 3); g.fillRect(tx, y - 3 - r() * 5, tw, 9); if (r() < 0.5) { g.fillRect(tx + tw / 2, y - 16 - r() * 14, 1.2, 20); g.fillStyle = '#ff4030'; g.fillRect(tx + tw / 2 - 0.6, y - 18 - r() * 12, 2.4, 2.4); } }
  };
  // 0：中景（距離 約170m）。屋根・電柱・木・ベランダ。1px ≒ 0.25m 相当
  row(0, () => { for (let x = -20; x < W;) { const w = 50 + r() * 70, h = cap(x + 40, 46 + r() * 60); const tree = r() < 0.2;
      if (tree) { for (let k = 0; k < 420; k++) { const a = r() * 6.28, d = Math.sqrt(r()); g.fillStyle = hsl(150 + r() * 80, 26 + r() * 14, 12 + r() * 16 + (Math.sin(a) < -0.3 ? 12 : 0)); g.beginPath(); g.ellipse(x + w / 2 + Math.cos(a) * d * w * 0.5, 256 - h * 0.6 + Math.sin(a) * d * h * 0.5, 3 + r() * 3, 2 + r() * 2, r() * 3, 0, 7); g.fill(); } g.fillStyle = hsl(240, 20, 14); g.fillRect(x + w / 2 - 2, 256 - h * 0.35, 4, h * 0.35); }
      else { bld(x, w, h, 20, { ww: 9, wh: 7, gx: 8, gy: 12, lit: 0.26, rim: 0.85 }); const y = 256 - h; if (r() < 0.6) { g.fillStyle = hsl(232, 26, 17); g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x + w / 2, y - 14 - r() * 10); g.lineTo(x + w + 4, y); g.fill(); g.strokeStyle = 'rgba(255,190,150,0.85)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + w / 2, y - 14); g.lineTo(x + w + 4, y); g.stroke(); } else { g.fillStyle = hsl(236, 24, 22); g.fillRect(x + w * 0.2, y - 9, 12, 9); g.strokeStyle = hsl(236, 22, 24); g.lineWidth = 1; g.beginPath(); g.moveTo(x + w * 0.7, y); g.lineTo(x + w * 0.7, y - 22); g.moveTo(x + w * 0.7 - 6, y - 18); g.lineTo(x + w * 0.7 + 6, y - 18); g.moveTo(x + w * 0.7 - 4, y - 13); g.lineTo(x + w * 0.7 + 4, y - 13); g.stroke(); } }
      x += w * (0.75 + r() * 0.4); }
    for (let x = 30; x < W; x += 150 + r() * 60) { g.fillStyle = hsl(240, 18, 16); g.fillRect(x, 256 - 46, 2, 46); g.fillRect(x - 6, 256 - 44, 14, 1.4); g.fillRect(x - 4, 256 - 40, 10, 1.2); g.fillStyle = 'rgba(255,190,150,0.8)'; g.fillRect(x + 2, 256 - 46, 0.7, 46); } });
  row(1, () => { for (let x = -10; x < W;) { const w = 26 + r() * 60, h = 50 + r() * 110 * r(); bld(x, w, h, 26, { ww: 3.2, wh: 2.2, gx: 2.4, gy: 3.6, lit: 0.2, top: true }); x += w * (0.7 + r() * 0.5); }
    for (let k = 0; k < 5; k++) { const x = r() * W, h = cap(x, 150 + r() * 40); g.strokeStyle = hsl(236, 20, 24); g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - 9, 256); g.lineTo(x, 256 - h); g.lineTo(x + 9, 256); g.stroke(); for (let y = 256 - h + 10; y < 256; y += 12) { g.beginPath(); g.moveTo(x - (y - 256 + h) * 9 / h, y); g.lineTo(x + (y - 256 + h) * 9 / h, y); g.stroke(); } } });   // 鉄塔
  row(2, () => { for (let x = -10; x < W;) { const h0 = r() < 0.28 ? 120 + r() * 120 : 30 + r() * 70, hc = cap(x + 15, h0), tall = h0 > 110 && hc === h0, w = tall ? 20 + r() * 26 : 16 + r() * 40, h = hc; bld(x, w, h, 34, { ww: 1.5, wh: 1.2, gx: 1.3, gy: 2.0, lit: 0.17, top: tall, rim: 0.6 }); if (tall && r() < 0.4) { const y = 256 - h; g.fillStyle = hsl(232, 28, 36); g.fillRect(x + w * 0.2, y - 16, w * 0.6, 16); g.fillRect(x + w * 0.38, y - 30, w * 0.24, 14); g.fillRect(x + w * 0.48, y - 48, 1.4, 18); g.fillStyle = '#ff4030'; g.fillRect(x + w * 0.48 - 0.6, y - 50, 2.6, 2.6); } x += w * (0.6 + r() * 0.7); }
    for (let k = 0; k < 4; k++) { const x = r() * W, y = 256 - cap(x, 150 + r() * 60); g.strokeStyle = hsl(236, 22, 34); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, 256); g.lineTo(x, y); g.moveTo(x - 14, y + 4); g.lineTo(x + 44, y - 8); g.stroke(); g.fillStyle = '#ff4030'; g.fillRect(x + 43, y - 10, 2.4, 2.4); } });   // クレーン
  row(3, () => { g.fillStyle = hsl(236, 30, 44); g.beginPath(); g.moveTo(0, 256); for (let x = 0; x <= W; x += 16) g.lineTo(x, 256 - cap(x, 40 + 50 * (Math.sin(x * 0.0046) * 0.5 + 0.5) * (Math.sin(x * 0.0123 + 1) * 0.3 + 0.7) + r() * 3)); g.lineTo(W, 256); g.fill();
    for (let x = 0; x < W;) { const w = 8 + r() * 16, h = 14 + r() * 40 * r(); g.fillStyle = hsl(234, 26, 40 + r() * 4); g.fillRect(x, 256 - h, w, h); if (r() < 0.3) { g.fillStyle = hsl(36, 100, 84); g.fillRect(x + r() * w, 256 - r() * h, 1.2, 1.2); } x += w * (0.8 + r()); } });
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.premultiplyAlpha = true; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.generateMipmaps = true; t.userData.bytes = W * H * 4 * 1.333; return t;
}
