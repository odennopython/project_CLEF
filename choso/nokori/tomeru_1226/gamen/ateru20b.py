# ateru20b：残響への筋に、暗い縁を足す（明るい砂でも読めるように）。金の筋は変わらない（iro 0）
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tool')); from atemono import Ate
a=Ate(); r=a.r; U='js/guide.js'
r(U,"W*mix(1.8,2.8,iro)","W*mix(1.8,4.6,iro)")
r(U,",iro)*a*3.1,min(a*.85,.9)); /* iro 1：残響の、冷えた色 */",",iro)*a*mix(1.,exp(-q.y*q.y*7.)*1.15,iro)*3.1,min(a*mix(.85,1.15,iro),.9)); /* iro 1：残響の、冷えた色。縁は暗い */")
a.owari('ateru20b')
