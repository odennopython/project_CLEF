# kumi_m.sh <js> <出力>：言葉を替えた資料（moji/d）と頁を重ねて組む
set -e; S=/tmp/claude-0/s/678062605581/scratchpad; J=$1; O=$2; rm -rf $O; cp -al $S/r42b/o4 $O; rm -rf $O/js; cp -r $J $O/js; rm -f $O/files.json; rm -rf $O/vendor; cp -r $S/omoi/vendor_d $O/vendor; cd $S/moji; for f in index.html manifest.webmanifest assets/world/index.json assets/arsenal/pick.json; do rm -f $O/$f; cp d/$f $O/$f; done; for n in 180 192 512; do cp icon-$n.png $O/assets/ui/; done; [ -f og.jpg ] && cp og.jpg $O/assets/ui/ || true; rm -f $O/assets/ui/dekibotsu* $O/assets/ui/chinkon*; sed -i "0,/<html/s/<html/<html data-trial/;s/choso\.fell2/choso.fell3/g" $O/index.html
python3 $S/omoi/oto_ireru.py $O; python3 $S/omoi/kane_tasu.py $O; python3 $S/omoi/nana_ireru.py $O; cd /home/user/project_CLEF/choso; node tools/pack_start.mjs $O | cut -c1-60; node tools/bundle.mjs $O
python3 -c "
import hashlib,json,os,sys
o=sys.argv[1];f={}
for d,ds,fs in os.walk(o):
    ds[:]=[x for x in ds if x!='.git']
    for n in fs:
        p=os.path.relpath(os.path.join(d,n),o)
        if p.startswith(('assets/','js/','vendor/')) or p in('index.html','manifest.webmanifest'): f[p]=hashlib.sha1(open(os.path.join(o,p),'rb').read()).hexdigest()[:16]
json.dump({'f':dict(sorted(f.items()))},open(os.path.join(o,'files.json'),'w'),separators=(',',':'))
print('files.json',len(f),'個')" $O
