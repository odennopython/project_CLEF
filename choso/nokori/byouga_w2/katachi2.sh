# 公開の形：katachi2.sh <js> <assets> <sw.js> <新しい名>
set -e; W=/tmp/claude-0/s/678062605581/scratchpad/w2; K=$W/../pk/kioku; C=/home/user/project_CLEF/choso; R=$W/$4; [ -e "$R" ] && { echo もうある; exit 1; }; mkdir -p $R; ln -s "$2" $R/assets; cp -rL $1 $R/js; cp -rL $C/game/vendor $R/vendor; cp $C/game/index.html $C/game/manifest.webmanifest $R/; cp $3 $R/sw.js
sed -i '0,/<html/s/<html/<html data-trial/' $R/index.html; node $K/bundle.mjs $R
python3 - $R <<'P'
import hashlib,json,os,sys
o=sys.argv[1];f={}
for d,ds,fs in os.walk(o,followlinks=True):
    for n in fs:
        p=os.path.relpath(os.path.join(d,n),o)
        if p.startswith(('assets/','js/','vendor/')) or p in('index.html','manifest.webmanifest'): f[p]=hashlib.sha1(open(os.path.join(o,p),'rb').read()).hexdigest()[:16]
json.dump({'f':dict(sorted(f.items()))},open(os.path.join(o,'files.json'),'w'),separators=(',',':')); print('files.json',len(f),'個')
P
