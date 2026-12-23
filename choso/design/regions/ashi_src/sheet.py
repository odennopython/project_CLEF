from PIL import Image
import os,sys
n=sys.argv[1:] or 'koegura kaeru kanenuma kiridana dakigi yakiba moguri sagidou hakari tsunaba'.split()
for q in range(0,len(n),4):
    I=Image.new('RGB',(1250*2,625*2))
    for k,a in enumerate(n[q:q+4]):
        if os.path.exists(f'pl_{a}.png'): I.paste(Image.open(f'pl_{a}.png'),((k%2)*1250,(k//2)*625))
    I.save(f'd{q//4+1}.png')
