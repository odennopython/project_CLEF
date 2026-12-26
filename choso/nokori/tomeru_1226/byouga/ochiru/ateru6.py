import sys
p=sys.argv[1]+'/engine.js'; s=open(p,encoding='utf8').read()
a="    this.time.value += dt; const c = this.cam, r = this.r, R = this.shadowR; r.info.reset();"; assert s.count(a)==1
s=s.replace(a,"    // 組んだ式は捨てない。three は、最後の材質が片付くと式も捨てる。敵が減って、また出るたびに、9万文字の式を数本ずつ組み直していた（2026-12-26。オーナーの「止まって落ちる」の、いちばん濃い元）\n    { const L = this.r.info.programs; for (let i = L.length - 1; i >= 0 && !L[i].keep9; i--) { L[i].keep9 = 1; L[i].usedTimes++; } }\n"+a)
open(p,'w',encoding='utf8').write(s)
