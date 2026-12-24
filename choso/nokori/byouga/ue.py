# 描く大きさの上の段（2倍→2.5倍→3倍）：余裕がある時だけ。python3 ue.py <js>
import sys
p=sys.argv[1]+'/engine.js';s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,(a[:90],s.count(a)); s=s.replace(a,b)
r("const lim = this.half ? 36.5 : 19.5, lo = this.half || P === 2 ? .70 : .85; if (m > lim) {",
  "if (this.scale > 1 && m > (this.half ? 34.8 : 17.8)) { a.ut = (a.ut ?? 0) + 1; a.uw = a.up = 0; this.setScale(Math.max(1, this.scale - .25), true); return; } /* 上の段は、少しでもコマが落ちたら一段戻す。戻すたび、次に試すまでを4倍に延ばし、3度で止める（熱で落ちた端末で行き来しない） */\n    const lim = this.half ? 36.5 : 19.5, lo = this.half || P === 2 ? .70 : .85; if (m > lim) {")
r("else if (this.tier < 2 && !a.no) { this.tier = 2; a.no = 1; } }",
  "else if (this.tier < 2 && !a.no) { this.tier = 2; a.no = 1; } else if (!LITE && this.tier > 1 && P !== 2 && (a.ut ?? 0) < 3 && this.scale < this.oW / (this.w * this.dpr) - .01 && (a.uw = (a.uw ?? 0) + 1) >= 4 ** (a.ut ?? 0)) { a.uw = 0; this.setScale(Math.min(this.oW / (this.w * this.dpr), Math.floor(this.scale * 4 + 1.01) / 4), true); } /* 余裕がある端末は、描く大きさを 2倍→2.5倍→3倍へ */ }")
r("samples: this.msaa ?? 4 });","samples: Math.min(this.msaa ?? 4, s > 1.2 ? 2 : 4) /* 細かく描く時は縁ならしを2倍に（記憶） */ });")
open(p,'w').write(s)
