node shot.cjs 640 360 boot1 "await g.at(-296,1400,2.6);return [W=0,g.W.stats(),g.W.pools.filter(p=>p.ok===2).length]" 2>&1 | grep -v "warning.*GL Driver\|error Fai"
