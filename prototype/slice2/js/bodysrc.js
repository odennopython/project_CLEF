// bodysrc.js：人物の体（VRM・絵・焼いた線の殻）の置き場（docs/188）。
//   assets/body：CC0 の VRoid の体から tools/body_cc0.py で組んだ風切の 3 体（凪 B・相手 A・相手 C）。?body=new で使う
//   assets/vrm：pixiv の見本 AvatarSample A・B・C の写し（今の既定）
export const BODY_NEW = typeof window !== 'undefined' && !!window.KZBODY;   // 決めるのは index.html の頭（題字の影絵と、権利の表示も同じ値を見る）
export const BODY_DIR = BODY_NEW ? 'assets/body/' : 'assets/vrm/';
export const bodyUrl = (k) => BODY_DIR + (BODY_NEW ? '' : 'AvatarSample_') + k + '.vrm';
