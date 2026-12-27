# 四稿：題名『DROVVN』と、世界の言葉の軸（kotoba3.py の後）。docs/44-sense.md
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import ji
d=sys.argv[1]; miss=[]
def r(fn,L):
    p=d+'/'+fn; s=open(p,encoding='utf8').read()
    for a,b in L:
        if a not in s: miss.append((fn,a[:80])); continue
        s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
g=lambda c: ji.line('yuji-syuku','400',c,1000)[0]
r('game.js',[
 ("'魂は鐘のもとで力に変わる'","'鐘のもとで、名残は力になる'"),("/^(魂|鐘|","/^(名残|鐘|"),("s: '魂を取り戻す'","s: '名残を取り戻す'"),("name: '魂', text: ''","name: '名残', text: ''"),
 ("'六つの地の主を討て'","'死にきれぬ主が、六人いる'"),("f.calm ? '成仏' : '撃破'","f.calm ? '葬' : '討'"),("if (a === '撃破' || a === '成仏') {","if (a === '討' || a === '葬') {"),
 ("const JI = {};","const JI = { 討: '"+g('討')+"', 葬: '"+g('葬')+"' }; // 倒した時の一字。書体は Yuji Syuku（OFL 1.1）"),
 ("if (JI[a]) { for (const [k, n] of [['ji', ''], ['tb', '_t']]) { const m = new Image(); m.className = k; m.alt = ''; m.src = `assets/ui/${JI[a]}${n}.svg`; h.append(m); } } else","if (JI[a]) { h.className = 'hitoji'; h.innerHTML = `<svg viewBox=\"-20 -20 1040 1040\" aria-label=\"${a}\"><path d=\"${JI[a]}\"/></svg>`; } else"),
 ("cam.pitch = .34; cam.intro = 6.2;","cam.pitch = .34; cam.intro = 6.2; jobun();"),
 ("// 土地の名：地方と、大きな所","""// 序文：初めて始めた時だけ、三行。触れれば消える
const JO = ['海が退き、沈んだ国が現れた', '溺れた者たちは、死にきれずにいる', '名を知り、葬れ'];
function jobun() { const e = document.createElement('div'); e.id = 'jobun'; document.body.append(e); if (!e.animate) { e.remove?.(); return; } let i = 0, shut = 0; const owari = () => { if (shut) return; shut = 1; e.style.opacity = 0; setTimeout(() => e.remove(), 700); }; KO.end = T + 9; const next = () => { if (shut) return; if (i >= JO.length) return owari(); e.textContent = JO[i++]; e.animate([{ opacity: 0 }, { opacity: 1, offset: .22 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { duration: 2900, easing: 'linear' }); setTimeout(next, 2900); }; setTimeout(next, 700); setTimeout(() => addEventListener('pointerdown', owari, { once: true }), 1200); }
// 土地の名：地方と、大きな所"""),
 # カメラをもう一段引く（オーナー、2026-12-27「カメラはもっと引きでもいい。スマホだと画面が小さいから」）
 ("6.4 - 2.9 * cam.tg","7.9 - 4.4 * cam.tg"),("['dist', 'カメラ距離', [0, '標準'], [1.2, '遠め'], [-1.1, '近め']]","['dist', 'カメラ距離', [0, '標準'], [1.6, '遠め'], [-1.5, '近め']]"),("? .9 + clamp(((boss.h ?? 3) - 2) * .45, 0, 1.6) : 0)","? -.4 + clamp(((boss.h ?? 3) - 2) * .45, 0, 1.6) : 0)"),
])
r('gear.js',[("t === 'zan' ? '魂' ","t === 'zan' ? '名残' ")]); r('mado.js',[("'必要な魂'","'必要な名残'")]); r('creatures.js',[("鵜に魂を盗られた","鵜に名残を攫われた")]); r('creatures_beasts.js',[("獺に魂を盗られた","獺に名残を攫われた")])
r('watashi.js',[("魂 ${(S.echo","名残 ${(S.echo"),("`魂 ${t}`","`名残 ${t}`"),("'魂が足りない'","'名残が足りない'")])
r('map.js',[("討った主　","葬った主　")]); r('owari.js',[("p.textContent = '海鳴り'",'''p.innerHTML = '<div class="drv">' + (document.querySelector('#dai')?.innerHTML ?? 'DROVVN').replace(/clip-path="[^"]*"/, '') + '</div>\'''')])
M={'灯台守ハルヴァン':'消えずの灯 ハルヴァン','盲目のオルス':'鐘聴きのオルス','双子の騎士':'水鏡の双騎士','火守りのカグラ':'炉抱きのカグラ','巨漢ウロ':'底荷のウロ','船長シグレ':'帰らずのシグレ'}
for fn in ('guide.js','lords.js','foes.js','stand.js','michishirube.js'):
    p=d+'/'+fn; s=open(p,encoding='utf8').read()
    for a,b in M.items(): s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
if miss: print('当たらない',len(miss)); [print('  ',*m) for m in miss]
