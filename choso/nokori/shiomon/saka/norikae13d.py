"""便13d を、村の束の上へ組み直す。 python norikae13d.py <村の束が入った game> <出す watasu_13d の場所>
 inst：岩の直し（iwa/naoshi.json は元の番号）を、村の束で外した二つの分だけ番号をずらして当てる。kit：漆喰の縁（fuchi.py）を、村の束の部品から作り直す。hlod・eco・perch は岩の分だけなので前の物"""
import sys,os,json,zlib,shutil,subprocess,numpy as np
G,O=map(os.path.abspath,sys.argv[1:3]);S='/tmp/claude-0/s/678062605581/scratchpad/tomo';sys.argv=['x'];sys.path.insert(0,'/home/user/project_CLEF/choso/tools/fill');import sashikae as SK
ke=sorted(json.load(open(S+'/saka/ugoki2.json'))['keshi']);J=json.load(open(S+'/iwa/naoshi.json'))
def rd(p): d=zlib.decompress(open(p,'rb').read(),-15);off=np.frombuffer(d[:1604],'<u4');return np.frombuffer(d[1604:],SK.D).copy(),np.repeat(np.arange(400),np.diff(off))
r0,t0=rd(S+'/saka/f13/a/world/inst.bin');r1,t1=rd(G+'/assets/world/inst.bin')
off=len(r0)-len(r1)
f=(lambda i:i-sum(k<i for k in ke)) if off==len(ke) else (lambda i:i)
for q in J: assert q['i'] not in ke;j=f(q['i']);assert r1['k'][j]==r0['k'][q['i']] and r1['x'][j]==r0['x'][q['i']],q;q['i']=j
os.makedirs(O+'/kit',exist_ok=True);os.makedirs(S+'/saka/n13',exist_ok=True);json.dump(J,open(S+'/saka/n13/naoshi.json','w'));subprocess.run([sys.executable,S+'/iwa/kaku.py',G+'/assets/world/inst.bin',O+'/inst.bin'],check=True,cwd=S+'/saka/n13',env={**os.environ})
