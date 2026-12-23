import json,math
J=json.load(open('/home/user/project_CLEF/choso/design/regions/oto.json'));S={s['id']:s for s in J['sites']}
s=S['oto_toki'];print([(b['m'],b['x'],b['z'],b['a']) for b in s['build'] if b['m'] in('butt_tower','arch')])
s=S['oto_n_quarry'];print(s['bell'],[(f['k'],f['x'],f['z'],f.get('tide'),round(math.hypot(f['x']-s['bell']['x'],f['z']-s['bell']['z']))) for f in s['foes']])
