import sys,importlib.util; sys.path.insert(0,'/home/user/project_CLEF/choso/tools')
import numpy as np,json,fine,bake_gi
sp=importlib.util.spec_from_file_location('cliff',sys.argv[1]); cliff=importlib.util.module_from_spec(sp); sp.loader.exec_module(cliff)
R='/home/user/project_CLEF/choso'; H0=2560; z=np.load(R+'/build/world.npz'); hq=z['h'].astype(np.float32); KIT=json.load(open(R+'/design/kit.json'))
from scipy.ndimage import map_coordinates
raw0=lambda x,q:map_coordinates(hq,[(np.asarray(q)+H0)/2,(np.asarray(x)+H0)/2],order=1,mode='nearest')
CF=cliff.Cliff(R,hq,z['path'].astype(np.float32),None,KIT); FN=fine.Fine(R,raw0,print,CF); raw=lambda x,q:FN.raw(x,q,raw0(x,q)); p=CF.plates(raw,bake_gi.geo(),KIT['modules']); CF.talus(raw,KIT['modules'])
