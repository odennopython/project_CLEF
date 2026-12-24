import json,base64
I=json.load(open('tool/shirushi.json')); b=lambda n:base64.b64encode(open(f'ga/_{n}.png','rb').read()).decode()
from PIL import Image
for n in('en','en2'): Image.open(f'game/assets/ui/{n}.webp').save(f'ga/_{n}.png')
s='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1230" height="330"><rect width="1230" height="330" fill="#6b6152"/><rect y="200" width="1230" height="130" fill="#d8d2c4"/>'
S={'at':88,'ro':70,'fl':54,'ho':50,'lo':54,'pa':44,'ma':44,'ge':44,'sk':58,'ec':44}
for k,(n,d) in enumerate(I.items()):
    s+=f'<svg x="{10+k*121}" y="10" width="110" height="110" viewBox="0 0 48 48"><path fill="#efe8d8" fill-rule="evenodd" d="{d}"/></svg>'
    z=S[n]; e=z/.875; c=65+k*121; q=.60 if n=='at' else .56
    for y in (170 if z<80 else 165,265):
        s+=f'<image x="{c-e/2}" y="{y-e/2}" width="{e}" height="{e}" xlink:href="data:image/png;base64,{b("en" if z>60 else "en2")}"/><svg x="{c-z*q/2}" y="{y-z*q/2}" width="{z*q}" height="{z*q}" viewBox="0 0 48 48"><path fill="#efe8d8" fill-rule="evenodd" d="{d}"/></svg>'
open('ga/_i.svg','w').write(s+'</svg>')
