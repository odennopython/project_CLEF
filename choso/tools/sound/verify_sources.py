"""使った録音の出典を、頁を開き直して確かめ、sources.json に残す（URL・題・投稿者・許諾の表示・説明・ファイル・確かめた日時）
python verify_sources.py   ※ provenance.py の OWN の頁を開き直す"""
import re, glob, json, os, html, subprocess, datetime
H = os.path.dirname(os.path.abspath(__file__)); W = os.environ.get('SND_WORK', '/tmp/claude-0/s/678062605581/scratchpad/sound')
from provenance import OWN
used = sorted(OWN)
get = lambda u: subprocess.run(['curl', '-sL', '-m', '60', u], capture_output=True).stdout.decode('utf8', 'replace'); txt = lambda s: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s))).strip(); out = []
for s in used:
    u = 'https://opengameart.org/content/' + s
    for _ in range(3):
        h = get(u)
        if 'field-name-field-art-licenses' in h: break
    f = lambda n: (re.search(r'field-name-' + n + r'.*?<div class="field-items">(.*?)</div></div></div>', h, re.S) or re.search(r'field-name-' + n + r'(.*?)</div></div></div>', h, re.S)); a = re.search(r'field-name-author-submitter.*?<a href="([^"]*)"[^>]*>([^<]+)</a>', h, re.S); L = re.findall(r"license-name[^>]*>([^<]+)<", h); t = re.search(r'<title>(.*?)\s*\|', h, re.S); b = f('body'); n = f('field-art-attribution')
    out.append(dict(slug=s, url=u, title=txt(t[1]) if t else '', author=txt(a[2]) if a else '', author_url='https://opengameart.org' + a[1] if a else '', licences=L, desc=txt(b[1])[:1200] if b else '', attribution=txt(n[1])[:400] if n else '', files=sorted(set(re.findall(r'https://opengameart\.org/sites/default/files/(?!styles|audio_preview|license)([^"\s<>]+\.(?:zip|wav|ogg|mp3|flac|7z))(?=")', h))), checked=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%MZ'), used_in=sorted({os.path.basename(p) for p in glob.glob(H + '/build_*.py') if re.search(r"['\"]" + re.escape('australwaves' if s.startswith('cc0-nature') else s) + r"['\"]", open(p).read())})))
    print(s, '|', out[-1]['author'], '|', L, '|', out[-1]['desc'][:260], '||', out[-1]['attribution'][:140], flush=True)
json.dump(out, open(H + '/sources.json', 'w'), ensure_ascii=False, indent=1); print(len(out), 'CC0でない:', [o['slug'] for o in out if 'CC0' not in o['licences']])
