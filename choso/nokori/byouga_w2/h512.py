import glob,os,sys
from PIL import Image; from concurrent.futures import ProcessPoolExecutor
A='/home/user/project_CLEF/choso/game/assets/'; D='/tmp/claude-0/s/678062605581/scratchpad/w2/asm/chars/h/'
def go(f):
    im=Image.open(f); t=f.rsplit('_',1)[1][:-5]; s=min(1,(1024 if '/player_' in f else 512)/max(im.size)); im.resize((round(im.width*s),round(im.height*s)),Image.BOX if im.width%512==0 else Image.LANCZOS).save(D+os.path.basename(f),'WEBP',quality=86 if t=='normal' else 82,method=4,exact=True); return os.path.getsize(D+os.path.basename(f))
if __name__=='__main__':
    F=[f for t in('color','orm','normal') for f in glob.glob(A+f'chars/*_{t}.webp')+glob.glob(A+f'foeprops_{t}.webp')]
    with ProcessPoolExecutor(2) as e: S=list(e.map(go,F))
    print(len(F),'枚 計 %.1fMB'%(sum(S)/1e6),'平均 %.0fKB'%(sum(S)/len(S)/1e3))
