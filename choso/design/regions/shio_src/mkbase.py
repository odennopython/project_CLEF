"""白塩の原を除いた今の世界を作る（build_world.py を写して、書き出し先と地方の一覧だけ替える）。本体の build/ には触らない"""
import re
R='/home/user/project_CLEF/choso';t=open(R+'/tools/build_world.py').read()
t=t.replace("HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=HERE+'/..'",f"HERE='{R}/tools'; ROOT='{R}'").replace("open(__file__)","open(HERE+'/build_world.py')")
t=t.replace("sorted(glob.glob(ROOT+'/design/regions/*.json'))","[f for f in sorted(glob.glob(ROOT+'/design/regions/*.json')) if '/shio.json' not in f]")
i=t.index("os.makedirs(ROOT+'/build',exist_ok=True); np.savez_compressed(");j=t.index("sl=np.hypot(*np.gradient(h,ST)); a=ST*ST/1e6")
t=t[:i]+"np.savez('base_world.npz',h=h.astype(np.float32),path=path.astype(np.float32),reg=reg.astype(np.float16)); print(BASE); open('basefile','w').write(BASE)\n"
exec(compile(t,'bw','exec'))
