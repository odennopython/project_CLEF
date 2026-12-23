from c import *
# 出来事の跡が読める物を足す（一つずつ、その場所の話の続き）。最後の | は無い
EX=dict(
kuchi='cairn 8,-8,.4,.9 | banner -12,8,1.6,.8;rz=.25 | crates -15,-3,.7,.7 | bones -9.5,-5,.8,.8 | net_rack 6,-10,1.5,.7',
m_warito='crates 1.6,5.8,.4,.5 | pew -4,5,1.2,.7 | net_rack 8,-6,.8,.7 | torch 3,-1.6,0 | log_a -7,-6,.6 | crates 9,1,1.6,.7',
m_otoshi='gantry -10,-8,.2,.7 | log_b 5,6,.6 | crates -9,7,1.2,.8 | tent 11,4,4.4,.8 | chain_post 5,-9,.5,.8',
m_nabe='lantern_post -11,-5,.4 | log_a 4,5,1.2 | coffin 9,-3.6,.6,.8',
m_kaimen='chain_post -9,-9,.7,.8 | hulk -14,9,.5,.7,.9 | rock3 4,-9,0,1.1 | coral_b 10,1,1.1,.8 | bones -4,9,.7',
m_kaze_ido='pew 9,-3,4.4,.8 | well -9,-9,.3,.8 | crates 13,-5,.6,.7 | barricade 10,8,.8,.7 | grave -12,1,.4,.7',
m_haicho='crates -9,-9,.9,.8 | crates 2,-10,.3,.7 | chain_post 11,-2,.6,.9 | cart -13,3,1.8,.9 | barricade 9,10,.6,.8 | grave -11,-4,.2,.7',
m_kazeana='rock1 0,-9,.6,1.7 | net_rack 11,-7,1.5,.7 | pew -10,1,1.6,.7 | tree -8,-9,.4,.8',
m_kushi='gantry 1,8,1.4,1,1.2 | stub -7,-5,.4,.6,.4 | lantern_post 5,1,.7 | crates -11,3,.6,.7',
m_kakikae='grave 4,-1,.4,.6 | log_a -5,3,.9',
m_futae='tent -8,7,2.4,.8 | crates -1,7,.3,.8 | chain_post -9,-8,.6,.8 | log_b 10,-4,1.1 | cairn 0,-9,0,.8',
m_dekunobo='statue -7,4,2,.5 | statue 6,-7,5.6,.5 | cart 11,-3,1.4 | well -11,-7,.4,.8 | tent -12,2,1.5,.9 | lantern_post 3,9,.4 | crates -8,9,.8,.7',
m_kagesumi='tent -7,-5,.8,.7 | well 8,6,.5,.7 | pew -3,8,2.8,.7 | crates 2,-8,.4,.6 | fountain -11,3,.2,.3',
m_hibiki='salt_pillar 2,-8,1,.26 | salt_pillar -9,0,2,.27 | salt_pillar 9,-4,3,.25 | crates -8,8,.5,.7 | pew 3,6,3,.7',
m_furui='crates -8,-3,.7,.9 | net_rack 9,-6,.6,.8',
m_kudari='cart 6,-6,2.4;rz=.6 | cart -7,-2,1.1;rx=.4 | crates -4,7,.8,.8 | tent 11,2,4.2,.8 | log_a 2,-8,.7',
m_kaigara='giant_anchor -11,-2,.8,.45,.8 | rock1 11,-7,1.2,1.4 | net_rack -5,8,1.2,.7 | coral_b 8,6,.4,.7 | bones 1,-10,.5',
m_rasen='wallb 0,9,.05,.8,1.4 | stub -9,2,.6,.9,.4 | stub 8,-6,1.2,.8,.4 | lantern_post -5,-9,.3 | pew 1,1.8,2.6,.6 | crates 7,3,.8,.7 | bones -2,3,.4,.7',
m_akaisuna='tent 0,-13,.1,.9 | crates -12,-6,.6,.7 | torch -4,-11,0 | torch 4,-11,0',
m_hibachi='crates -9,1,.9,.7 | log_a 4,-7,.4 | pew -2,2,2.9,.7 | net_rack 9,2,1.4,.7',
m_hashike='crates 7,-1,.5,.8 | chain_post -6,-6,.8,.8 | pew 1,6,3,.7 | net_rack 4,7,.2,.7 | barricade -9,1,1.4,.7 | rock3 6,7,0,.9',
m_tomeishi='rock1 -9,-7,.8,1.6 | rock1 9,-8,1.8,1.5 | crates -9,7,.6,.7 | lantern_post 6,6,.4 | tent -11,2,1.8,.8 | log_b 3,-10,.6',
m_hikishio='tent 9,-4,4.6,.7 | tent -10,5,1.6,.8 | crates 10,3,.8,.7 | boat -9,-7,2.2,.8 | banner 3,-12,.2,.6 | coral_a -4,10,.6,.7',
m_karakuri='cart 9,-6,1.3 | crates 9,1,.7,.8 | jetty -8,9,1.5,1,1.3 | net_rack -4,-9,.3,.7 | rock3 2,8,0,1',
m_yakibatake='rock3 5,2,0,.7 | crates -8,0,.8,.7 | pew 1,3.4,3,.7 | net_rack 9,-1,1.5,.7 | cart -10,-7,1,.9 | chain_post 3,-7,.4,.7',
m_haikabe='rock1 10,1,.6,1.5 | rock1 -10,-1,1.6,1.6 | crates -2,-7,.5,.6 | pew 2,-5,.8,.6',
m_hishaku='crates -4,-4,.3,.5 | crates 0,-1.6,.5,.5 | tent -11,5,2,.8 | grave 9,-8,.3,.7 | net_rack 3,8,.2,.7',
m_shiranami='wreck 9,6,1.4,.7,.9 | crates -5,-8,.5,.7 | rock3 -8,1,0,1.1 | bones 6,-1,.8,.8',
m_ushiburo='barricade 3,8,-.1 | crates 4,9,.5,.8 | tent 11,2,4.4,.9 | rock3 -6,-8,0,1.2',
m_sumiyama='lantern_post -4,8,.4 | log_a 2,-8,.8',
m_sakaime='pew -7,5,2.4,.7 | lantern_post 3,-8,.4 | bones 8,4,.4,.8',
m_yukata='rock1 -8,-7,.4,1.5 | rock1 8,-7,1.4,1.6 | cairn -10,3,0,.8 | cart 5,7,1.8 | lantern_post -4,6,.4 | log_b 0,8,1.4 | tent 14,-5,4.8,.8',
m_kagamidate='crates 9,3,.6,.8 | pew -4,6,2.8,.7 | tent 11,-7,5,.8 | log_a -8,2,.6 | stub 4,7,.6,.7,.4',
m_ibushi='net_rack 7,-5.4,.05 | cart -13,3,1.4 | crates 3,6,.9,.8',
m_hanekago='gantry 0,7,.2,.9 | crates 6,-8,.6,.8 | tent -10,-8,.8,.9 | chain_post -4,-6,.8,.9 | rock1 11,-7,.4,1.3 | grave 1,2,.3,.6 | whale_rib 10,6,.8,.4',
m_naminori='boat -10,1,1.1,.8;rz=.4 | crates -8,-7,.6,.7 | rock1 12,-8,1,1.4 | jetty 6,8,.1,.8,1.4',
m_kitanoshita='crates -7,-9,.7,.8 | boat 11,-4,.6,.8;rz=3 | pew 3,-10,.2,.7 | rock1 -12,2,.6,1.3 | rock3 8,-9,0,1.1',
m_hiuchi='stub -2,8,.4,.7,.4 | tent 10,6,4,.8 | log_a -9,-1,.9 | cart -10,-10,.6,.9',
m_hibuse='column_fallen 0,-10,1.6,.7 | crates -8,3,.6,.8 | tent 11,-1,4.6,.8 | rock1 -11,-9,.6,1.5 | stub 5,9,.4,.7,.4 | bones -5.4,4,.4,.7 | chain_post 8,-9,.8,.9',
m_netsuki='salt_pillar -3,-4,1,.22 | salt_pillar 3,-4,2,.2 | rock1 10,-3,.8,1.5 | lantern_post -8,8,.4',
m_dote='crates -8,6,.7,.8 | tent 9,8,3.8,.9',
m_makimodoshi='chain_post -5,8,.3,1 | stub 0,-9,.6,.8,.5 | rock1 10,1,.4,1.4 | crates 4,-9,.8,.6',
m_futokoro='pew -5,5,1.4,.7 | net_rack 5,5,.2,.8',
m_hodohodo='pew -6,1,.4,.7 | pew 6,1,5.8,.7 | crates 0,3,.6,.7 | rock1 -10,-8,.4,1.4 | rock1 11,-9,1.4,1.5 | cart 4,8,1.6 | lantern_post -8,6,.4',
m_tedama='slag 4,-2,.6,.7 | slag -1,2,1.6,.9 | rock1 -12,3,.6,1.5 | tent -11,-11,.6,.9 | crates 11,-3,.8,.8 | lantern_post 5,-11,.3 | barricade -4,9,.3 | statue 9,-6,3.6,.35',
m_ikitsugi='torch -5,-1,0 | pew -7,0,1.4,.7 | crates -9,6,.7,.7 | bones 6,-3,.3,.7',
m_kuwadate='chain_post -11,-5,.7,1.1 | crates 9,3,.9,.7 | barricade 2,9,.3,.8',
m_shio_hashira='rock3 -8,5,0,1.1 | rock3 9,3,0,1 | chain_post -7,-9,.4,.8 | pew 1,-5,.4,.6 | crates 9,-3,.8,.7 | boat -10,7,1.4,.8;rz=.3 | coral_b 3,8,.4,.7',
m_ochikaji='crates 10,1,.6,.7 | gate -8,8,1.2,.4,1.8;rz=1.2 | log_b 7,7,.5 | net_rack -8,-2,1.5,.7 | cairn 3,8,0,.8',
hinoshio='rock1 11,-9,.6,1.7 | rock3 -9,10,0,1.2 | bones 8,10,.4 | coral_b -12,4,1,.8',
iki='grave -4,12,.3,.6 | grave 4,13,.1,.6 | crates -6,-14,.5,.8 | rock3 8,6,0,1.1',
m_kanekiriba='crates 10,-3,.8,.8 | tent -11,4,1.6,.9 | net_rack 3,10,.1,.8 | pew -3,7,2.9,.7',
m_kakashi='statue -8,-6,.8,.5 | crates 7,6,.6,.7',
m_iruka='tent 11,9,4.2,.8 | bones -4,6,.5 | crates -9,-8,.7,.8 | cairn 5,-10,0,.8',
bell_susu='pew -2,5,2.8,.7 | crucible 7,-3,.4,.4 | stub 0,-6,.3,.6,.4',
bell_michi='pew -5,2,1.4,.7 | crates -6,-5,1.1,.7 | cairn 2,6,0,.8 | stub 7,-1,.6,.7,.5',
bell_tsuji='banner 0,-6,.2,.7 | pew 1,6,3,.7 | grave -6,-4,.4,.7',
bell_ware='crucible -7,-1,.4,.4;rx=2.7 | pew 2,5,2.8,.7 | crates 6,-1,.3,.6',
bell_kako='grave -6,-2,.4,.6 | grave -5.4,-4.4,.2,.6 | pew 0,5,3.2,.7 | cart 7,3,1.4,.9',
bell_fuchi='cairn 6,3,0,.8 | rock3 -6,1,0,1 | pew -3,-5,.6,.7 | grave 5,-1,.3,.6',
bell_kama='slag -6,-4,.8,1.1 | rock3 -3,6,0,1 | bones 4,5,.4,.7 | chain_post 6,1,.6,.7',
bell_iso='coral_b -6,-4,1.2,.6 | pew 1,6,3,.7 | grave 6,4,.3,.6',
bell_owari='coral_a 7,2,.6,.6 | slag -7,3,.6,.7 | pew 2,-5,.4,.7',
bell_hone='crates 7,-4,.9,.7 | barricade -6,-6,.8,.7 | grave -7,0,.4,.7',
bell_shimo='campfire -3,4,0 | pew -6,-1,1.5,.7 | ice_wall 5,-8,.2,.25,.3',
bell_kita='wallb -7,-6,.6,.7,.8 | stub 7,-5,.8,.9,.4 | rock3 6,5,0,1 | grave -8,4,.3,.7',
bell_kaze='net_rack -7,2,1.3,.7 | rock3 7,-1,0,1 | pew 2,-6,.2,.7',
bell_hi='cairn 6,-3,0,.8 | grave -7,-3,.3,.7 | torch 2,4,0',
bell_hitomi='salt_pillar 6,-5,0,.25 | crates -7,-3,.7,.7 | grave 2,-7,.2,.6',
bell_gake='grave 5,-2,.3,.7 | pew -3,-5,.3,.7 | net_rack 7,2,1.4,.7',
bell_kata='crucible 0,6,.3,.5 | net_rack 6,-6,.6,.7 | pew -7,-1,1.5,.7',
bell_nami='coral_b 7,-2,.6,.7 | grave -6,-1,.4,.6 | crates -4,6,.8,.7',
bell_ura='net_rack 6,2,1.4,.7 | pew -2,5,2.9,.7 | boat -7,4,.6,.7',
bell_koshi='crates 6.5,2,.9,.7 | pew -5,-4,.4,.7 | lantern_post -6,2,.4 | torch 3,5,0 | grave 6,5,.2,.6 | cart -7,-7,1.2,.8 | crucible 7,-7,.4,.4',
bell_niage='crates -6,2,.9,.8 | crates 5,-3,.3,.7 | crates 6,3,1.4,.6 | lantern_post -5,5,.4 | pew 3,5,3,.7 | cart 0,-6,1.5,.8 | net_rack 7,0,1.5,.6',
b_hien='''crates -19,-10,.6,.8 | crates -19,-8,1.2,.7 | pew -19.5,1,1.5,.8 | pew -19.5,-2,1.6,.8 | net_rack 19,4,1.5,.8 | well 19.5,-8,.4,.9 | grave -8,-20,.3,.8 | grave -5,-20.5,.1,.7 | grave -2,-20.2,.2,.6
barricade -11,19,.1 | barricade 8,19.5,-.1 | tent 19,14,4.4,.9 | crates 16,18,.6,.8 | log_b -19,12,1.2 | stub 6,-20,.2,.8,.4 | cairn 19,-15,0,1''',
b_futa='''crates -17.5,-4,.5,.9 | cart 18,-7,1.6 | cart -18,8,1.4 | slag 13,17,.6,.9 | slag -9,17.5,1.2,.8 | pew -5,17.5,3.1,.8 | pew 6,17.5,3.0,.8 | grave -16,14,.3,.7 | grave 16,14.5,.2,.7
well 18.5,6,.4,.9 | net_rack 18,10,1.5,.8 | crates 5,-18,.3,.8 | chimney -9,-19,.2,.4,.4 | chimney 9,-19,.4,.38,.4''',
b_hachi='''salt_pillar -17,-1,1,.3 | salt_pillar 17.5,0,2,.34 | salt_pillar -12,-17,3,.3 | salt_pillar 12,-17.5,4,.33 | salt_pillar -17,9,5,.28 | salt_pillar 18,-9,6,.3 | salt_pillar 4,-18,1,.27 | salt_pillar -4,-18,2,.3
bones 16,9,.5 | bones -5,17.5,.8 | tent 9,18.5,3.4,.9 | crates 13,17,.8,.7 | grave -15,16,.4,.7 | torch 6,18,0 | log_a -17,13,.7''',
b_dora='''crucible -19,4,1.4,.7;rx=2.6 | crucible 19,5,2.6,.6;rx=2.7 | crucible -12,-18,.4,.8;rx=2.6 | crucible 12.5,-18,1,.7;rx=2.7 | grave -9,-18.5,.3,.7 | grave 9,-18,.2,.8 | grave 0,-20,.1,.9
pew -7,18,3.1,.8 | pew 7,18.4,3.0,.8 | cart -19,12,1.2 | crates 18,-13,.5,.8 | torch -4,-18.4,0 | torch 4,-18.4,0 | tree 19,-17,.6,.9 | bones -14,17,.4''',
b_kyo='''cart -20,8,.8;rz=.5 | cart -19,-12,2.2;rx=.4 | crates -20,3,.7,.8 | barricade 5,20.5,.1 | barricade -6,20.6,.2 | lantern_post 19,-9,.4;rz=.3 | net_rack -8,-20,.1,.8 | stub 9,-20,.4,.9,.5 | stub 4,-20.5,1,.7,.5
bones -19.5,-3,.8 | bones 10,20,.3 | grave 19,17,.3,.7 | whale_rib 21,8,1.5,.5 | tent -16,19,2.4,.9 | log_b 16,-19,.7''',
b_tako='''net_rack 21,8,1.5,.8 | net_rack -21,-7,1.6,.8 | crates -19,-15,.6,.8 | crates 20,-15,1.2,.8 | tent -10,20,2.8,.9 | tent -5,21,3.2,.8 | campfire -7,18.8,0 | cart 20,14,1.4 | pew 6,20,3.1,.8
boat 21,-6,1.2,.9 | cairn -21,13,0,1 | gantry -8,-20.5,1.57,.9 | lantern_post 9,-20,.4''',
b_yama='''rock1 16.5,-6,.8,1.6 | rock1 -11,-17,1.6,1.7 | basalt 16,8,2.2,1 | basalt -17,10,.6,1.1 | column_fallen -4,16.5,1.5,.9 | column_fallen 6,16.8,1.6,.8 | stub 13,-15.5,.4,1,.4 | crates -18,-3,.6,.8
grave -8,-15.6,.4,.7 | grave 4,-15.8,.2,.8 | grave 7,-15.4,.3,.6 | lantern_post -16,-6,.4 | chain_post 17,0,.6,1 | bones 10,15.4,.4 | cart -17,16,.9 | tent -9,19,2.9,.9''',
b_ushi='''cart -19,-9,1.4;rz=.5 | cart 19.5,8,1.7;rx=.3 | slag -19,-3,.4,1 | slag 19,-8,1.4,1 | slag 0,18.5,.8,1.1 | column_fallen -8,18,1.5,.7 | column_fallen 7,18.4,1.6,.7 | chain_post -13,-18,.4,.9 | chain_post 13,-18,1,.9
crates -19,8,.7,.8 | tent 14,18,3.8,.9 | well -14,18,.4,.9 | barricade 4,-17.6,.1 | bones 18,-14,.5 | lantern_post -20,0,.4''',
b_odori='''tent -18,-6,1.2,.9 | tent 18.5,3,4.9,.9 | pew -17,7,1.7,.9 | pew -17.4,10,1.8,.9 | pew 17,10,4.5,.9 | pew 17.4,13,4.4,.9 | crates -13,-18,.4,.8 | cart 14,-18,1.2 | fountain 0,-18.5,.1,.4
banner -6,17.6,.2 | banner 6,17.6,.1 | lantern_post -12,17,.4 | lantern_post 12,17,.6 | gantry 0,20,1.57,.8''',
b_yado='''crucible -20,8,.7,.8;rx=2.8;y=1.9 | hulk 20,12,1.1,.8,.9 | wreck -20,-3,.6,.8,1.4 | chain_post 20,-6,.3,.9 | chain_post -12,-19,.9,.8 | coral_a 9,-19.6,.6,.9 | coral_a -20,14,1.4,.8 | coral_b 20,6,.8,.9 | coral_b -4,19.4,.2,.8
boat 12,19.5,.7,.9;rz=.3 | bones 4,20,.6 | rock3 -15,-19,0,1.3 | rock3 14,-19,1,1.2 | jetty 0,22,.05,1,.6 | net_rack 21,1,1.4,.8 | crates -14,19,.5,.7''',
b_shira='''pew -13,18.5,3,.8 | pew -9,18.8,3.1,.8 | pew -5,18.6,3.2,.8 | pew 4,18.7,3.1,.8 | pew 8,18.5,3,.8 | grave 12,18,.2,.7 | crates -18,-7,.5,.8 | crates 18,7,1.2,.8 | rock1 -18,-13,.4,1.4
rock1 18,-13,1.4,1.5 | chain_post -4,-18.5,.4,.8 | chain_post 5,-18.5,.8,.8 | coral_b 13,-17,.6,.8 | coffin 18.5,13,.4 | boat -13,-19,2.4,.8;rz=2.9''',
b_kata='''crates -18,-5,1.6,1.1 | crates 18,-4,1.5,1.1 | crates -18,4,1.5,1 | net_rack 17.5,12,1.5,.8 | cart -17,14,1.1 | gantry -17,-18,1.57,1 | crucible 11,-18,.4,.8 | crucible 15,-17.6,1,.6 | pew -7,18,3.1,.8 | pew 5,18.2,3,.8
lantern_post 13,17,.4 | grave -12,18,.3,.7 | statue 19,3,4.7,.7 | log_a -18,10,.8''',
b_yashi='''wallb -14,8,1.4,.6,.5 | wallb 14,6,1.7,.6,.5 | stub -8,17,.4,.8,.4 | stub 6,16.6,1,.8,.4 | crates -17,-3,.6,.8 | tent 18,3,4.6,.9 | grave 8,-15.8,.2,.8 | grave 4.6,-16,.1,.7 | grave -5,-15.8,.3,.7
spear -10,-15.4,.2,1;rx=.2 | spear -8.6,-15.6,.4,1 | spear 11,-15.5,.3,1;rx=-.2 | chain_post -20,2,.4,.9 | rock1 20,-5,.8,1.4 | cairn 0,17.4,0,1''',
b_sakai='''whale_rib -19.5,4,1.5,.5 | whale_rib -19,-3,1.6,.55 | coral_b -12,-18,.4,.9 | coral_a -7,18.6,1.1,.8 | bones -18,12,.5 | basalt 19.5,-3,.6,.9 | basalt 19,11,1.4,.8 | slag 12,-18,.8,1.1 | slag 8,18.4,.4,1
grave -4,-18.4,.2,.8 | grave 4,-18.4,.3,.8 | tent 17,17,4,.9 | lantern_post -3,18,.4 | crates 19,-11,.7,.8''',
b_tsura='''ice_wall -18,-6,1.4,.3,.4 | ice_wall 18.5,-6,1.7,.35,.4 | rock1 -17,-14,.4,1.4 | boat -18,6,.9,.9;rz=2.8 | crates 18,5,.6,.8 | crates -11,-17,.4,.8 | tent 9,17.6,3.4,.9 | tent 4,18.4,3.1,.8 | campfire 7,15.6,0
grave -7,-17,.2,.8 | grave 9,-17.4,.1,.8 | pine_dead 20,14,.4,.7 | net_rack -11,17,.2,.8''',
b_kana='''crates -18,-6,.8,.9 | cart 18.5,6,1.5 | crucible 6,-19,.4,.7 | crucible -7,-19.4,.8,.6 | anchor -17.5,3,.4,1.3 | anchor -18,5,1,1.1 | sword 17,-9,.4,1.1;rx=.2 | axe 17.6,-7,.8,1.1 | pew -6,17,3.1,.8 | pew -2.6,17.2,3,.8
pew 4,17.1,3.1,.8 | grave 17,14,.3,.7 | well -17,14,.4,.9 | slag 13,17,.6,.9''')
for k,v in EX.items():
    q=next(s for s in SITES if s['id']=='kuro_'+k); q['build']+=B(v,k+'x2')
