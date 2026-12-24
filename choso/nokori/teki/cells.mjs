// node cells.mjs kind clip:t,t,t[:angle] ...  → セルのJSON
const [,,k,...a]=process.argv;console.log(JSON.stringify(a.flatMap(s=>{const[c,ts,ca,z]=s.split(':');return ts.split(',').map(t=>[k,c,+t,+(ca??1.0),+(z??1)])})))
