import sys,re,subprocess
for f in sys.argv[1:]:
    t=0;g=0;fft=0
    for i,l in enumerate(open(f)):
        if i==0: t=int(l.split()[1]);continue
        p=l.split('\t');b=int(p[0].split()[0])
        if 'libgallium' in p[1] or 'libLLVM' in l[:900]: g+=b
        elif 'gst_fft' in l: fft+=b
    print(f, 'GPU代役を除く', (t-g)//2**20,'MB（うち響き',fft//2**20,'）',end='  ')
print()
