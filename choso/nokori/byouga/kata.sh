# 公開の形：kata.sh <js のある game> <新しい名>（素材は koukai/2b25efe。束ねは本編の道具）
set -e; cd /tmp/claude-0/s/678062605581/scratchpad/w2/sh; R=$PWD/$2; [ -e $R ] && { echo もうある; exit 1; }; mkdir $R; ln -s $(readlink -f ../../koukai/2b25efe/assets) $R/assets; for f in js vendor index.html manifest.webmanifest sw.js; do cp -rL $1/$f $R/; done
sed -i '0,/<html/s/<html/<html data-trial/' $R/index.html; node /home/user/project_CLEF/choso/tools/bundle.mjs $R
python3 - $R <<'P'
import hashlib,json,os,sys
o=sys.argv[1];f={}
for d,ds,fs in os.walk(o,followlinks=True):
    for n in fs:
        p=os.path.relpath(os.path.join(d,n),o)
        if p.startswith(('assets/','js/','vendor/')) or p in('index.html','manifest.webmanifest'): f[p]=hashlib.sha1(open(os.path.join(o,p),'rb').read()).hexdigest()[:16]
json.dump({'f':dict(sorted(f.items()))},open(os.path.join(o,'files.json'),'w'),separators=(',',':')); print('files.json',len(f),'個')
P
