"""王都の平らを切る「段」：うねり（uneri.py）と同じ所・同じ重みで、2.2m ずつの低い段を二枚起こす。縁は幅 3〜4m で急。
uneri.apply から okdan.dan(x,z) を呼ぶと、-.45〜.55 の形が返る（高さは AMP['oto'] を掛ける）"""
import numpy as np
def S(t): t=np.clip(t,0,1); return t*t*(3-2*t)
def dan(x,z,noise):
    n=noise(x/46,z/46,21)+.30*noise(x/21,z/21,23)+.06*noise(x/9,z/9,29)
    return .5*S((n+.36)/.17)+.5*S((n-.10)/.17)-.45
