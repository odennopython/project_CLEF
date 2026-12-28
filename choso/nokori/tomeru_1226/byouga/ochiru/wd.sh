# 着た姿：bash wd.sh 名…（先に読んでおく）
L=$(printf '"%s",' "$@"); node ket.cjs "(async()=>{for(const k of [${L%,}]){__g.KT.c.AS.yOwn.push(k+'_y');__g.haoru(k+'_y');await new Promise(o=>setTimeout(o,700))}return 'ok'})()"; A=(); for k in "$@"; do A+=("w_$k|300|1452|0.6|.30|g.haoru('${k}_y')|.6|1.2|.08"); done; node fx.cjs "${A[@]}"
