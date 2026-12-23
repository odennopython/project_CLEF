"""出典の判定と台帳。python provenance.py → docs/16-sound.md の「出典」の節を書き直す
規則：投稿者が自分で録った・作ったと頁に書いてある物、または許諾の書類が中身を覆っている物だけを使う（商品に入るため）。他人の録音を載せ直した物は、元の頁で許諾を確かめられない限り使わない。
clips.find は、ここで USE になっていない名前を拒む（使えば組み立てが止まる）"""
import json, os, re
H = os.path.dirname(os.path.abspath(__file__)); OGA = 'https://opengameart.org/content/'
# 1. OpenGameArt：頁の Licence 欄が CC0 で、投稿者自身の録音・制作と読める物。値＝根拠
OWN = {
 '15-vocal-male-strainhurtpainjump-sounds': '本人の声（説明文）', '20-sword-sound-effects-attacks-and-clashes': '本人がナイフ二本で録音（説明文）', '25-cc0-mud-sfx': '本人が泥で録音（説明文）', '40-cc0-water-splash-slime-sfx': '本人が制作（説明文）', '50-rpg-sound-effects': '同梱 license.txt に CC0', '75-cc0-breaking-falling-hit-sfx': '本人が制作（説明文）', '80-cc0-creature-sfx': '本人が制作（説明文）', '80-cc0-creture-sfx-2': '本人が制作（説明文）', '80-cc0-rpg-sfx': '本人が制作（説明文）', 'cc0-deep-monster-roar': '本人が制作（説明文）', 'dog-snarl-grunt-grumble': '本人の録音（本人の freesound 122183）', 'fantasy-weapons-and-apparel-sfx-library': '同梱 readme に CC0 と作者名', 'impact': '本人の素材（本人の freesound 54849・127449）から制作', 'liquid-bottle-drink-set': '本人の録音（説明文）', 'monster-sound-pack-volume-1': '本人が制作（説明文）', 'sea-and-river-wave-sounds': '本人がヴィスワ川で録音（説明文）', 'storm-arwen-2022': '本人の録音（説明文）', 'swish-bamboo-stick-weapon-swhoshes': '本人の録音（説明文）', 'water-splash-and-sand-footsteps': '本人の録音（説明文）', 'waterflow-sound': '本人の録音（説明文）', 'wind1': '本人が PureData で合成（説明文）', 'zombies-sound-pack': '本人が制作（説明文）',
 '41-snow-shoe-steps': '録音者 Corsica_S から CC0 で出す許可を得たと頁と同梱 readme に明記', '42-snow-and-gravel-footsteps': '録音者 Corsica_S から CC0 で出す許可を得たと頁と同梱 readme に明記'}
# 2. 使わない物。値＝理由
NO = {
 '31-pings-and-metal-filing-sounds': '投稿者が自分で録った・作ったとの明言が頁に無い',
 '33-metal-clang-sounds-cast-iron-pans': '投稿者が自分で録った・作ったとの明言が頁に無い',
 '100-cc0-metal-and-wood-sfx': '投稿者が自分で録った・作ったとの明言が頁に無い',
 'chain-winch-sounds': '投稿者が自分で録った・作ったとの明言が頁に無い',
 'steam-release-sounds': '投稿者が自分で録った・作ったとの明言が頁に無い',
 'deep-bone-crackbreak-sfx': '投稿者が自分で録った・作ったとの明言が頁に無い',
 'footsteps-leather-cloth-armor': '投稿者が自分で録った・作ったとの明言が頁に無い',
 '20-rustles-dry-leaves': '「台所で録音」とだけあり、誰が録ったかの明言が無い',
 'dog-sounds': '「一部は録音機で録った」とだけあり、誰が録ったかの明言が無い',
 'windy-ambient-noise': '「未加工で渡す」とだけあり、誰が録ったかの明言が無い',
 '35-wooden-crackshitsdestructions': '中身は independent.nu の音源集の載せ直し。元の許諾を開けない', '37-hitspunches': '同上（independent.nu）', '8-wet-squish-slurp-impacts': '同上（independent.nu）', '5-break-crunch-impacts': '同上（independent.nu）', 'stone-door': '「別の CC0 の石の音を加工した」とあるが、元が書かれていない', 'breaking-rock': 'freesound 109360（SoundCollectah）の加工。元の頁を開けない', 'iron-door': 'freesound 319324（forseti1121）の加工。元の頁を開けない', 'moving-boulder': 'freesound 513236・522099 の加工。元の頁を開けない', 'tree-creaking': 'Department64 の録音の載せ直し。元の頁を開けない', 'beach-ocean-waves': 'freesound 18363（jasinski）の切り出し。元の頁を開けない', 'water-waves': 'freesound 11505（transitking）の切り出し。元の頁を開けない', 'fantozzis-footsteps-grasssand-stone': 'freesound の Fantozzi の載せ直し。元の頁を開けない', 'bear-growls': '米国魚類野生生物局の音とあるが、元の頁を確かめていない', '6-short-water-splashes': 'pdsounds の載せ直し。「許諾なし＝公有」とだけある', 'heartbeat-single-sound': '録音者の記載が無く、載せ直しの疑い', 'breathing-tired': '「誰かの息」とだけあり、録音者が分からない', 'solo-seagull-sound-effects': '「切り出した」とあり、録音者が分からない', 'fire-crackling': '録音者の記載が無い（同じ投稿者は他人の素材も載せる）', 'cc0-nature-rain-water-ambiences-11-long-field-recordings-%C2%B7-52-min': '他人の野外録音の編集盤。盤そのものの「CC0」表示は根拠にしない。元の頁を確かめた 03〜07 の5本だけを上の表の扱いで使い、残りは使わない', 'australwaves': '上の別名',
 'equipment-clicks-ii': '本人の制作と読めるが、確かめ切れていない', 'different-steps-on-wood-stone-leaves-gravel-and-mud': '録音者の記載が無い', 'ice-breakingshattering': '録音者の記載が無い', 'walking-on-snow-sound': '録音者の記載が無い', 'wind': '録音者の記載が無い', 'object-dropping-into-water-0': '録音者の記載が無い', 'ocean-splash': '録音者の記載が無い', 'ripping-into-meat': '録音者の記載が無い', 'fireplace-sound-loop': '録音者の記載が無い'}
# 3. radio aporee（archive.org）：録音者が一件ごとに許諾を選んで載せた野外録音。使うのは archive.org の licenseurl が public domain の物だけ
APO = H + '/aporee.json'
def allowed(slug): return slug in OWN or slug.startswith('aporee_') and slug in {o['slug'] for o in json.load(open(APO))}
def table():
    S = {o['slug']: o for o in json.load(open(H + '/sources.json'))}; A = json.load(open(APO)) if os.path.exists(APO) else []; o = []
    o += ['### 使う：OpenGameArt（許諾を確かめた場所＝各頁の License 欄。どれも `CC0`）', '', '| 素材 | 録った人・作った人 | 許諾 | 本人の物と読んだ根拠 | 確かめた時刻 |', '|---|---|---|---|---|'] + [f"| [{S[k]['title'] or k}]({OGA}{k}) | {S[k]['author']} | {'・'.join(S[k]['licences'])} | {v} | {S[k]['checked']} |" for k, v in sorted(OWN.items()) if k in S]
    o += ['', '### 使う：楽器の録音', '', '| 素材 | 録った人・作った人 | 許諾 | 確かめた場所 |', '|---|---|---|---|', '| [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) | Versilian Studios（録音 Sam Gossner・Simon Dalzell、切り出し Elan Hickler） | CC0 1.0 | リポジトリの [LICENSE](https://raw.githubusercontent.com/sgossner/VSCO-2-CE/master/LICENSE) 全文 |', '| [VCSL](https://github.com/sgossner/VCSL) | Versilian Studios と寄稿者 | CC0 1.0 | リポジトリの [LICENSE](https://raw.githubusercontent.com/sgossner/VCSL/master/LICENSE) 全文と README の「Essentially it\'s Public Domain… even make commercial software」 |']
    o += ['', '### 使う：野外録音（radio aporee／archive.org。録音者が一件ごとに公有を選んだ物）', '', '許諾は archive.org の各頁の `licenseurl`（Public Domain Mark 1.0）で確かめた。CC0 ではなく「公有の印」である。録音者本人の投稿だが、印は法的な放棄の文書ではない点が CC0 と違う。音の実体は OpenGameArt の編集盤の写しで、中の札から元の頁を特定した（`tools/sound/aporee.py`）。', '', '| 素材（元の頁） | 録った人 | 許諾 | 元の頁を特定した手がかり | 使い道 | 確かめた時刻 |', '|---|---|---|---|---|---|'] + [f"| [{a['title'][-80:].replace('|', '/')}](https://archive.org/details/{a['id']}) | {a['creator']} | [{a['lic'].split('org/')[-1]}]({a['lic']}) | {a['how']}（編集盤の {a['file']}） | {a['use']} | {a['checked']} |" for a in A]
    o += ['', '### 使わない（調べて外した物）', '', '| 素材 | 外した理由 |', '|---|---|'] + [f"| [{k}]({OGA}{k}) | {v} |" for k, v in sorted(NO.items()) if k != 'australwaves']
    return '\n'.join(o)
if __name__ == '__main__':
    p = H + '/../../docs/16-sound.md'; t = open(p).read() if os.path.exists(p) else '# 音\n\n<!--出典-->\n<!--/出典-->\n'; t = re.sub(r'<!--出典-->.*?<!--/出典-->', lambda m: '<!--出典-->\n' + table() + '\n<!--/出典-->', t, flags=re.S); open(p, 'w').write(t); print('使う', len(OWN), '野外', len(json.load(open(APO))) if os.path.exists(APO) else 0, '外す', len(NO))
