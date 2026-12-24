const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7); for (const i of [1,2,3,4,6,7,8,10,11,12,13]) console.log(i, hash('mura_to_'+i)%2);
