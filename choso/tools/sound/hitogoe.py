# 音のファイルに人の声が混じっていないかを見る（silero-vad の onnx。pip download --no-deps silero-vad onnxruntime を展開した置き場を VAD に）。使い方：VAD=<置き場> python3 -I hitogoe.py *.mp3 　一割でも .5 を超えたら、その秒を画で見る
import sys,subprocess,numpy as np
import os; V=os.environ['VAD']; sys.path.insert(0,V)
import onnxruntime as ort
so=ort.SessionOptions(); so.intra_op_num_threads=1; so.inter_op_num_threads=1
M=ort.InferenceSession(V+'/silero_vad/data/silero_vad.onnx',so,providers=['CPUExecutionProvider'])
def run(x):
    st=np.zeros((2,1,128),np.float32); ctx=np.zeros(64,np.float32); P=[]
    for i in range(0,len(x)-512,512):
        c=x[i:i+512]; o,st=M.run(None,{'input':np.concatenate([ctx,c])[None],'state':st,'sr':np.array(16000,np.int64)}); P.append(float(o[0,0])); ctx=c[-64:]
    return np.array(P)
for f in sys.argv[1:]:
  best=None
  for sp in (1,1.3):
    b=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-af','highpass=f=120,dynaudnorm=f=250:g=15' ,'-ar',str(int(16000*sp)) ,'-f','f32le','-'],capture_output=True,stdin=subprocess.DEVNULL).stdout
    x=np.frombuffer(b,np.float32).copy(); p=run(x); k=512/16000/sp
    if not len(p): continue
    hi=p>.5; s=hi.sum()*k; T=[round(i*k,1) for i in np.flatnonzero(hi)]
    # merge
    seg=[]
    for t in T:
      if seg and t-seg[-1][1]<.5: seg[-1][1]=t
      else: seg.append([t,t])
    if best is None or s>best[0]: best=(s,p.max(),len(p)*k,seg[:10],sp)
  s,m,L,seg,sp=best; print(f"{s/L*100:5.1f}% {s:5.1f}s/{L:5.0f}s max{m:.2f} {f.split('audio/')[-1]} {seg if s>.3 else ''}",flush=True)
