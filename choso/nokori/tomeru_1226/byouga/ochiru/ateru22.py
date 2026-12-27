# 客待ちのサオ（boss_shio_ferryman）：専用の主を足す。sao.js と sao_moves.js（ateru22.py の隣）
import sys,os,shutil
D=sys.argv[1]; Q=os.path.dirname(os.path.abspath(__file__))
def r(f,a,b,n=1):
    p=D+'/'+f; s=open(p,encoding='utf8').read(); assert s.count(a)==n,(f,a[:60],s.count(a)); open(p,'w',encoding='utf8').write(s.replace(a,b))
shutil.copy(Q+'/sao.js',D+'/sao.js')
r('lords.js',"import { MF, COMBOS } from './moves_foes.js';","import { MF, COMBOS } from './moves_foes.js';\nimport { sao } from './sao.js';")
r('lords.js',"  // 火の跡：踏んでいる間だけ熱い\n","  sao({ E, lord, ctxA }); // 白塩の道：客待ちのサオ\n\n  // 火の跡：踏んでいる間だけ熱い\n")
r('moves_lords.js',"// 待つ版（監査 A54）",open(Q+'/sao_moves.js',encoding='utf8').read()+"// 待つ版（監査 A54）")
