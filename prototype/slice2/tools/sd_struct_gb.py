#!/usr/bin/env python3
# sd_struct_gb.py（音の担当 SD、docs/184）：GB の曲データ（pret の pokered・pokecrystal の逆アセンブル audio/music/*.asm）から、構造の量だけを数える。旋律の音の並びは出さない
#   python3 tools/sd_struct_gb.py <曲の .asm>…   テンポは pret の docs/music_commands.md の式（BPM＝19200／tempo）、4 分音符＝48 単位（note_type 12 × 長さ 4）
# GB の曲データ（pret の逆アセンブル）から「構造の量」だけを数える。旋律の音の並びは出さない。
import re, sys, json, collections, numpy as np
PN = {'C_':0,'C#':1,'D_':2,'D#':3,'E_':4,'F_':5,'F#':6,'G_':7,'G#':8,'A_':9,'A#':10,'B_':11}
def parse(path):
    lines=[l.split(';')[0].rstrip() for l in open(path,encoding='utf8',errors='ignore')]
    prog=[]; labels={}; cur_global=None
    for l in lines:
        s=l.strip()
        if not s: continue
        m=re.match(r'^(\.?[\w]+):+$',s)
        if m:
            name=m.group(1)
            if not name.startswith('.'): cur_global=name
            else: name=cur_global+name
            labels[name]=len(prog); continue
        parts=s.split(None,1); op=parts[0]; args=[a.strip() for a in parts[1].split(',')] if len(parts)>1 else []
        args=[(cur_global+a if a.startswith('.') else a) for a in args]
        prog.append((op,args))
    return prog,labels
def run(prog,labels,start,ch4=False):
    pc=labels[start]; speed=12; octv=4; t=0; stack=[]; loops={}; ev=[]; loop_t=None; loop_target=None; steps=0; tempo=None
    # 無限ループの行き先を先に探す
    k=pc
    while k<len(prog):
        op,a=prog[k]
        if op=='sound_loop' and a[0]=='0': loop_target=labels[a[1]]; break
        if op=='sound_ret' and not stack: break
        k+=1
    while steps<200000:
        steps+=1
        if pc==loop_target:
            if loop_t is None: loop_t=t
        op,a=prog[pc]; pc+=1
        if op=='tempo' and tempo is None: tempo=int(a[0])
        elif op=='note_type': speed=int(a[0])
        elif op=='drum_speed': speed=int(a[0])
        elif op=='octave': octv=int(a[0])
        elif op=='note':
            d=speed*int(a[1]); ev.append((t,d,12*octv+PN[a[0]])); t+=d
        elif op=='drum_note':
            d=speed*int(a[1]); ev.append((t,d,-int(a[0]))); t+=d
        elif op=='rest': t+=speed*int(a[0])
        elif op=='sound_call': stack.append(pc); pc=labels[a[0]]
        elif op=='sound_ret':
            if not stack: break
            pc=stack.pop()
        elif op=='sound_loop':
            n=int(a[0])
            if n==0: break
            key=pc-1; c=loops.get(key,n)-1
            if c>0: loops[key]=c; pc=labels[a[1]]
            else: loops.pop(key,None)
    return dict(ev=ev,end=t,loop_t=loop_t if loop_t is not None else 0,tempo=tempo)
def song(path):
    prog,labels=parse(path); chs=sorted([l for l in labels if re.search(r'_Ch[1-4]$',l)])
    out={}
    for c in chs: out[c[-3:]]=run(prog,labels,c,ch4=c.endswith('4'))
    return out
Q=48  # 4 分音符＝48 単位（note_type 12 × 長さ 4）
def stats(path):
    S=song(path); r={'file':path.split('/')[-1]}
    c1=S.get('Ch1'); tempo=c1['tempo'] or 0; r['bpm']=round(19200/tempo,1) if tempo else None
    loopq=(c1['end']-c1['loop_t'])/Q; introq=c1['loop_t']/Q; r['intro_bars']=round(introq/4,2); r['loop_bars']=round(loopq/4,2)
    r['loop_sec']=round(loopq*60/r['bpm'],1) if r['bpm'] else None
    for k,ch in S.items():
        ev=[e for e in ch['ev'] if e[0]>=ch['loop_t']] ; L=ch['end']-ch['loop_t']
        if not ev or L<=0: continue
        if ev[0][2]<0: r[k]={'drum_hits_per_bar':round(len(ev)/(L/Q/4),1)}; continue
        p=np.array([e[2] for e in ev]); d=np.array([e[1] for e in ev]); iv=np.abs(np.diff(p))
        sounding=d.sum()/L
        bars=int(round(L/Q/4)); per=np.zeros(max(bars,1))
        for t,dd,pp in ev: per[min(int((t-ch['loop_t'])/(4*Q)),len(per)-1)]+=1
        r[k]={'range_st':int(p.max()-p.min()),'median_pitch':int(np.median(p)),'notes_per_bar':round(len(ev)/max(bars,1),1),'sound_ratio':round(sounding,2),
              'step%':round(100*np.mean((iv>=1)&(iv<=2)),0),'rep%':round(100*np.mean(iv==0),0),'leap5%':round(100*np.mean(iv>=5),0),
              'silent_bars':int((per==0).sum()),'density_cv':round(per.std()/max(per.mean(),1e-9),2),'mean_dur_q':round(d.mean()/Q,2)}
    return r
if __name__=='__main__':
    for p in sys.argv[1:]: print(json.dumps(stats(p),ensure_ascii=False))
def rep_stats(path, chname, unit_bars=2):
    S=song(path); ch=S[chname]; L=ch['end']-ch['loop_t']; U=unit_bars*4*Q; n=int(round(L/U))
    units=[[] for _ in range(n)]
    for t,d,p in ch['ev']:
        if t<ch['loop_t']: continue
        k=int((t-ch['loop_t'])//U)
        if k<n: units[k].append(((t-ch['loop_t'])%U,d,p))
    exact=seq=0; seen=[]
    for u in units:
        if not u: seen.append(None); continue
        rh=tuple((a,b) for a,b,c in u); iv=tuple(c-u[0][2] for a,b,c in u); key=(rh,iv,u[0][2])
        if any(s and s==key for s in seen): exact+=1
        elif any(s and s[0]==rh and s[1]==iv for s in seen): seq+=1
        seen.append(key)
    return n, exact, seq
