// face.js：手続きの人物（nagi.glb）の顔の絵。canvas に描く（目・眉・鼻・口・頬）。UV は頭の正面からの投影（tools/make_nagi.py）。
import * as THREE from 'three';
export function makeFace(renderer) {
  const S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d');
  const X = (u) => u * S, Y = (v) => (1 - v) * S;
  c.fillStyle = '#f6d3bd'; c.fillRect(0, 0, S, S);
  for (const sg of [-1, 1]) { const g = c.createRadialGradient(X(0.5 + sg * 0.2), Y(0.33), 4, X(0.5 + sg * 0.2), Y(0.33), 90); g.addColorStop(0, 'rgba(238,140,130,.32)'); g.addColorStop(1, 'rgba(238,140,130,0)'); c.fillStyle = g; c.fillRect(0, 0, S, S); }
  for (const sg of [-1, 1]) {
    c.save(); c.translate(X(0.5 + sg * 0.158), Y(0.445)); c.scale(sg, 1);   // +x が外側（目尻）
    const w = 74, h = 50;
    // 白目（アーモンド形）
    const eye = new Path2D(); eye.moveTo(-w, 8); eye.bezierCurveTo(-w * 0.6, -h * 1.05, w * 0.55, -h * 1.1, w, -10); eye.bezierCurveTo(w * 0.7, h * 0.75, -w * 0.5, h * 0.8, -w, 8); eye.closePath();
    c.fillStyle = '#fbf6f2'; c.fill(eye);
    c.save(); c.clip(eye);
    c.fillStyle = 'rgba(120,90,110,.28)'; c.fillRect(-w, -h * 1.2, w * 2, h * 0.62);   // 上まぶたの落ち影
    const ig = c.createLinearGradient(0, -h, 0, h); ig.addColorStop(0, '#3b211a'); ig.addColorStop(0.55, '#7a4a2e'); ig.addColorStop(1, '#b9824f');
    c.fillStyle = ig; c.beginPath(); c.ellipse(-4, -4, 37, 43, 0, 0, 7); c.fill();
    c.strokeStyle = '#2c1712'; c.lineWidth = 5; c.stroke();
    c.fillStyle = '#1e0f0c'; c.beginPath(); c.ellipse(-4, -6, 15, 19, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,215,170,.55)'; c.beginPath(); c.ellipse(-2, 24, 20, 9, 0, 0, 7); c.fill();   // 下の照り返し
    c.restore();
    c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(-20 * sg, -22, 11, 8, -0.4, 0, 7); c.fill(); c.beginPath(); c.ellipse(12 * sg, 12, 4.5, 4, 0, 0, 7); c.fill();   // ハイライトは左右同じ側（光源は1つ）
    // 上まつ毛（太い線＋目尻のはね）
    c.strokeStyle = '#35201c'; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 11; c.beginPath(); c.moveTo(-w - 2, 6); c.bezierCurveTo(-w * 0.6, -h * 1.12, w * 0.55, -h * 1.18, w + 4, -12); c.stroke();
    c.lineWidth = 6; c.beginPath(); c.moveTo(w + 2, -12); c.lineTo(w + 15, -24); c.stroke();
    c.lineWidth = 3; c.strokeStyle = '#8a5a4c'; c.beginPath(); c.moveTo(w * 0.72, h * 0.42); c.quadraticCurveTo(0, h * 0.86, -w * 0.5, h * 0.6); c.stroke();   // 下まぶた
    c.lineWidth = 2.6; c.strokeStyle = '#b07a68'; c.beginPath(); c.moveTo(-w * 0.72, -h * 1.02); c.quadraticCurveTo(0, -h * 1.58, w * 0.92, -h * 0.82); c.stroke();   // 二重
    // 眉
    c.strokeStyle = '#4a3232'; c.lineWidth = 7; c.beginPath(); c.moveTo(-w * 0.95, -h * 1.9); c.quadraticCurveTo(0, -h * 2.5, w * 1.1, -h * 1.95); c.stroke();
    c.restore();
  }
  c.strokeStyle = '#d19580'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(X(0.505), Y(0.325)); c.lineTo(X(0.512), Y(0.305)); c.stroke();   // 鼻
  c.strokeStyle = '#a85a52'; c.lineWidth = 4.5; c.beginPath(); c.moveTo(X(0.455), Y(0.198)); c.quadraticCurveTo(X(0.5), Y(0.182), X(0.545), Y(0.2)); c.stroke();   // 口
  const t = new THREE.CanvasTexture(cv); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; return t;
}
