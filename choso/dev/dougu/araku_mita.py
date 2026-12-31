#!/usr/bin/env python3
"""検査：体や装いの形が変わったのに、粗い形（assets/araku）を焼き直していない物を数える。一つでも在れば不合格（終わりの値 1）。頁は開かない。一秒ほど。
使い方：python3 dougu/araku_mita.py 組み立てた形　→ 不合格なら bash dougu/araku.sh 組み立てた形（十分ほど）、その後もう一度組み立てる
比べる物：焼いた時の元（assets/chars・yoroi・kami の形と目録）の指紋 dougu/araku_moto.json。粗くする式（js/geo-worker.js の lod）や誤差（js/crowd.js の ERR）を変えた時は見つけられないので、焼き直す事"""
import hashlib, json, os, re, sys
MOTO = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'araku_moto.json')
def moto(o):
    M = {}
    for d in ('chars', 'yoroi', 'kami'):
        for f in sorted(os.listdir(os.path.join(o, 'assets', d))):
            if re.search(r'\.(bin|json)$', f) and not re.search(r'_l[12]\.', f): M[f'{d}/{f}'] = hashlib.sha1(open(os.path.join(o, 'assets', d, f), 'rb').read()).hexdigest()[:12]
    return M
if __name__ == '__main__':
    o = sys.argv[1]; A, B = json.load(open(MOTO)), moto(o); ng = sorted({re.sub(r'\.\w+$', '', k) for k in B if A.get(k) != B[k]})
    K = json.load(open(os.path.join(o, 'assets/araku/mokuji.json')))['k']; nai = [k for k in K if not os.path.exists(os.path.join(o, 'assets/araku', k + '.bin'))]
    if ng: print('形が変わったのに焼いていない体', len(ng), '：', '・'.join(ng))
    if nai: print('目録に在るのに無い粗い形', len(nai))
    print('不合格' if ng or nai else f'合格（体と装い {len(B)} 枚、粗い形 {len(K)} 個）'); sys.exit(1 if ng or nai else 0)
