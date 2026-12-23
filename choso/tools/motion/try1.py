import sys; from clip import *
for n in sys.argv[1:]:
    a = retarget(n); C = contacts(a['rot'], a['hip'], a['fps']); P = fk(a['rot'], a['hip']); f = a['fps']
    print(n, 'fps', round(f), 'k', round(a['k'], 3))
    for k, s in enumerate('LR'): print(' ', s, [(round(x / f, 2), round(y / f, 2), round(float(P[x:y, BI['toe' + s], 1].mean()), 3), round(float(np.ptp(P[x:y, BI['toe' + s], 2])), 3)) for x, y in runs(C[:, k])])
