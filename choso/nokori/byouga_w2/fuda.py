import json,hashlib,os,sys
D=sys.argv[1]+'/'; f=json.load(open(D+'files.json'))['f']; bad=[p for p,h in f.items() if not os.path.exists(D+p) or hashlib.sha1(open(D+p,'rb').read()).hexdigest()[:16]!=h]; print(sys.argv[1].split('/')[-2],len(f),'個、合わない物',len(bad),bad[:5]); sys.exit(bool(bad))
