# 四体の主（itsutsu.js）と、黒砂の挟み虫（creatures_beasts / moves_beasts）を足す。ateru22.py の後
import sys,os,shutil
D=sys.argv[1]; Q=os.path.dirname(os.path.abspath(__file__)); rd=lambda n:open(Q+'/'+n,encoding='utf8').read()
def r(f,a,b,n=1):
    p=D+'/'+f; s=open(p,encoding='utf8').read(); assert s.count(a)==n,(f,a[:60],s.count(a)); open(p,'w',encoding='utf8').write(s.replace(a,b))
shutil.copy(Q+'/itsutsu.js',D+'/itsutsu.js')
r('lords.js',"import { sao } from './sao.js';","import { sao } from './sao.js';\nimport { itsutsu } from './itsutsu.js';")
r('lords.js',"  sao({ E, lord, ctxA }); // 白塩の道：客待ちのサオ\n","  sao({ E, lord, ctxA }); // 白塩の道：客待ちのサオ\n  itsutsu({ E, lord, ctxA }); // 葦原・王都・大裂け目・白嶺\n")
r('moves_lords.js',"// 待つ版（監査 A54）",rd('itsutsu_moves.js')+"// 待つ版（監査 A54）")
if os.path.exists(Q+'/hasami.js'):
    r('creatures_beasts.js',"  // 穴の海豹：",rd('hasami.js')+"  // 穴の海豹：")
    a="  CC.kani = [{ w: 3, near: .4, far: 3.6, c: ['jabL'] }, { w: 3, near: 0, far: .9, c: ['clamp'] }];\n"; r('moves_beasts.js',a,a+rd('hasami_moves.js'))
