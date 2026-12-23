from route import *
D_=np.arange(10,L[-1]-20,10); print('長さ %.0f'%L[-1]); print('      '+' '.join(f'{d:3.0f}' for d in D_))
for t in TG: print(t[0][:5].ljust(6,'　')+' '.join('%3.0f'%(vis(*at_(d),t)[0]*100) for d in D_))
