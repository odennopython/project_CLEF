import sys,glob;sys.path.insert(0,'/home/user/project_CLEF/choso/tools/review');sys.dont_write_bytecode=True
import jikki as J,koware as K,numpy as np
SC='/tmp/claude-0/s/678062605581/scratchpad/'
a=K.rd(SC+'r19/shikake/zip.jpg');print('zip 右下',a[190:220,380:470].reshape(-1,3).mean(0),a[190:220,380:470].std())
for f in [SC+'r19/shikake/spin.jpg',SC+'r19/shikake/gust.jpg',SC+'r19/shikake/fold.jpg']+sorted(glob.glob(SC+'shinsa/g12/*.jpg'))[:14]+sorted(glob.glob(SC+'shinsa/g7/*.jpg'))[:8]:
    y=J.Y(J.rd(f)); print(f.split('/')[-2:],'網点',round(J.amime(y,1.),2),K.shiraberu(K.rd(f)),flush=True)
