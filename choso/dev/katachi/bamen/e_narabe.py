#!/usr/bin/env python3
"""16点の絵を審査用に並べる・切り出す：e_narabe.py <絵の入れ物> <一覧.jpg> <一枚ずつの入れ物>"""
import sys,os; from PIL import Image
D,o1,d2=sys.argv[1:4]; os.makedirs(d2,exist_ok=True); K='hotate ashitaba kanekake rotobira kamenoko koorimado funaita maguro kujiraago kazami shokudai ishiusu kannuki ookagi sangotou kanibasami'.split(); o=Image.new('RGB',(4*480,4*244),(30,29,27))
for i,k in enumerate(K): m=Image.open(f'{D}/{k}.webp').convert('RGBA'); q=Image.new('RGB',m.size,(30,29,27)); q.paste(m,(0,0),m); q.resize((960,480),Image.LANCZOS).save(f'{d2}/{i+1:02d}.png'); o.paste(q.resize((480,240),Image.LANCZOS),(i%4*480,i//4*244))
o.save(o1,quality=94)
