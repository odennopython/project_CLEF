# 前後を、iPhone の画素のまま（2556×1179）上下に並べる
import os
from PIL import Image
L=[('1_akarui_oshita','p2/p_mae_osu-hiru','p_ato_osu-hiru'),('1_kurai_oshita','p2/p_mae_osu-fune','p_ato_osu-fune'),('2_akarui_fuda','p2/p_mae_use-hiru','p_ato_use-hiru'),('3_akarui_shirase','p2/p_mae_tip-hiru','p_ato_tip-hiru'),('4_akarui_shina','p_mae_item-hiru','p_ato_item-hiru'),('5_akarui_tochi','p_mae_area-hiru','p_ato_area-hiru'),('6_nushi','p2/p_mae_boss-nushi','p_ato_boss-nushi'),('7_kurai_tatakai','p_mae_fight-fune','p_ato_fight-fune'),('8_hitori_mukiau','mae/m_h1','ato/m_h1'),('8_hitori_ataru','mae/m_h2','ato/m_h2'),('8_hitori_kiru','mae/m_h4','ato/m_h4'),('9_kane','mae/m_belluse','ato/m_belluse')]
for n,a,b in L:
    a,b=[Image.open(f'ga/{x}.png').convert('RGB') for x in (a,b)]; c=Image.new('RGB',(2556,1179*2+24)); c.paste(a,(0,0)); c.paste(b,(0,1203)); c.save(f'narabe/{n}.jpg',quality=93)
