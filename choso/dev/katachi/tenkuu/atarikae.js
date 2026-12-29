// 開いた頁の当たりを、置き場の machi.json の物に替える（yaru.cjs の式）
const J = await (await fetch('assets/tenkuu/machi.json', { cache: 'no-store' })).json(), M = TK.M; await M.load(); M.hanasu(__g.W); M.J.col = J.col; M.J.plat = J.plat; M.J.den = J.den; M.atari(__g.W); return J.plat.length;
