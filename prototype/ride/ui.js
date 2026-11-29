// ui.js：P5 の文法の UI（斜めの面、カットイン、大胆な文字）。担当D。docs/59 の契約。ここは最小の土台。
(() => {
  const R = window.RIDE, UI = R.ui;
  UI.init = (root) => { UI.root = root; };
  UI.showTitle = (o) => { const b = document.createElement('button'); b.textContent = 'START'; b.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:28px;padding:12px 28px'; b.onclick = () => { b.remove(); o.onStart(); }; UI.root.appendChild(b); UI._t = b; };
  UI.hud = () => {}; UI.cutin = () => {}; UI.banner = () => {}; UI.wipe = (k, cb) => cb && cb(); UI.result = (d, o) => { o && o.onRetry && o.onRetry(); }; UI.pause = () => {}; UI.rotateOverlay = () => {}; UI.update = () => {};
})();
