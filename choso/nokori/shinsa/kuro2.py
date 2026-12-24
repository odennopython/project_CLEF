import sys,glob;sys.path.insert(0,'/home/user/project_CLEF/choso/tools/review');sys.dont_write_bytecode=True
import koware as K
S='/tmp/claude-0/s/678062605581/scratchpad/'
for f in [S+'r19/shikake/zip.jpg']+[S+f'shinsa/ko/6f1eb07_1/壊1_{n}.jpg' for n in('001','014','010','016')]+[S+f'shinsa/g12/{n}.jpg' for n in('①b','⑥a')]:
    k,s=K.beta(K.rd(f)); print(f.split('/')[-1],K.ookii(k),K.ookii(s))
