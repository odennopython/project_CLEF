"""野外録音の出どころを archive.org の頁で確かめる → aporee.json
音の実体は OpenGameArt の編集盤（AustralWaves pack）に入っていた写し。中の札（題・録音者・archive.org の番号）で元の頁を特定し、
元の頁の licenseurl が公有である物だけを取り出す。札の無い 02・09・10・11 と、使い道の無い 01、元の候補に CC BY がある 08 は使わない。
archive.org の配信用の計算機（*.archive.org の番号付き）はこの環境から通信できず、元の可逆の音は取れていない"""
import json, subprocess, os, glob, shutil, datetime
H = os.path.dirname(os.path.abspath(__file__)); W = os.environ.get('SND_WORK', '/tmp/claude-0/s/678062605581/scratchpad/sound'); K = glob.glob(W + '/oga/cc0-nature*/*/*/')[0]
SRC = {'03': ('aporee_54114_61850', '夜の海辺の森（虫・蛙）', '札の題と録音者'), '04': ('aporee_31997_36745', '夜の森（沈み森）', '札の題と録音者'), '05': ('aporee_61695_70974', '海・波打ち際・潮', '札の archive.org の番号'), '06': ('aporee_61033_70158', '洞に鳴る波（大裂け目）', '札の archive.org の番号'), '07': ('aporee_18640_21643', '焚き火の爆ぜ（実際は雨上がりの森の滴。録音者も「焚き火のように爆ぜる」と書いている）', '札の題と録音者')}
A = []
for n, (i, use, how) in SRC.items():
    m = json.loads(subprocess.run(['curl', '-sL', '-m', '60', 'https://archive.org/metadata/' + i], capture_output=True).stdout)['metadata']; lic = m.get('licenseurl', '')
    if 'publicdomain' not in lic: print('使わない', i, lic); continue
    f = glob.glob(K + n + '_*')[0]; s = i if i.startswith('aporee_') else 'aporee_' + i; os.makedirs(f'{W}/oga/{s}', exist_ok=True); shutil.copy(f, f'{W}/oga/{s}/rec.mp3'); A.append(dict(id=i, slug=s, title=str(m['title']), creator=str(m.get('creator')), lic=lic, desc=str(m.get('description', ''))[:300], file=os.path.basename(f), how=how, use=use, checked=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%MZ'))); print(i, m.get('creator'), lic)
json.dump(A, open(H + '/aporee.json', 'w'), ensure_ascii=False, indent=1)
