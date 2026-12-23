from belltest import *
for s in J['sites']:
    if 'bell' in s: 
        f,w=fan(s,s['x']+s['bell']['x'],s['z']+s['bell']['z'])
        if not w: print(s['id'],f)
