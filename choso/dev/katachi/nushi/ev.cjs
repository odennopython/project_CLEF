// 番の頁で式を一つ動かす：BAN=9333 node ev.cjs '式'
const { chromium } = require('playwright'); (async()=>{const b=await chromium.connectOverCDP('http://127.0.0.1:'+(process.env.BAN||9333)),p=b.contexts()[0].pages()[0]; console.log(JSON.stringify(await p.evaluate(s=>(new Function('return (async()=>{'+s+'})()'))(),process.argv[2]),null,1));process.exit()})()
