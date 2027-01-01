const g=__g,A=g.arms9,S=A.S,O=[],T=JK.txt; g.yasu9();await nap(500);O.push(['一時停止',T(document.getElementById('yasu'))]);document.querySelector('#yasu')&&0;
for(const [t,n] of [['w','武器'],['t','盾'],['y','防具'],['c','お守り'],['m','持ち物']]){g.gear9(t);await nap(400);const B=()=>[...document.querySelectorAll(t==='m'?'#gear .gm button':'#gear .sg button')];for(let i=0;i<B().length&&i<14;i++){const b=B()[i];b.click();await nap(60);O.push([n,T(document.querySelector('#gear .sr')??document.querySelector('#gear'))])}}
return O.map(q=>q.join('\t')).join('\n')+'\n'+JSON.stringify([S.own,S.charmOwn,S.yOwn]);
