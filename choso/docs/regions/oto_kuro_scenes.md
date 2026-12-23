# 王都と黒砂の野を埋める場面

`tools/fill.py oto kuro` が置く場面の一覧。場面の中身は `tools/fill/oto.py`・`kuro.py`・`okbase.py`、山の共通の場面は `yama_kyo.py`（山の班）。この表は `design/regions/oto_src/scenes_doc.py` が書く。

書いてある事は設計で、ゲームの絵で確かめた印ではない。

## 段々の王都（場面 64種・置いた数 349、ほかに歩く出会い 45）

| 場面 | 数 | 遠くから見える物 | 起きた事 | する事 | 見返り | 敵 | 主な部品 |
|---|---|---|---|---|---|---|---|
| m_dandan（中） | 2 | 三段に積みかけた、四角い石の山 | 一段ごとに、積んだ者の寝床と墓が残る。上の段ほど、墓の方が多い | 三段を攻め登る | 頂の墓の武具 | resident・knight・elite | v_ishi_35・v_step_24・grave_ringstone・rubble_small・bed・wan |
| m_futago（中） | 2 | 二つの岩の台を継ぐ、高い吊り橋 | 下の段と上の段の境に立つ二つの岩。橋を先に渡った方の段が、その年の水を取る。今年はどちらも、真ん中で止まっている | 岩を登り、揺れる橋の上で一対一・落ちて下を回る | 高い方の岩の塔の武具 | axe・spear・elite・archer | rope_tangle・shield_broken・kutsu・bones・rubble_small・lantern_post |
| m_hayashi（中） | 2 | 丘を覆う枯れ木の林と、舞う鴉 | 石工が、死んだ仲間の数だけ木を植えた丘。水が塩に変わって、木は一晩で枯れた | 木の間の追っ手をかわす | いちばん古い木の根もとの武具 | hound・resident | tree_a・pine_dead・grave_ringstone・tree_b・grave_slab_broken・grave_plank |
| m_kaonooka（中） | 1 | 丘の上の、家ほどもある石の顔 | 王の顔だけを彫って、体を彫る前に水が止まった。下の段の者は、年に一度、睫毛を一本ずつ削りに来る | 足場を登って額へ・額から飛ぶ | 額の上の武具 | axe・archer・knight | slab_a・grave_ringstone・colossus_head・watch_wood・crane_frame・boulder_e |
| m_mihari（中） | 2 | 丘の上に残った石の塔 | 丘の塔で、下の段の者が登って来ないかを見張った。登って来たのは、水だった | 塔の中の段を登る・頂から飛ぶ | 塔の屋上の武具 | spear・axe・archer・resident | boulder_e・rubble_small・slab_a・stub・v_tower・wall_dry |
| m_sotokabe（中） | 2 | どこにもつながらない城壁の一角 | 都を広げるための外の壁。一角だけ出来て、内側に入る町は、とうとう来なかった | 壁の上の歩廊へ登る | 歩廊の端の武具 | axe・spear・resident・archer | log_a・rubble_small・boulder_b・stone_carry・citywall・citywall_ruin |
| m_suido（中） | 1 | 途中で切れた水道橋の列 | 上の段へ水を引く橋。あと三つで届く所で、銭でなく人が尽きた | 橋脚の間で戦う・登って渡りを跳ぶ | いちばん高い橋の下に隠した武具 | axe・spear・resident | viaduct_arch・rubble_small・slab_a・oke_broken・stone_carry・log_a |
| m_wareiwa（中） | 1 | まん中で割れた、大きな岩の台 | 上の段の礎にするはずだった岩。割った夜に、まん中から水が出て、石工は全員その底に居る | 狭い割れ目で一対一・上から落とす石 | 割れ目の奥の武具 | knight・resident・spear | kusabi・cliff_a・wall_dry・boulder_c・oke_broken・bones |
| m_yashiki（中） | 3 | 屋根の落ちた町家の一角 | 三軒がひと続きの町家。二階から二階へ板を渡して暮らし、一軒が落ちた夜に、全部が下へ引かれた | 部屋から部屋へ戦い登る | 二階に残った武具 | axe・resident・spear・hound・funamushi | chair_broken・rubble_small・shutter_fallen・wall_dry・plank_single・clothes |
| arai_nuno | 5 | 坂を流れる長い布と、灯の柱 | 血の落ちない布を洗う溜まり。乾いた布が、坂の下まで道のように流れている | 布の間で戦う | 洗い桶の底 | laundress・resident | mooring_post・tub・tarai・nuno・lantern_post・tenbin |
| chaya | 6 | 坂の茶店の煙 | 坂の茶店。客は席に着いたまま、注文の順だけを待っている | 座った背を襲う | 払われた銭 | axe・spear | v_ishi_2_b・v_ishi_2・rope_tangle・oke_broken・v_gutter_2・stall_a |
| gaikotsu_nimotsu | 5 | 道の上で舞う鴉と、傾いた荷車 | 荷獣が力尽きた所で、列も止まった。荷を捨てれば助かったのに、誰も縄を解いていない | 漁る者の背を襲う | 封をした荷 | axe・bonegull | kutsu・bone_beast・trunk・v_gutter_2・sign_post・clothes |
| gake_hokora | 7 | 崖の中ほどで、はためく布 | 崖に刻んだ小さな祠。落ちた石工の数だけ、祈りの布が結んである | 登る | 供え物。棚から下の段が見渡せる | resident・bonegull | prayer_strips・mooring_post・shrine_small・slab_a・candles・ladder_fallen |
| gareba | 6 | 土の中から突き出た屋根と、舞う鴉 | 崩れた段の土が、一軒を屋根まで埋めた。家族は中から、屋根を破って出ようとした | 屋根に登って戦う | 屋根裏の手鏡 | resident・spear・gutterbeast | plank_single・boulder_d・boulder_e・branch_1・v_ishi_1・slab_a |
| hashira_tate | 2 | 傾いて立つ大柱 | 柱を立てる途中で終わりが来た。石負いは、最後の一本を起こしに来る者を待って眠る | 大物と戦う | 柱の下の札 | axe・giant | log_a・v_ishi_2_b・nomi・wall_dry・rubble_small・v_ishi_2 |
| hitsugi_retsu | 5 | 坂に並ぶ棺の列と、その頭の灯 | 上の段の籠が止まり、順番待ちの棺が坂に溜まった。弔い女が、先頭の髪だけを梳き続ける | 忍び寄る | 棺の中の餞別 | mourner・axe・spear | v_ishi_2_b・v_ishi_2・rope_tangle・kutsu・v_ishi_1・coffin |
| inu_zuka | 6 | 枯れ木の下の塚を、輪になって回る影 | 主人の帽子と靴を集めた塚。犬はまだ、足りない片方を探しに出る | 群れと戦う | 塚の底の手袋 | hound | helmet・kutsu_k・soil_mound・branch_1・shoe_one・tebukuro |
| ishi_hiki | 7 | 坂の途中で止まった大石と、号令の旗 | 大石を載せた橇の綱が切れ、曳き手は綱の形に倒れたまま。頭だけがまだ号令の位置に立つ | 戦う | 頭の持つ曳き賃 | elite・axe | log_a・bones・v_ishi_2・helmet・kutsu・rope_tangle |
| kago_ochi | 4 | 谷底の壊れた籠と、鎖の柱 | 水籠が谷へ落ち、鎖だけが籠を探して這っている | 足もとの鎖と戦う | 籠番の刻み棒 | chainworm・axe | rubble_small・rope_tangle・chain_line・slab_a・clothes・plank_single |
| kane_ware | 3 | 坂に散った大鐘と、煙 | 鐘を運ぶ車が坂で折れ、鐘は割れた。霧鐘の子が、割れ目に手を入れて舌を探している | 仲間を呼ばれる前に倒す | 鐘師の包み | ringer・axe・spear | kugi・v_ishi_1・v_ishi_2_b・slab_a・rubble_small・fence_wattle |
| kao_nashi | 3 | 太く昇る煙と、舞う灰 | 働き手の名を焼いた所。帳面は灰になったが、潮読みは覚えている名を順に唱える | 唱え終わる前に止める | 焼け残りの名札 | monk・spear・axe | cloth_burnt・pew・v_ishi_1・book_stand・paper・v_ishi_1_b |
| kubi_zou | 7 | 石を割る音と、首の無い台座 | 倒した像の首だけを運び出す途中。石を割る音は、顔を消すために続いている | 奪う | 像の口に隠した物 | axe・spear | log_a・v_gutter_2・rubble_small・boulder_e・slab_a・v_ishi_1 |
| kubikiri | 3 | 一人だけ立つ大男と、舞う鴉 | 纜を断つ台。上の段へ逆らった舟を、ここで切り離した。大男は、次の舟を待って斧を研ぐ | 大物と戦う | 断った舟の鈴 | headsman | mooring_post・v_gutter_2・rope_tangle・bell_hand・rope_line・rubble_small |
| miharashi | 6 | 高い小屋と、旗 | 段の角の見張り台。射手は、もう来ない船の代わりに、動く物すべてへ綱を射る | 矢を避けて登る | 射手の立つ所からの眺めと、笛 | archer・spear | arrows_ground・barricade・kutsu_k・tenbin・v_gutter_2・stilt_hut |
| mizu_arasoi | 6 | 水路を挟んで向き合う二色の旗 | 一枚の堰板を挟み、上の段と下の段の者が刺し違えた。生き残りは今も、板の両側を見張る | 挟まれて戦う | 堰板の下の水札 | spear・axe・knight | shield_broken・stakes_row・mooring_post・gabion・bones・arrows_ground |
| mizu_gura | 8 | 甕の割れる音と、灯の柱 | 水甕の置き場。割れていない一つを守り、番は隣の甕から順に割っていく | 割られる前に倒す | 甕の底の指輪 | axe・spear・resident | jar_tall・v_ishi_35・tsubo・jar_broken・jars_row・kutsu |
| nagasare_ya | 5 | 岩に引っ掛かって傾いた家 | 大水で流れて来た家が、岩に引っ掛かっている。獣は、まだ水が来ると言い張る | 傾いた家を登る | 濡れた行李 | axe・gutterbeast | branch_1・driftwood_b・kutsu・v_ishi_1_s・house・boulder_a |
| nedoko | 3 | 長屋の前を、行ったり来たりする灯 | 石運びの寝床。番号で並び、明け方の笛まで起きてはならない。見回りの灯だけが動く | 起こさずに一人ずつ斬る | 九番の寝床の貯え | axe・resident | v_ishi_1・tally_post・bed_straw・bed・v_ishi_1_b・bed_plank |
| nige_ato | 8 | 坂の上で輪を描く鴉 | 追う者と逃げた者の一夜。捨てた荷が、靴、桶、赤子の布の順に、坂の上へ続く | 跡を辿る | 最後まで捨てなかった物 | axe・hound | v_ishi_35・oke_broken・moufu・wan_fuse・clothes_small・omocha_kuwa |
| nobori_retsu | 8 | 坂を登っていく灯 | 水を運ぶ列は、死んでも上の段へ登り続ける。先頭の灯が消えない限り、列は途切れない | 列を断つ | 擦り減った天秤棒の銀 | spear・resident・axe | kutsu・v_ishi_35・oke_broken・clothes・bucket_split・lantern_post |
| nuke_ana | 8 | 石垣の下で動く火 | 倉の石垣の下に、匙で掘った抜け穴。追っ手は、出口ではなく入口で待っている | 待ち伏せを破る | 穴の口の包み | spear・axe | wall_dry・soil_mound・stone_carry・kai_small・basket・rubble_wall |
| o_mizuban | 5 | 水の来ない溝の先に、崩れた石の塔 | 水番の塔。水が止まった日、下の段の者が塔を囲み、水番は水門の鍵を呑んで上から身を投げた | 崩れた肩から登る | 塔のいちばん高い角の品 | elite・axe | v_gutter_2・rubble_small・v_ishi_1・slab_a・bones・barricade |
| o_mizuguruma | 6 | 荷車の列の残骸と、舞う鴉 | 上の段へ売りに行く水の車列。下の段の者が襲い、樽を割った。水は誰にも渡らず、坂が吸った | 車の間で挟まれて戦う | 縛ったままの最後の車の荷 | axe・spear・elite・hound | kutsu・barrel_burst・arrows_ground・bones・bucket_split・oke_broken |
| o_monomi | 6 | 段の縁に立つ木の物見と、なびく布 | 下の段から上がる者を数える物見。数え紐は、上がった者より、落ちた者の方がずっと長い | 梯子を登り、床から飛び立つ | 物見の床の数え紐 | archer・axe・spear | stakes_row・fence_drift・arrows_ground・stub・bedroll・tenbin |
| o_namida | 7 | 坂に据わった大きな石の顔と、頬を伝う水 | 水の止まった段に、顔だけが届いた。目の縁に夜露が溜まるので、人はここへ椀を置く。椀の順で、殺し合う | 額へ登る・椀の列を守る者と戦う | 像の額の上 | resident・axe・spear | wan・v_ishi_35・oke_te・wan_shiro・v_ishi_2_b・kutsu_k |
| o_taizou | 6 | 横たわる大きな石の女と、そこから昇る煙 | 書を捧げる女の大像を、読めなくなった者たちが引き倒した。倒した者は行く所が無く、像の脇腹で煮炊きを始めた | 像の上を渡って襲う | 像の胸の上、石の書の間 | axe・spear | wan・v_ishi_35・rope_line・bed_straw・bedroll・oke_te |
| o_tsuribashi | 3 | 二つの石の台に渡した吊り橋と、その下の暗い溝 | 上の段と下の段を継ぐ、ただ一つの橋。両側の橋守りが、相手の縄を半分ずつ切った | 揺れる橋の上で一対一・下の溝を回る | 橋の真下に落ちた者の荷 | spear・elite・axe | v_step_24・bones・lantern_post・barricade・stub・kutsu |
| sekisho | 5 | 道を塞ぐ跳ね棒と、関の灯 | 下の段の者を通さない関。通行の札は、もう誰も作れない | 突破する | 没収の指輪 | knight・spear・axe | v_gutter_2・barricade・crate_open・salt_bag・v_ishi_2・tally_desk |
| shio_batake | 7 | 白い段々の畑と、回る鴉 | 水が来なくなり、塩の上がった段々の畑。鍬を持つ者は、もう石しか出ない土を返す | 崩れた畦を伝って戦う | 畦の下の壺 | resident・spear・hound | wall_dry・shovel_k・branch_3・rubble_wall・stick・salt_crust |
| toi_ore | 5 | 崖ぎわに立ち残った水道橋の一連と、落ちる水の光 | 水道橋の一連だけが立ち残り、水運びはまだ、落ちた樋の切れ目へ桶の水を注いでいる | 登る | 樋の上に置き忘れた銭 | resident・axe・spear | v_gutter_2・boulder_e・slab_a・rubble_wall・rubble_small・wan |
| tori_no_ki | 4 | 鳥籠の下がった木と、舞う鴉 | 潮の刻を言う鳥が、籠ごと木に掛かっている。下に、耳を塞いで死んだ者たち | 飛ぶ相手を落とす | 木の根の耳栓 | cagebird・axe | wan_2・kutsu・v_ishi_2・cage_bird・kutsu_k・v_gutter_2 |
| torikumi | 6 | 割れかけた大岩と、石を打つ音 | 石切りの矢を打ち込んだまま捨てた岩。割れ目は今も、一打ごとに広がる | 岩を回り込んで戦う | 岩の芯の晶 | axe・elite | kusabi・boulder_c・nomi_2・slab_a・boulder_e・v_ishi_1 |
| tsuna_oroshi | 8 | 段の上から下へ張られた長い綱 | 段から段へ荷を下ろした綱。上の者は、もう荷でなく石を下ろしてくる | 綱で滑り降りる | 下の荷置き場の銀 | axe・resident・spear | barrels・crate_trays・bones・mooring_post・rope_tangle・kago |
| yomi_ishi | 10 | 擁壁の下の灯と、石を打つ音 | 段を支える擁壁に、積んだ者が隠して名を彫った。見つかった石だけが、抜かれている | 読む・壁ぎわで戦う | 裏に名のある石 | axe・spear | wall_dry・slab_a・nomi・lantern_post・rubble_small・steps_wood |
| 倒れた大像 | 7 | 横倒しの石像と、松明の煙 | 像の顔を削れば、像に見られずに済む。削る者たちは、顔の無い像の下で、初めて眠れた | 槌の音に紛れて背から近づく | 像の胸の空洞 | axe・elite・ringer・mourner・spear | rubble_small・colossus_fallen・head_statue・tools_dig・ladder_fallen・torch |
| 嘘の道しるべ | 6 | 等しい間で並ぶ積み石の列 | 積み石をたどれば村へ着く、と皆が信じていた。一つだけ、後から動かした者がいる | 上から石を落とす者の下を抜けるか、先に登って斬る | 動かされた石の下の包み | axe・spear・hound | cairn・bones・pack・rubble_small・boulder_c |
| 山城の切れ端 | 6 | 斜面に一枚だけ残る、崩れた城壁の影 | 壁の外から来る物に備えた。来たのは内からで、壁は両側へ崩れた | 壁を登って上から行くか、崩れ口から入るか | 壁番の武器箱 | spear・archer・axe・resident・elite | barricade・rubble_wall・rubble_small・arrows_ground・shield_broken・campfire |
| 岩陰の隠れ家 | 7 | 岩と岩の間に張った布の屋根と、薄い煙 | 追われて隠れ、見つからないまま年を取った。追う者は、とうに死んでいる | 正面か、屋根の布の上から落ちて入る | 隠した荷 | axe・spear・knight・elite | bed_plank・oke・jars_row・lamp_hand・rubble_wall・barricade |
| 崖の祠 | 8 | 崖の途中に、灯が一つだけともる | 登れない者のために、登れた者が代わりに祈った。祈り手は、いまも代わりの名を呼び続けている | 登る・狭い棚で戦う | 祠の供え | axe・monk・elite・ringer・spear | lantern_ground・torch・candles・offering_grave・prayer_strips・cliff_shrine |
| 断崖の書庫 | 8 | 棚に並ぶ壺と、書見台を照らす灯 | 沈む国の名簿を、高い所へ高い所へと移した。写す者は、もう誰の名か知らない | 写す手が止まる前に背から | 名簿の束 | spear・elite・knight・axe・resident | jars_row・book_stand・lantern_post・tsukue・paper・fuda_bundle |
| 木の物見台 | 8 | 縁に立つ、傾いた木の物見台 | 来る者を見張る台。見張りは、来る者より、降りられなくなった自分を見ている | 梯子を登って射手を斬り、床から飛ぶ | 床の上の見張り箱 | spear・resident・archer・axe | watch_wood・barrels・arrows_ground・firewood・campfire・stool_pair |
| 段々の墓 | 8 | 斜面に段で並ぶ墓標と、鳥の輪 | 上の段ほど新しい。最後の段は、掘る者の数より墓の数が多い | 墓を掘る者を背から・起き上がる者に備える | 最上段の埋め残し | axe・spear・mourner・headsman・resident | grave・grave_plank・grave_ringstone・grave_slab_broken・soil_mound・coffin_open |
| 焼かれた隊商 | 6 | 荷車の列と、まだ上がる煙 | 追われて止まったのではない。前の車が止まり、後ろの車が火を付けた | 列の両側から来る者を、車を盾に受ける | 縛られたままの荷 | axe・spear・elite・resident・funamushi | caravan_wreck・bones・arrows_ground・kutsu_small・pack・sack_salt_torn |
| 狼煙の継ぎ所 | 8 | 峰から真っ直ぐ上がる、太い狼煙 | 見えた煙と同じ煙を上げるのが決まり。初めの一本を誰が上げたのか、もう辿れない | 狼煙に乗って高く昇り、次の峰へ飛ぶ | 次の峰へ渡す筈の物 | spear・axe・elite・resident・archer | signal_fire・woodpile・firewood・barrels・rubble_wall・oil_jar |
| 登り切れなかった者 | 7 | 岩に打った杭に結ばれ、風に鳴る赤い布 | あと二手で上の棚だった。先に登った者は、覗き込み、手を出さなかった | 布をたどって登り、上で待つ者と戦う | あと二手の荷 | elite・axe・mourner・resident | bones・pack・rope_tangle・helmet・mooring_post・cairn |
| 石落としの台 | 7 | 崖の縁に積んだ石の山と、はためく布 | 下を通る者は敵だと決めた。最初に落とした石が、誰に当たったかは話さない | 落ちて来る石の合間に登る・自分で梃子を引く | 台の下の武具 | axe・spear | boulder_e・boulder_d・rubble_small・stakes_row・rope_coil・cairn |
| 綱の途中の寝床 | 10 | 崖の途中に張り出した板と、そこから出る煙 | 一日では登り切れない崖に、寝るだけの板を掛けた。先に起きた者が、後の者の綱を解いて行った | 上から降りて、寝ている者の頭上を取る | 寝袋の下の路銀 | axe・spear・resident・archer | deck_slab・plank_stack・bedroll・bed_straw・mooring_post・rope_coil_2 |
| 落ちた荷車 | 7 | 崖の下に割れた荷車と、その上を回る鳥 | 上の棚で車輪が外れた。荷は下へ、引き手は上へ残った。上の者は、まだ荷を下ろせと叫んでいる | 下で荷を漁る者と戦い、上の棚へ登って引き手を斬る | 下に銭、上に積み荷の本命 | axe・spear・lanternhound | cart・jar_broken・crate_open・wheel・bones・crate_smashed |
| 逆さの鐘楼 | 7 | 崖に渡した梁に吊られた鐘と、はためく布 | 下の谷へ音を落とすために、崖に鐘を吊った。谷の村が沈んでも、音だけは落とし続けた | 鐘を鳴らして下の敵を誘い、上から選んで降りる | 梁の根の寄進箱 | spear・resident・axe・mourner・knight | crane_frame・bell・mooring_post・rope_coil・candles・stone_carry |
| 道の無い頂 | 0 | 道の通じない頂で、一本だけはためく白い布 | 登る者と飛ぶ者だけが着ける。先に着いた者は、帰り方を考えずに来た | 壁を登るか、風に乗って着き、狭い頂で一人の強い者と戦う | この土地で一番の武具 |  |  |
| 頂の巣 | 4 | 頂を回る大きな鳥の輪 | 光る物を集める鳥が、葬られた者の指輪を順に運び上げた | 登る・巣の主と戦う・滑空で逃げる | 巣の中の指輪 | cagebird | driftwood_a・branch_1・roots_a・driftwood_b・wara・bones |
| 風の印と降り口 | 8 | 縁に立つ旗が、風で鳴りながらはためく | 荷を背負って飛んだ者たちが、風の読み方を旗で残した。最後に飛んだ者は、降りた所で待たれていた | 飛ぶ・降りた所で戦う | 降り口の荷 | axe・spear・hound・archer・resident | wind_mark・torch・rope_coil_2・cairn・canvas_heap・canvas_folded |
| 風よけの野営 | 7 | 石を積んだ風よけの陰から、煙が横へ流れる | 頂を目指した組が、風の止むのを待った。待つ間に、下りる理由を一人ずつ失くした | 眠る者を起こさずに斬るか、火を囲む全員と戦うか | 隊長の荷 | spear・axe | windbreak_camp・rubble_wall・campfire・bedroll・pack・hearth_pot |
| 風穴の番 | 5 | 岩の割れ目から布と葉が高く舞い上がる | 山が息をする所。昇った者は帰りにここへ落ちて来るので、番は下で待てばよかった | 番を斬って、風に乗って上の棚へ昇る | 上の棚の荷 | spear・axe・elite | wind_mark・rubble_small・cairn・boulder_e・boulder_c・canvas_heap |

## 黒砂の炉浜（場面 65種・置いた数 477、ほかに歩く出会い 55）

| 場面 | 数 | 遠くから見える物 | 起きた事 | する事 | 見返り | 敵 | 主な部品 |
|---|---|---|---|---|---|---|---|
| m_bota（中） | 2 | 湯気を引く、黒い三角の山 | 三代かけて積んだ滓の山。頂へ捨てに行く者は、毎日少しずつ長く歩いた | 崩れる坂を登る | 頂の小屋の武具 | resident・spear・ashghoul | slag・log_a・smokehut・handcart_tipped・wind_mark・rubble_small |
| m_dai（中） | 2 | 噴気に囲まれた、平らな岩の台 | 噴気の上に張り出した平らな岩。風見の一族が、ここから帆で浜へ通った | 噴気に乗って台へ昇る・飛び立つ | 台の上の武具 | archer・axe・resident・spear | mooring_post・face_a・rope_coil・whale_vert・wedge・cliff_a |
| m_ibaya（中） | 2 | 屋根から煙を上げる大きな鋳場 | 最後の鐘を鋳た大屋。湯を注ぐ合図を出す者が居らず、全員がまだ、柄杓を持って並んでいる | 大屋の中の群れと戦う・煙に乗る | 炉の裏の武具 | resident・axe・spear | woodpile・rubble_small・oke_ware・pot_big・crates・kizuchi |
| m_kazebei（中） | 2 | 風に向かって立つ、長い塀 | 炉の火を守るため、風へ向けて積んだ長い塀。裏で暮らした者は、火が消えた後も風を恐れた | 塀の切れ目を攻める | 塀の陰の武具 | axe・spear・resident | wall・woodpile・oke_ware・reedhut・bed_straw・kutsu_2 |
| m_noriage（中） | 3 | 丘に乗り上げた、折れた大船 | 鐘を積んだ船が、いちばん高い潮で丘の上へ運ばれた。乗り手は、次の潮まで船を離れないと決めた | 傾いた甲板で戦う | 船底の武具 | spear・resident・elite・axe | rope_coil・shovel・ship_broken・hull_side・giant_anchor・wind_mark |
| m_rokkaku（中） | 3 | 六角の柱が集まった、城のような岩 | 柱の数を数える番がいた岩。数が合わない日は、番が一本に混じって立った | 柱から柱へ登る | いちばん奥の柱の下の武具 | resident・saltstatue・spear・hammerer・elite | basalt・boulder_c・greyrock_6・slab_a・tally_post・boulder_e |
| m_sanbon（中） | 3 | 丘に並んで煙を吐く、三本の石の塔 | 一の炉、二の炉、三の炉。火を分け合う決まりだったが、三の炉だけが火を返さなかった。いまも一の炉と二の炉の者が、三の炉を攻めている | 炉から炉へ、煙に乗って渡る | 三の炉のいちばん高い角の武具 | resident・spear・axe | watch_ruin・rubble_small・helmet・wind_mark・arrows_ground・shovel |
| m_suribachi（中） | 2 | 縁の高い、大きな掘り跡と櫓 | 銀を追って掘り下げた、すり鉢の穴。底に着いた日に、縁が一度に崩れた | 底へ降りて、登り返す | 底の櫓の武具 | resident・crabhelm・elite・slagcrab | soil_mound・ladder_lean・boulder_d・tools_dig・bones・oke_broken |
| m_takibashi（中） | 2 | 二つの滓の峰を継ぐ高い橋と、下の赤い光 | 滓の峰から峰へ、溶けた滓の桶を運ぶ橋。桶より先に、運び手が落ちるようになって、下の溝は二度と冷えない | 峰を登り、橋で挟まれる・熱い溝を抜ける | 向こうの峰の武具 | slagcrab・spear・elite・resident | slag・oke_broken・greyrock_3・bucket_split・lantern_post・sus_bridge_25 |
| k_deshi | 8 | 二つの槌の音と、炉の赤い光 | 親方の拍に、弟子が合わせる。二人のどちらが先に止めるかを、もう誰も覚えていない | 拍を外して崩す | 弟子の初鎚 | hammerer・axe・resident | kusabi・wedge・plank_single・log_a・greyrock_5・kugi |
| k_entotsu | 6 | 煙を吐く、崩れた石の塔 | 見張りの塔を、炉の煙突に使った。登る煙が熱すぎて、番の者は降りられなくなった | 崩れた肩を登り、煙に乗って昇る | 塔のいちばん高い角の品 | resident・spear・ashghoul | slag・log_a・plank_single・oke_broken・greyrock_6・greyrock_3 |
| k_fukikko | 6 | 赤く明滅する坩堝と、太い煙 | 注ぐ型はもう無いのに、火だけは落とせない。鞴を踏む者の足は、とうに骨になっている | 火のそばで戦う | 炉口の飾り鋲 | resident・hammerer・elite | plank_single・oke_ware・shovel・slag・log_a・crucible |
| k_funetoki | 7 | 砂の上の船腹と、斧の音 | 船を鉄に戻す浜。釘の一本まで抜くが、船の名の板だけは、誰も燃やさない | 解く者と戦う | 船名の板 | axe・resident | kugi_bako・rope_tangle・shavings・hull_side・kugi・cloth_burnt |
| k_funki | 8 | 六つ数えるごとに噴き上がる湯気の柱 | 岩の割れ目から、六つ数えるごとに湯気が噴く。荷を吹き上げて岩へ上げる、近道だった | 噴気に乗って滑空する | 吹き上げられた包み | axe・spear | cloth_burnt・boulder_d・boulder_e・bones・basalt・boulder_c |
| k_garasu | 11 | 日を返して光る黒い岩 | 割れば刃になる黒い硝子。磨きすぎた者は、映った自分を相手だと思って斬り合った | 岩陰の射手へ寄る | 映らない鏡 | axe・elite・archer | arrows_ground・greyrock_6・helmet・slab_a・boulder_e・basalt |
| k_haihori | 5 | 灰の丘から伸びた手と、立つ煙 | 捨てた灰の中に、自分の灰が混じったと思い込んだ者。山を替えては、手で掘り返す | 足跡の途切れを読む | 灰の中の匙 | ashghoul・resident | log_a・plank_single・kutsu・soil_mound・kutsu_2・oke_broken |
| k_hassha | 9 | 岩へ延びる導火線と、休む者の煙 | 岩を割る前に、歌を歌い終わるまで離れる決まり。歌い手が死に、火を付ける者だけが残った | 導火線に火を付け、岩ごと吹き飛ばす | 岩の裏の箱 | axe・spear | wedge・shovel・rubble_small・plank_single・campfire・stakes_row |
| k_hiban | 8 | 三人が囲む火 | 種火を絶やすなと言われた三人。交代の者は来ず、薪はもう、椅子と寝台しか残っていない | 火を囲む背を襲う | 交代の札 | axe・spear・hound | plank_single・stakes_row・kutsu_2・campfire・chair_broken・bed_plank |
| k_igata | 9 | 割れた型の並ぶ野と、槌の音 | 割れた鋳型の捨て野。型を割り続ければ、いつか中に残った子が出てくると信じている | 型を盾に戦う | 型の中の指輪 | axe・spear | rubble_small・kizuchi・pot_big・trough・millstones・coffin_open |
| k_iromi | 8 | 掘り跡の縁に立つ木の物見と、旗 | 炉の煙の色を見て、鉄の出来を知らせる物見。赤い旗が上がったまま、降ろす者がいない | 梯子を登り、床から飛び立つ | 物見の床の硝子 | archer・axe・resident | log_a・sack_stack・lamp_broken・watch_wood・handcart_tipped・campfire |
| k_iwami | 10 | 六角の岩の頂の射手と、旗 | 六角の岩の前で、海から戻る舟を数えた見張り。戻らない舟の分だけ、矢を立てた | 矢を避けて近づく | 見張りの遠眼鏡 | archer・spear・axe | stakes_row・arrows_ground・basalt・mooring_post・lamp_broken・wedge |
| k_kagura | 6 | 輪になって回る火の粉 | 火の輪を回して、炉へ送る者を慰めた踊り。輪だけが、まだ回っている | 火の粉をかわす | 火の輪の留め具 | cinderfly・axe・spear | torch・cloth_burnt・ribbon・bones・pew・musubi |
| k_kaneba | 8 | 伏せた大鐘の並びと、小さな灯 | 鋳損ねた鐘の捨て場。どれも、鳴らすと違う人の名に聞こえる | 仲間を呼ばれる前に倒す | 鐘の内側の銘 | ringer・axe・spear | bell_swamp・bell_split・nomi・rubble_small・chain_line・greyrock_4 |
| k_kani | 8 | 岩の間で赤く光る殻 | 冷えると動けない蟹が、滓を背に塗って殻を継ぐ。塗り忘れた一匹の殻に、剣が焼き付いている | 殻の暗い所を斬る | 焼き付いた兜 | slagcrab・crabhelm | shield_broken・greyrock_6・helm_spear・cloth_burnt・basalt・shovel |
| k_kaokama | 6 | 目と口から火の漏れる、大きな石の顔 | 像の顔を炉にした。口から炭を入れ、目から煙を抜く。鉄より先に、中で祈っていた者が焼けた | ふいごの手を止めさせる | 像の額の上 | resident・elite | plank_single・soil_mound・shovel・log_a・greyrock_3・sack_stack |
| k_kazayoke | 7 | 風下に人の形を残した岩 | 横風を避けて岩陰で眠り、砂に埋もれた者たち。形だけが残り、風が変わると、また少し見える | 岩を伝って射手へ寄る | 風待ちの財布 | axe・archer・spear | bones・greyrock_3・pack・boulder_c・boulder_a・wan |
| k_kido | 10 | 途切れた軌道の先の、宙に浮いた車 | 鉱車の軌道は、橋が落ちた所で終わっている。それでも車は走り、谷の縁から半分だけ出て止まった | 車を盾に戦う | 宙の車の荷 | resident・spear・axe | plank_single・log_a・wheel_k・crate_smashed・greyrock_2・cart |
| k_kochi | 12 | 山腹の坑口の灯 | 坑口が崩れた夜。中から叩く音が止んでからも、外の者は掘る手を止められない | 掘る者と戦う | 坑口の守り札 | resident・spear | lamp_broken・oke_2・slab_a・plank_single・boulder_e・stone_carry |
| k_kudaki | 7 | 砕かれていく大きな石の女と、砂埃 | 石灰が足りず、大像を足から砕いて焼いた。胸まで来た時、砕き手は像の顔に覚えがあると言った | 像の上から襲う | 像の胸の上の品 | axe・resident・spear・hammerer | soil_mound・rubble_small・kizuchi・kutsu_2・stone_carry・colossus_fallen |
| k_kusari | 4 | 高い渡り足場と、垂れた鎖 | 逃げた者を吊った渡り足場。石負いは、下ろしてやる代わりに、足もとで眠っている | 足場に登る | 鎖の端の環 | giant・spear | kutsu・oke_broken・bones・chain_line・clothes・gantry |
| k_mushi | 5 | 板の隙間から湯気の漏れる小屋 | 地の湯で体を洗った蒸し小屋。湯は熱くなりすぎ、番の者は戸を外から押さえている | 湯気の中で戦う | 湯の花 | tubeworm・axe | kutsu_2・tarai・greyrock_1・plank_single・log_a・nuno_2 |
| k_nukegara | 5 | 立ったまま残った人の形の鋳型と、灯 | 人の形に焼けた土が、列のまま残っている。中の者は溶けて鐘になった。時々、一つが動く | 動く一体を見抜く | 抜けた者の名札 | saltstatue・axe | plank_single・log_a・saltman_a・rubble_small・saltman_c・saltman_b |
| k_ochiishi | 9 | 崖の縁に寄せた石と、旗 | 谷の道を通る者から取った通行料。払わない者の上へ、縁から石を落とした。払った者にも | 下を駆け抜けるか、裏から登る | 落とし賃の袋 | resident・axe | greyrock_6・bones・ladder_lean・mooring_post・lamp_broken・helmet |
| k_sakabaka | 9 | 岩を積んだ墓と、積み続ける人影 | 崩れた坑の前に、出てこない者の数だけ石を積む。積み手は途中で自分の分も積み始めた | 背を襲う | 墓守の数え石 | resident・spear・hound | cairn・lamp_broken・shovel・helmet・flower_dry・grave_plank |
| k_shizumu | 5 | 砂に沈んだ大屋根 | 黒い砂に、鋳場が屋根まで沈んだ。沈む間も、中の者は湯を注いでいた | 屋根の下へ潜る | 梁の上の箱 | crabhelm・resident・spear | plank_single・greyrock_4・slab_a・pot_big・soil_mound・roof_ruin |
| k_shotai | 7 | 焼けた荷車の列と、舞う鴉 | 荷車を並べて一夜を越そうとした隊商。火の粉が一つ、油の荷へ落ちた | 焼け跡を漁る者を襲う | 焼け残りの帳面 | axe・spear | cloth_burnt・cart・moufu_2・crate_smashed・barrel_burst・plank_single |
| k_su | 8 | 六角の岩の頂の、火の粉の上がる巣 | 火の無い岩の頂に、熾を盗んで巣を温める鴉。盗みに入った炉の釦や銀も、一緒に敷いてある | 六角の岩を登る | 落ちた銀 | emberbird・axe | plank_single・branch_2・branch_1・log_a・basalt・bones |
| k_sumiguruma | 6 | まだ煙の上がる、焼けた車の列 | 炭を運ぶ車の列が、自分の荷で焼けた。止まれば燃え移ると知って、先頭は一晩走り続けた | 燃え残りの間で戦う | 縛ったままの最後の車の荷 | axe・spear・cindergoat | cloth_burnt・lamp_broken・caravan_wreck・sack_stack・greyrock_3・bones |
| k_sumiyaki | 10 | 炭窯の煙 | 骨まで炭にする窯。焼く木が尽きた後も、煙は同じ色で上がっている | 煙の中で戦う | 窯の口の銭 | axe・spear・ashghoul | woodpile・cloth_burnt・firewood・bones・log_a・wedge |
| k_sunahire | 4 | 砂から突き出た肋骨の列 | 砂に埋まった船の肋。足音の乱れた者から、下へ引かれていった。岩の上だけが安全だ | 岩から岩へ渡る | 肋の間の銀 | sandfin | whale_rib・bones・slab_a・rope_line・lamp_broken・kutsu |
| k_suteba | 5 | 滓の山から上がる湯気と、桶を運ぶ列 | 炉から出た滓を捨てる山。桶の列は途切れず、熱い滓の中に、捨てた者自身も混じっていく | 待ち伏せを見抜く | 滓の中の銀粒 | ashghoul・resident | slag・bucket_over・plank_single・oke_broken・log_a・wedge |
| k_tategushi | 9 | 竪穴の上の巻き上げ櫓 | 竪穴に綱が降りたまま、巻き手は合図を待っている。下からの合図は、三日前から同じ間で続く | 櫓を守る者と戦う | 巻き手の賃札 | resident・spear・elite | soil_mound・shovel・lamp_broken・crate_trays・tools_dig・greyrock_3 |
| k_tsuna | 12 | 六角の岩から下へ張られた綱 | 高い岩の荷置き場から、浜へ荷を下ろした綱。縄番は、落ちた仲間の名を縄ごとに憶えている | 綱で滑り降りる | 下の荷の銀 | axe・spear・archer | crate_trays・chain_post・mooring_post・cloth_burnt・kutsu_2・plank_single |
| k_wataribashi | 4 | 二つの滓の山を継ぐ吊り橋と、下の赤い光 | 滓の山から山へ、銀のある滓だけを渡す橋。渡り賃は、荷の重さでなく、体の重さで取った | 橋の上で挟まれる・下の熱い溝を抜ける | 橋の下に落ちた銀 | spear・elite・resident・slagcrab | v_step_24・greyrock_3・bones・lantern_post・shovel・sus_bridge_25 |
| k_yagi | 10 | 崖の途中の白い塩と、動く影 | 火口の壁に、塩を求めて山羊が集まる。山羊飼いは足場の選び方を習い、最後の一歩だけ間違えた | 落とされずに登る | 山羊飼いの笛 | cindergoat | bones・salt_blocks・salt_loaves・tsue・boulder_d・mooring_post |
| 倒れた大像 | 8 | 横倒しの石像と、松明の煙 | 像の顔を削れば、像に見られずに済む。削る者たちは、顔の無い像の下で、初めて眠れた | 槌の音に紛れて背から近づく | 像の胸の空洞 | axe・elite・resident・ringer・monk | rubble_small・colossus_fallen・head_statue・tools_dig・torch・ladder_fallen |
| 嘘の道しるべ | 8 | 等しい間で並ぶ積み石の列 | 積み石をたどれば村へ着く、と皆が信じていた。一つだけ、後から動かした者がいる | 上から石を落とす者の下を抜けるか、先に登って斬る | 動かされた石の下の包み | axe・spear・cindergoat・slagcrab・hound | cairn・pack・bones・boulder_c・rubble_small |
| 山城の切れ端 | 9 | 斜面に一枚だけ残る、崩れた城壁の影 | 壁の外から来る物に備えた。来たのは内からで、壁は両側へ崩れた | 壁を登って上から行くか、崩れ口から入るか | 壁番の武器箱 | spear・resident・archer・elite・axe | rubble_small・shield_broken・campfire・arrows_ground・barricade・rubble_wall |
| 岩陰の隠れ家 | 11 | 岩と岩の間に張った布の屋根と、薄い煙 | 追われて隠れ、見つからないまま年を取った。追う者は、とうに死んでいる | 正面か、屋根の布の上から落ちて入る | 隠した荷 | axe・spear・elite | oke・lamp_hand・rubble_wall・barricade・bed_plank・jars_row |
| 崖の祠 | 12 | 崖の途中に、灯が一つだけともる | 登れない者のために、登れた者が代わりに祈った。祈り手は、いまも代わりの名を呼び続けている | 登る・狭い棚で戦う | 祠の供え | monk・axe・elite・ringer・resident | lantern_ground・torch・candles・offering_grave・prayer_strips・cliff_shrine |
| 断崖の書庫 | 10 | 棚に並ぶ壺と、書見台を照らす灯 | 沈む国の名簿を、高い所へ高い所へと移した。写す者は、もう誰の名か知らない | 写す手が止まる前に背から | 名簿の束 | elite・spear・monk・knight・mourner | jars_row・book_stand・crate_coffer・candles・lantern_post・tsukue |
| 木の物見台 | 8 | 縁に立つ、傾いた木の物見台 | 来る者を見張る台。見張りは、来る者より、降りられなくなった自分を見ている | 梯子を登って射手を斬り、床から飛ぶ | 床の上の見張り箱 | resident・spear・archer・axe | watch_wood・arrows_ground・firewood・campfire・barrels・stool_pair |
| 段々の墓 | 13 | 斜面に段で並ぶ墓標と、鳥の輪 | 上の段ほど新しい。最後の段は、掘る者の数より墓の数が多い | 墓を掘る者を背から・起き上がる者に備える | 最上段の埋め残し | spear・axe・monk・resident・elite | grave・grave_plank・grave_ringstone・grave_slab_broken・soil_mound・coffin_open |
| 焼かれた隊商 | 6 | 荷車の列と、まだ上がる煙 | 追われて止まったのではない。前の車が止まり、後ろの車が火を付けた | 列の両側から来る者を、車を盾に受ける | 縛られたままの荷 | axe・spear・elite・resident・cindergoat | caravan_wreck・bones・arrows_ground・kutsu_small・pack・sack_salt_torn |
| 狼煙の継ぎ所 | 9 | 峰から真っ直ぐ上がる、太い狼煙 | 見えた煙と同じ煙を上げるのが決まり。初めの一本を誰が上げたのか、もう辿れない | 狼煙に乗って高く昇り、次の峰へ飛ぶ | 次の峰へ渡す筈の物 | spear・axe・elite・archer・resident | signal_fire・woodpile・firewood・barrels・rubble_wall・oil_jar |
| 登り切れなかった者 | 12 | 岩に打った杭に結ばれ、風に鳴る赤い布 | あと二手で上の棚だった。先に登った者は、覗き込み、手を出さなかった | 布をたどって登り、上で待つ者と戦う | あと二手の荷 | axe・elite・spear・knight・hammerer | bones・pack・rope_tangle・helmet・mooring_post・cairn |
| 石落としの台 | 11 | 崖の縁に積んだ石の山と、はためく布 | 下を通る者は敵だと決めた。最初に落とした石が、誰に当たったかは話さない | 落ちて来る石の合間に登る・自分で梃子を引く | 台の下の武具 | axe・spear | boulder_e・boulder_d・rubble_small・stakes_row・rope_coil・cairn |
| 綱の途中の寝床 | 11 | 崖の途中に張り出した板と、そこから出る煙 | 一日では登り切れない崖に、寝るだけの板を掛けた。先に起きた者が、後の者の綱を解いて行った | 上から降りて、寝ている者の頭上を取る | 寝袋の下の路銀 | spear・axe・resident | deck_slab・bedroll・bed_straw・mooring_post・rope_coil_2・hearth_pot |
| 落ちた荷車 | 12 | 崖の下に割れた荷車と、その上を回る鳥 | 上の棚で車輪が外れた。荷は下へ、引き手は上へ残った。上の者は、まだ荷を下ろせと叫んでいる | 下で荷を漁る者と戦い、上の棚へ登って引き手を斬る | 下に銭、上に積み荷の本命 | axe・cindergoat・hound・crabhelm・slagcrab | wheel・cart・sack_salt_torn・jar_broken・crate_open・bones |
| 逆さの鐘楼 | 12 | 崖に渡した梁に吊られた鐘と、はためく布 | 下の谷へ音を落とすために、崖に鐘を吊った。谷の村が沈んでも、音だけは落とし続けた | 鐘を鳴らして下の敵を誘い、上から選んで降りる | 梁の根の寄進箱 | axe・spear・elite・ringer・ashghoul | crane_frame・bell・mooring_post・stone_carry・rope_coil・candles |
| 道の無い頂 | 2 | 道の通じない頂で、一本だけはためく白い布 | 登る者と飛ぶ者だけが着ける。先に着いた者は、帰り方を考えずに来た | 壁を登るか、風に乗って着き、狭い頂で一人の強い者と戦う | この土地で一番の武具 | hammerer・axe | wind_mark・bones・cairn・canvas_heap・rope_coil_2・candles |
| 頂の巣 | 6 | 頂を回る大きな鳥の輪 | 光る物を集める鳥が、葬られた者の指輪を順に運び上げた | 登る・巣の主と戦う・滑空で逃げる | 巣の中の指輪 | emberbird・bonegull | driftwood_a・branch_1・roots_a・driftwood_b・sakana_hone・helmet |
| 風の印と降り口 | 7 | 縁に立つ旗が、風で鳴りながらはためく | 荷を背負って飛んだ者たちが、風の読み方を旗で残した。最後に飛んだ者は、降りた所で待たれていた | 飛ぶ・降りた所で戦う | 降り口の荷 | axe・spear・elite | wind_mark・torch・cairn・rope_coil_2・plank_path・canvas_heap |
| 風よけの野営 | 8 | 石を積んだ風よけの陰から、煙が横へ流れる | 頂を目指した組が、風の止むのを待った。待つ間に、下りる理由を一人ずつ失くした | 眠る者を起こさずに斬るか、火を囲む全員と戦うか | 隊長の荷 | axe・spear・archer・resident | windbreak_camp・campfire・bedroll・pack・hearth_pot・firewood |
| 風穴の番 | 10 | 岩の割れ目から布と葉が高く舞い上がる | 山が息をする所。昇った者は帰りにここへ落ちて来るので、番は下で待てばよかった | 番を斬って、風に乗って上の棚へ昇る | 上の棚の荷 | spear・axe・elite・monk | wind_mark・rubble_small・rope_coil_2・cairn・boulder_e・boulder_c |
