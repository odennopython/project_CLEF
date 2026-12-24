# 次の束（先の便 3bf874b が入った本編へ重ねる）：導きの風・火・主の灯・靄・主の水の輪・残響と品・仕掛けの噴煙。python3 mk2.py <出す所> <本編 js>
import sys,os,shutil,subprocess,tempfile
o,K=sys.argv[1:3]; H=os.path.dirname(os.path.abspath(__file__)); R='/home/user/project_CLEF'; os.makedirs(o,exist_ok=True); t=tempfile.mkdtemp(); shutil.copytree(K,t+'/k'); py=sys.executable; env={k:v for k,v in os.environ.items() if k!='BIN'}
for f in ('game','engine','arms','kizu'): open(f'{t}/k/{f}.js','w').write(subprocess.check_output(['git','-C',R,'show',f'3bf874b^:choso/game/js/{f}.js'],text=True))
os.remove(t+'/k/kemuri.js'); subprocess.check_call([py,H+'/mk_f.py',t+'/o',t+'/k'],env=env)
for f in ('guide','flora','char','life','shirushi','lords','world','kemuri'): shutil.copy(f'{t}/o/{f}.js',o)
def sub(s,a,b):
    assert s.count(a)==1,(s.count(a),a[:100]); return s.replace(a,b)
M=open(K+'/game.js').read()
M=sub(M,"!!P.cl || !!P.gl || !!P.c, calmNow(), b);","!!P.cl || !!P.gl || !!P.c, calmNow(), b); P.cape.gw = GD.gw; if (GD.su) FX.kaze(P.pos, GD.su.d.value, GD.k, dt);")
M=M.replace('光の粒が、次に行く所へ流れる','風が、次に行く所へ吹く').replace('光の粒が、いちばん近い主の方へ流れる','風が、いちばん近い主の方へ吹く')
M=sub(M,"o = wet9 > 9 ? FX.nami(","o = wet9 > -.35 ? FX.nami("); M=sub(M,"o.position.copy(p); o.position.y += .12; o.renderOrder = 8;","o.position.copy(p); o.position.y += wet9 > -.35 ? wet9 : .12; o.renderOrder = 8;")
M=sub(M,"glow([1.2, 3.2, 3.6])","FX.tama('soul')") # 残響だけ。品の光は本編のまま
open(o+'/game.js','w').write(M)
# 当たりの見え方：先の便の後の直しがあれば、本編の kizu.js と同じかを見て、違えばこちらの物にする（本編側だけの変更があれば止まる）
A=open(t+'/o/kizu.js').read(); B=open(K+'/kizu.js').read(); C=subprocess.check_output(['git','-C',R,'show','93a6334:choso/game/js/kizu.js'],text=True)
if A==B: pass
elif B==C:
    if A!=B: open(o+'/kizu.js','w').write(A)
else: print('kizu.js は本編で変わった：触らない')
subprocess.check_call([py,H+'/mk_s.py',o,K]); subprocess.check_call([py,H+'/mk_o.py',o,K]); shutil.rmtree(t)
