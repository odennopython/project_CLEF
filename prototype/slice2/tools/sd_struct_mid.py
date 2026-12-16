#!/usr/bin/env python3
# sd_struct_mid.py（音の担当 SD、docs/184）：MIDI から構造の量（テンポ・小節数・トラック数・楽器の族・小節ごとに鳴っているトラックの数）だけを数える。音の並びは出さない
#   python3 tools/sd_struct_mid.py <.mid>…
import mido, sys, numpy as np, collections, json
FAM=['ピアノ','色彩打','オルガン','ギター','ベース','弦','合奏','金管','リード','笛','シンセリード','シンセパッド','効果','民族','打','効果音']
def ana(p):
    mf=mido.MidiFile(p,clip=True); tpb=mf.ticks_per_beat; tempo=None; ts=(4,4)
    tracks=[]
    for t in mf.tracks:
        now=0; prog={}; notes=[]
        for m in t:
            now+=m.time
            if m.type=='set_tempo' and tempo is None: tempo=m.tempo
            if m.type=='time_signature': ts=(m.numerator,m.denominator)
            if m.type=='program_change': prog[m.channel]=m.program
            if m.type=='note_on' and m.velocity>0: notes.append((now/tpb,m.note,m.velocity,m.channel,prog.get(m.channel,0)))
        if notes: tracks.append(notes)
    bpm=round(60e6/tempo,1) if tempo else None
    beats_per_bar=ts[0]*4/ts[1]; end=max(n[0] for tr in tracks for n in tr); bars=int(end/beats_per_bar)+1
    roles=[]; act=np.zeros((len(tracks),bars))
    for i,tr in enumerate(tracks):
        ch=tr[0][3]; pg=tr[0][4]; fam='打楽器(ch10)' if ch==9 else FAM[pg//8]
        ps=np.array([n[1] for n in tr]); vs=np.array([n[2] for n in tr])
        for n in tr: act[i,int(n[0]/beats_per_bar)]+=1
        roles.append(dict(fam=fam,n=len(tr),med=int(np.median(ps)),rng=int(ps.max()-ps.min()),vel_sd=round(float(vs.std()),1)))
    on=(act>0).sum(0)
    return dict(file=p,bpm=bpm,ts=ts,bars=bars,tracks=len(tracks),active_per_bar=dict(min=int(on.min()),med=float(np.median(on)),max=int(on.max()),cv=round(float(on.std()/on.mean()),2)),
                fams=collections.Counter(r['fam'] for r in roles),roles=roles)
for p in sys.argv[1:]:
    r=ana(p); print(r['file'][:40].ljust(40),'bpm',r['bpm'],'ts',r['ts'],'bars',r['bars'],'tracks',r['tracks'],'active/bar',r['active_per_bar']); print('   ',dict(r['fams']))
