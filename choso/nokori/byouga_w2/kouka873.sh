# 公開と同じ形の写し（files.json・sw.js・体験版の印つき）：kouka.sh <kl名> → w2/<kl名>_kou/game
set -e; cd /tmp/claude-0/s/678062605581/scratchpad; S=$PWD/koukai/873df0b; D=w2/$1_kou/game; mkdir -p $D; cp -r w2/$1/game/js $D/js; for f in assets vendor; do ln -s $S/$f $D/$f; done; for f in index.html sw.js manifest.webmanifest; do cp $S/$f $D/$f; done
python3 - $S $D <<'P'
import json,hashlib,os,sys
S,D=sys.argv[1:]; j=json.load(open(S+'/files.json')); f={k:v for k,v in j['f'].items() if not k.startswith('js/')}
for d,_,fs in os.walk(D+'/js'):
    for n in fs: p=os.path.relpath(os.path.join(d,n),D); f[p]=hashlib.sha1(open(os.path.join(D,p),'rb').read()).hexdigest()[:16]
j['f']=dict(sorted(f.items())); json.dump(j,open(D+'/files.json','w'),separators=(',',':')); print(len(f),'個')
P
