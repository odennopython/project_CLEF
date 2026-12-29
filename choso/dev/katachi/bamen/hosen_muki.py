#!/usr/bin/env python3
"""貼る式ごとに、法線の縦・横の向きが合っているかを測る（docs/81 §12）：hosen_muki.py <assets/tex>
遊びの式（engine.js・terrain.js）をそのまま写し、1m 四方の壁と床の上で、絵の明るさ（くぼみが暗い材を使う）の傾きと、出来た法線の傾きを比べる。正しければ、法線は明るさの上る向きと逆へ傾く（相関が負）"""
import sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
D=sys.argv[1]
def E(k): f=lambda s:np.asarray(Image.open(f'{D}/{k}_{s}.webp').convert('RGB'),float)[::-1]/255; return f('c')@[.3,.55,.15],f('n')[...,:2]*2-1   # [::-1]：読む時に上下を返す（imageOrientation:flipY）。行0が v=0
def T(a,u,v): N=a.shape[0]; return nd.map_coordinates(a,[(v%1)*N-.5,(u%1)*N-.5],order=1,mode='grid-wrap')
def run(name,uv,nor,ax,k,sc=.4):
    L,n=E(k); m=np.linspace(0,1/sc,900); d=m[1]-m[0]; A,B=np.meshgrid(m,m); P={ax[0]:A,ax[1]:B}; full={a:P.get(a,0*A) for a in 'xyz'}
    u,v=uv(full); u=u*sc; v=v*sc; l=nd.gaussian_filter(T(L,u,v),2.2); r,g=[nd.gaussian_filter(T(n[...,i],u,v),2.2) for i in(0,1)]; w=dict(zip('xyz',nor(r,g))); gB,gA=np.gradient(l,d); o=[]
    for a,gr in((ax[0],gA),(ax[1],gB)): q=w[a]*np.ones_like(l); c=np.corrcoef(q.ravel(),gr.ravel())[0,1]; o.append(f"{a}:{c:+.2f}{'○' if c<-.08 else '×逆' if c>.08 else '？'}")
    print(f'{name:<44}{k:<9}',' '.join(o))
F=lambda x,y,z:(x,y,z)
for k in('cobble','masonry'):
    run('部品 三方向 壁（+z 向き）',lambda p:(p['x'],p['y']),lambda r,g:(r,g,0),'xy',k)
    run('部品 三方向 壁（+x 向き）',lambda p:(-p['z'],p['y']),lambda r,g:(0,g,-r),'zy',k)
    run('部品 三方向 床',lambda p:(p['x'],-p['z']),lambda r,g:(r,0,-g),'xz',k)
    run('部品 近くの細かい目 壁（z）',lambda p:(p['x'],p['y']),lambda r,g:(r,g,0),'xy',k)
    run('部品 近くの細かい目 壁（x）',lambda p:(p['z'],p['y']),lambda r,g:(0,g,r),'zy',k)
    run('部品 近くの細かい目 床',lambda p:(p['x'],p['z']),lambda r,g:(r,0,-g),'xz',k)
    run('地面 崖（x）',lambda p:(p['z'],p['y']),lambda r,g:(0,g,r),'zy',k)
    run('地面 平ら・敷石',lambda p:(p['x'],p['z']),lambda r,g:(r,0,-g),'xz',k)
