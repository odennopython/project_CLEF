import fs from 'fs'; const s=fs.readFileSync(process.argv[2]+'/tools/check_chichi.mjs','utf8'); console.log(s.split('\n').slice(0,18).join('\n').slice(0,2500));
