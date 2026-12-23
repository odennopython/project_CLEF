import time;t=time.time()
from terr import *
T0=T(); print(time.time()-t); Q,D=unwob([[0,0],[100,0],[100,100],[200,150]]); p=wob(Q); print(D.round(0).tolist()); import numpy as np
from scipy.spatial import cKDTree
print(cKDTree(p).query(D)[0].round(2))
