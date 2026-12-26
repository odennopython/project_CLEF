import sys,collections
for f in sys.argv[1:]:
    T=collections.Counter();tot=0;W=collections.Counter()
    for i,l in enumerate(open(f)):
        if i==0: tot=int(l.split()[1]);continue
        p=l.rstrip('\n').split('\t');b,c=map(int,p[0].split());s=' '.join(p[1:])
        if 'libgallium' in p[1] or 'libLLVM' in s[:400]: k='GPUの代役（iPhoneでは別）'
        elif 'gst_fft' in s: k='★音の響き・立体音の表（FFT）'
        elif 'libgst' in s: k='音の再生まわり'
        elif 'ConstructionContext' in s or 'ArrayBuffer' in s: k='配列（画面＋裏方）'
        elif 'LocalAllocator' in s or 'CompleteSubspace' in s or 'Subspace' in s: k='プログラムの物（オブジェクト）'
        elif 'JSC' in s[:600] and 'libwebkit2gtk' not in p[2] : k='プログラムの翻訳・実行の表'
        elif 'libwebkit2gtk' in s[:500]: k='ブラウザ本体'; W['<'.join(q.split('@')[0] for q in p[1:7])]+=b
        else: k='ほか '+p[1][:40]
        T[k]+=b
    print(f,'計',tot//2**20,'MB'); [print('  ',v//2**20,'MB',k) for k,v in T.most_common(12)]
    print('   本体の大口',[(v//2**20,k[:110]) for k,v in W.most_common(6)])
