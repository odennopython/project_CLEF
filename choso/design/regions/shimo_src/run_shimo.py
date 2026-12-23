from dsl import *
import shimo, os
import json
QUIET=json.load(open('quiet_shimo.json'))
def go():
    R=shimo.go()
    for f in('shimo_a.txt','shimo_b.txt','shimo_c.txt','shimo_d.txt','shimo_e.txt'):
        if os.path.exists(f): load(R,f,4,'boulder_a boulder_d greyrock_1 greyrock_4 greyrock_7 slab_a')
    return R
