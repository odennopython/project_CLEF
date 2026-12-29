#!/bin/bash
# 組み立て：kumi.sh <project_soul の写し> <出力>　（js は dev/js、変わった資産は dev/shisan を重ねる。公開はしない）
set -e; D=$(dirname $(readlink -f "$0")); S=$(readlink -f "$1"); mkdir -p "$(dirname "$2")"; O=$(readlink -m "$2"); case "$S" in "$O"|"$O"/*) echo 出力が元と同じ; exit 1;; esac
rm -rf "$O"; mkdir -p "$O"; (cd "$S"; tar cf - --exclude=.git --exclude=./js --exclude=./vendor --exclude=./files.json .) | tar xf - -C "$O"
cp $D/index.html "$O/index.html"; cp -r $D/js "$O/js"; cp -r $D/vendor "$O/vendor"; cp -r $D/shisan/. "$O/"
node $D/katachi/bamen/awase.mjs "$O"; node $D/../tools/pack_start.mjs "$O" | cut -c1-60; node $D/../tools/bundle.mjs "$O"
python3 - "$O" <<'P'
import hashlib,json,os,sys
o=sys.argv[1];f={}
for d,ds,fs in os.walk(o):
    ds[:]=[x for x in ds if x!='.git']
    for n in fs:
        p=os.path.relpath(os.path.join(d,n),o)
        if p.startswith(('assets/','js/','vendor/')) or p in('index.html','manifest.webmanifest'): f[p]=hashlib.sha1(open(os.path.join(o,p),'rb').read()).hexdigest()[:16]
json.dump({'f':dict(sorted(f.items()))},open(os.path.join(o,'files.json'),'w'),separators=(',',':')); print('files.json',len(f),'個')
P
