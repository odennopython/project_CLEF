#!/usr/bin/env python3
# sd_struct_ht.py（音の担当 SD、docs/184 §2.3）：Hooktheory の TheoryTab の頁（保存した HTML）から、構造の量だけを集計する
#   python3 tools/sd_struct_ht.py <頁の置き場>   頁は https://www.hooktheory.com/theorytab/artists/<頭文字>/<作曲者> の一覧から落とす。集計の後は消す
#   出す物：場面の組（名から：戦闘・タイトル・町と道路・ほか）ごとの、区間の数・調や旋法の替わり・テンポ・旋律の音域・1 音の拍・全音階の音の割合・和音の音の割合・各指標、和音の度数の割合
#   曲ごとの進行や旋律は出さない（数えるだけ）
import re, html, glob, sys, collections, numpy as np
def text(s):
    t = re.sub(r'<script.*?</script>|<style.*?</style>', '', s, flags=re.S); t = html.unescape(re.sub(r'<[^>]+>', '\n', t)); return [x.strip() for x in t.split('\n') if x.strip()]
def degs_of(body):
    out = collections.Counter()
    for grp, n, single in re.findall(r'\[([^\]]+)\]\s*(\d+)\s*times|([^,\[\]]+)', body.split(' (')[0]):
        cs = grp.split('–') if grp else single.replace('then', '').split('–'); w = int(n) if grp else 1
        for c in cs:
            m = re.match(r'^(b|#)?(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)(?![a-z])', c.strip().rstrip('.'))
            if m: out['applied(/)' if '/' in c else (m.group(1) or '') + m.group(2)] += w
    return out
cat = lambda s: 'battle' if re.search(r'battle|vs-|-vs|encounter|champion|elite|rival', s) else 'title' if re.search(r'title|opening|main-theme|intro|ending|credits', s) else 'town' if re.search(r'city|town|route|forest|lake|cave|island|village|mountain|path|road', s) else 'other'
agg = collections.defaultdict(collections.Counter); S = collections.defaultdict(lambda: collections.defaultdict(list))
for f in sorted(glob.glob(sys.argv[1] + '/*.html')):
    L = text(open(f, encoding='utf8', errors='ignore').read()); J = '\n'.join(L); name = f.split('_', 2)[-1][:-5]; c = cat(name)
    secs = [l for l in L if re.match(r'.+ chords, key of .+, \d+/\d+:', l)]
    if not secs: continue
    ia = [i for i, l in enumerate(L) if l == 'Song Stats'][-1]
    st = {lab: next((L[i + 1] for i in range(ia, len(L)) if L[i] == lab), None) for lab in ('Tempo', 'Chord Complexity', 'Melodic Complexity', 'Chord Prog. Novelty')}
    mm = re.search(r'Melody range across\n(\d+)\nsemitones\n([\d.]+)\nbeats/note', J); md = re.search(r'(\d+)%\nDiatonic\n(\d+)%\nChord Tones', J)
    keys = [re.match(r'.+ chords, key of (.+?), ', s).group(1) for s in secs]; d = collections.Counter()
    for s in secs: d += degs_of(re.match(r'.+ chords, key of .+?, \d+/\d+: (.+)', s).group(1))
    for cc in (c, 'all'):
        agg[cc] += d; X = S[cc]; X['nsec'].append(len(secs)); X['keychange'].append(len(set(keys)) > 1)
        X['dark'].append(any(re.search(r'minor|phrygian|dorian|aeolian|locrian', k, re.I) for k in keys))
        for k, v in st.items():
            try: X[k].append(float(v))
            except (TypeError, ValueError): pass
        if mm: X['range_st'].append(int(mm.group(1))); X['beats_per_note'].append(float(mm.group(2)))
        if md: X['diatonic'].append(int(md.group(1))); X['chordtones'].append(int(md.group(2)))
for c in ('battle', 'title', 'town', 'other', 'all'):
    X = S[c]
    if not X['nsec']: continue
    print('== %s n=%d 区間の数（中央）%.0f 調・旋法の替わり %.0f%% 短調・暗い旋法 %.0f%%' % (c, len(X['nsec']), np.median(X['nsec']), 100 * np.mean(X['keychange']), 100 * np.mean(X['dark'])))
    for k in ('Tempo', 'range_st', 'beats_per_note', 'diatonic', 'chordtones', 'Chord Complexity', 'Melodic Complexity', 'Chord Prog. Novelty'):
        if X[k]: print('   %-20s 四分位 %s' % (k, [round(float(np.percentile(X[k], q)), 1) for q in (25, 50, 75)]))
    tot = sum(agg[c].values()); print('   和音の度数：' + '、'.join('%s %.0f%%' % (k, 100 * v / tot) for k, v in agg[c].most_common(14)))
