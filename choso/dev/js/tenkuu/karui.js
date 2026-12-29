// 裏方の標準の hypot も、画の側（index.html）と同じ軽い版にする。違うと、最後の桁が変わって升の継ぎ目が合わない。式を読み込むより先に、これを読む
const o = Math.hypot, q = Math.sqrt; Math.hypot = function (a, b, c, d, e) { return e !== undefined ? o.apply(Math, arguments) : c === undefined ? b === undefined ? a === undefined ? 0 : Math.abs(a) : q(a * a + b * b) : d === undefined ? q(a * a + b * b + c * c) : q(a * a + b * b + c * c + d * d); };
