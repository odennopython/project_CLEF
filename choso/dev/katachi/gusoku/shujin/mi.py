import sys,os,pickle,numpy as np
sys.path.insert(0,__import__('os').environ['T']+'/hero'); sys.path.insert(0,__import__('os').environ['T'])
from tex import *
name,out,hi=sys.argv[1],sys.argv[2],int(sys.argv[3]); K=pickle.load(open(H+f'/c/kit_{name}.pkl','rb'))
views=eval(sys.argv[4]); only=sys.argv[5].split(',') if len(sys.argv)>5 else None
shot(K,out,views,hi=bool(hi),only=only,W=700,HH=int(os.environ.get('HH','900')),lens=70)
