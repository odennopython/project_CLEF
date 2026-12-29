O='{"ang":[0.42],"W":330,"H":300,"cy":1.54,"D":3.3,"type":"image/webp","ext":".webp","gm":0.80,"out":"'$PWD'/nana/yo/i/"}'; timeout 50 node studio.cjs ${1:-ami,hasu,torikago,tsurigane,haguruma9,rousoku,kabutogani,warabocchi} "$O" 2>&1 | tail -4 | cut -c1-400; python3 - <<'P'
from PIL import Image
o=Image.new('RGBA',(330*4,600),(90,95,100,255))
for i,k in enumerate("ami hasu torikago tsurigane haguruma9 rousoku kabutogani warabocchi".split()):
    im=Image.open(f'nana/yo/i/{k}.webp').convert('RGBA'); o.alpha_composite(im,(i%4*330,i//4*300))
o.convert('RGB').save('st.png')
P
