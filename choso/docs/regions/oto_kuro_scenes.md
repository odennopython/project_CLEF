# 王都と黒砂の野を埋める場面

`tools/fill.py oto kuro` が置く場面の一覧。場面の中身は `tools/fill/oto.py`・`kuro.py`・`okbase.py`、山の共通の場面は `yama_kyo.py`（山の班）。この表は `design/regions/oto_src/scenes_doc.py` が書く。

書いてある事は設計で、ゲームの絵で確かめた印ではない。

## 段々の王都（場面 68種・置いた数 313、ほかに歩く出会い 42）

| 場面 | 数 | 遠くから見える物 | 起きた事 | する事 | 見返り | 敵 | 主な部品 |
|---|---|---|---|---|---|---|---|
| m_dandan（中） | 0 | 三段に積みかけた、四角い石の山 | 一段ごとに、積んだ者の寝床と墓が残る。上の段ほど、墓の方が多い | 三段を攻め登る | 頂の墓の武具 |  |  |
| m_futago（中） | 1 | 二つの岩の台を継ぐ、高い吊り橋 | 下の段と上の段の境に立つ二つの岩。橋を先に渡った方の段が、その年の水を取る。今年はどちらも、真ん中で止まっている | 岩を登り、揺れる橋の上で一対一・落ちて下を回る | 高い方の岩の塔の武具 | axe・spear・elite・archer | bones・plank_single・boulder_c・lantern_post・kutsu・rope_tangle |
| m_hayashi（中） | 2 | 丘を覆う枯れ木の林と、舞う鴉 | 石工が、死んだ仲間の数だけ木を植えた丘。水が塩に変わって、木は一晩で枯れた | 木の間の追っ手をかわす | いちばん古い木の根もとの武具 | mourner・lanternhound・resident・hound | tree_a・pine_dead・grave_ringstone・grave_plank・stone_carry・tree_b |
| m_kaonooka（中） | 1 | 丘の上の、家ほどもある石の顔 | 王の顔だけを彫って、体を彫る前に水が止まった。下の段の者は、年に一度、睫毛を一本ずつ削りに来る | 足場を登って額へ・額から飛ぶ | 額の上の武具 | axe・archer・elite | grave_plank・rubble_small・grave_ringstone・kutsu_k・tenbin・colossus_head |
| m_mihari（中） | 1 | 丘の上に残った石の塔 | 丘の塔で、下の段の者が登って来ないかを見張った。登って来たのは、水だった | 塔の中の段を登る・頂から飛ぶ | 塔の屋上の武具 | spear・resident・axe | boulder_e・slab_a・v_tower・wall_dry・wall_dry_end・campfire |
| m_sotokabe（中） | 2 | どこにもつながらない城壁の一角 | 都を広げるための外の壁。一角だけ出来て、内側に入る町は、とうとう来なかった | 壁の上の歩廊へ登る | 歩廊の端の武具 | axe・spear・archer・resident | stone_carry・log_a・rubble_small・crates・slab_a・rope_tangle |
| m_suido（中） | 1 | 途中で切れた水道橋の列 | 上の段へ水を引く橋。あと三つで届く所で、銭でなく人が尽きた | 橋脚の間で戦う・登って渡りを跳ぶ | いちばん高い橋の下に隠した武具 | spear・axe・resident | viaduct_arch・tools_carp・boulder_e・log_a・kusabi・wan |
| m_wareiwa（中） | 2 | まん中で割れた、大きな岩の台 | 上の段の礎にするはずだった岩。割った夜に、まん中から水が出て、石工は全員その底に居る | 狭い割れ目で一対一・上から落とす石 | 割れ目の奥の武具 | resident・spear・knight | kusabi・rubble_small・face_b・wall_dry・boulder_c・cliff_a |
| m_yashiki（中） | 2 | 屋根の落ちた町家の一角 | 三軒がひと続きの町家。二階から二階へ板を渡して暮らし、一軒が落ちた夜に、全部が下へ引かれた | 部屋から部屋へ戦い登る | 二階に残った武具 | axe・resident・lanternhound | rubble_small・clothes・chair_broken・wall_dry・plank_single・cityhouse_c |
| arai_nuno | 5 | 坂を流れる長い布と、灯の柱 | 血の落ちない布を洗う溜まり。乾いた布が、坂の下まで道のように流れている | 布の間で戦う | 洗い桶の底 | laundress・resident | mooring_post・v_ishi_2・v_gutter_2・tub・tarai・trough |
| chaya | 6 | 坂の茶店の煙 | 坂の茶店。客は席に着いたまま、注文の順だけを待っている | 座った背を襲う | 払われた銭 | axe・spear | v_gutter_2・stall_a・table_supper・table・stool_pair・isu |
| gake_hokora | 6 | 崖の中ほどで、はためく布 | 崖に刻んだ小さな祠。落ちた石工の数だけ、祈りの布が結んである | 登る | 供え物。棚から下の段が見渡せる | resident・bonegull | prayer_strips・mooring_post・shrine_small・slab_a・candles・ladder_fallen |
| gareba | 3 | 土の中から突き出た屋根と、舞う鴉 | 崩れた段の土が、一軒を屋根まで埋めた。家族は中から、屋根を破って出ようとした | 屋根に登って戦う | 屋根裏の手鏡 | resident・spear・gutterbeast | rubble_small・slab_a・boulder_d・boulder_e・branch_1・kutsu_k |
| hashira_tate | 2 | 傾いて立つ大柱 | 柱を立てる途中で終わりが来た。石負いは、最後の一本を起こしに来る者を待って眠る | 大物と戦う | 柱の下の札 | giant・axe | log_a・v_gutter_2・stub・kizuchi・rubble_small・column_fallen |
| hitsugi_retsu | 5 | 坂に並ぶ棺の列と、その頭の灯 | 上の段の籠が止まり、順番待ちの棺が坂に溜まった。弔い女が、先頭の髪だけを梳き続ける | 忍び寄る | 棺の中の餞別 | mourner・axe・spear | rope_tangle・v_gutter_2・coffin・lantern_post・coffin_open・kutsu |
| inu_zuka | 4 | 枯れ木の下の塚を、輪になって回る影 | 主人の帽子と靴を集めた塚。犬はまだ、足りない片方を探しに出る | 群れと戦う | 塚の底の手袋 | lanternhound・hound | kutsu_k・shoe_one・kutsu_2・helmet・branch_1・soil_mound |
| ishi_hiki | 7 | 坂の途中で止まった大石と、号令の旗 | 大石を載せた橇の綱が切れ、曳き手は綱の形に倒れたまま。頭だけがまだ号令の位置に立つ | くさびを抜き、大石を坂の下の者へ滑らせる | 頭の持つ曳き賃 | axe・elite・spear | log_a・bones・helmet・rope_line・kutsu・v_ishi_1 |
| kago_ochi | 4 | 谷底の壊れた籠と、鎖の柱 | 水籠が谷へ落ち、鎖だけが籠を探して這っている | 足もとの鎖と戦う | 籠番の刻み棒 | chainworm・axe | rope_tangle・rubble_small・slab_a・plank_single・chain_line・v_ishi_1_s |
| kane_ware | 3 | 坂に散った大鐘と、煙 | 鐘を運ぶ車が坂で折れ、鐘は割れた。霧鐘の子が、割れ目に手を入れて舌を探している | 仲間を呼ばれる前に倒す | 鐘師の包み | ringer・axe | rubble_small・v_gutter_2・slab_a・cart・bell_split・wheel |
| kao_nashi | 4 | 太く昇る煙と、舞う灰 | 働き手の名を焼いた所。帳面は灰になったが、潮読みは覚えている名を順に唱える | 唱え終わる前に止める | 焼け残りの名札 | monk・spear・axe | v_gutter_2・pew・book_stand・fuda_bundle・cloth_burnt・letter |
| kubi_zou | 5 | 石を割る音と、首の無い台座 | 倒した像の首だけを運び出す途中。石を割る音は、顔を消すために続いている | 奪う | 像の口に隠した物 | axe・spear | log_a・v_gutter_2・slab_a・rubble_small・v_ishi_2・head_statue |
| kubikiri | 2 | 一人だけ立つ大男と、舞う鴉 | 纜を断つ台。上の段へ逆らった舟を、ここで切り離した。大男は、次の舟を待って斧を研ぐ | 大物と戦う | 断った舟の鈴 | headsman | v_ishi_1・mooring_post・rope_line・bell_hand・rope_tangle・v_ishi_1_b |
| miharashi | 6 | 高い小屋と、旗 | 段の角の見張り台。射手は、もう来ない船の代わりに、動く物すべてへ綱を射る | 矢を避けて登る | 射手の立つ所からの眺めと、笛 | archer・spear | v_gutter_2・barricade・clothes・stilt_hut・ladder_lean・rope_coil |
| mizu_arasoi | 6 | 水路を挟んで向き合う二色の旗 | 一枚の堰板を挟み、上の段と下の段の者が刺し違えた。生き残りは今も、板の両側を見張る | 堰の梃子を引き、下の者を水で流す | 堰板の下の水札 | spear・axe | bones・gabion・helm_spear・shield_broken・mooring_post・stakes_row |
| mizu_gura | 7 | 甕の割れる音と、灯の柱 | 水甕の置き場。割れていない一つを守り、番は隣の甕から順に割っていく | 割られる前に倒す | 甕の底の指輪 | axe・spear・resident | jar_tall・jars_row・tsubo・v_gutter_2・jar_broken・lantern_post |
| nagasare_ya | 5 | 岩に引っ掛かって傾いた家 | 大水で流れて来た家が、岩に引っ掛かっている。獣は、まだ水が来ると言い張る | 傾いた家を登る | 濡れた行李 | gutterbeast・axe | v_gutter_2・log_b・branch_1・driftwood_a・chair_broken・house |
| nedoko | 2 | 長屋の前を、行ったり来たりする灯 | 石運びの寝床。番号で並び、明け方の笛まで起きてはならない。見回りの灯だけが動く | 起こさずに一人ずつ斬る | 九番の寝床の貯え | axe・resident | tally_post・v_gutter_2・bed・bed_plank・kutsu・bones |
| nige_ato | 6 | 坂に点々と立つ吊り罠の竿と、輪を描く鴉 | 追う者と逃げた者の一夜。捨てた荷が、靴、桶、赤子の布の順に、坂の上へ続く。追っ手は、その脇へ吊り上げの罠を置いて回った | 追っ手を、追っ手の罠へ誘う | 最後まで捨てなかった物 | hound・axe | bones・wan・stone_carry・moufu・wan_fuse・clothes_small |
| nobori_retsu | 7 | 坂を登っていく灯 | 水を運ぶ列は、死んでも上の段へ登り続ける。先頭の灯が消えない限り、列は途切れない | 止め木を外し、列へ荷車を落とす | 擦り減った天秤棒の銀 | resident・axe・spear | v_gutter_2・stone_carry・oke_broken・kutsu_k・kutsu・oke_te |
| nuke_ana | 8 | 石垣の下で動く火 | 倉の石垣の下に、匙で掘った抜け穴。追っ手は、出口ではなく入口で待っている | 待ち伏せを破る | 穴の口の包み | spear・axe・lanternhound | wall_dry・soil_mound・stone_carry・wan_2・oke_broken・rubble_wall |
| o_fueishi | 0 | 弧に並ぶ、孔の開いた背の高い石と、なびく布 | 水の来る刻を、風の音で聞き分けた石。水が止まっても音は変わらず、水番は半年、来ない水を告げ続けた | 音の合間に忍び寄る・風で昇る | いちばん高い石の裏 |  |  |
| o_mizuban | 5 | 水の来ない溝の先に、崩れた石の塔 | 水番の塔。水が止まった日、下の段の者が塔を囲み、水番は水門の鍵を呑んで上から身を投げた | 崩れた肩から登る | 塔のいちばん高い角の品 | elite・axe・resident | v_gutter_2・rubble_small・bones・barricade・kuwa_k・watch_ruin |
| o_mizuguruma | 4 | 荷車の列の残骸と、舞う鴉 | 上の段へ売りに行く水の車列。下の段の者が襲い、樽を割った。水は誰にも渡らず、坂が吸った | 車の間で挟まれて戦う | 縛ったままの最後の車の荷 | axe・spear・elite | bucket_split・arrows_ground・kutsu・barricade・tenbin・helmet |
| o_monomi | 5 | 段の縁に立つ木の物見と、なびく布 | 下の段から上がる者を数える物見。数え紐は、上がった者より、落ちた者の方がずっと長い | 梯子を登り、床から飛び立つ | 物見の床の数え紐 | archer・axe・spear | stakes_row・wan・barrels・bedroll・v_gutter_2・watch_wood |
| o_namida | 6 | 坂に据わった大きな石の顔と、頬を伝う水 | 水の止まった段に、顔だけが届いた。目の縁に夜露が溜まるので、人はここへ椀を置く。椀の順で、殺し合う | 額へ登る・椀の列を守る者と戦う | 像の額の上 | resident・axe・spear | wan・wan_2・shrine_small・wan_shiro・oke_te・stone_carry |
| o_ookane | 1 | 斜めに地へ食い込んだ、家ほどの大鐘 | 王が鳴らさせた最後の鐘。鳴った夜に吊り手が切れ、下で待つ弟子七人へ伏せた。割れ目の奥で、まだ誰かが内側を叩いている | 割れ目から中へ入る・肩へ登る | 鐘の頂、吊り輪の脇 | ringer・resident・axe | kutsu・slab_a・bones・boulder_e・clothes・ookane |
| o_ori | 4 | 高い横木に吊られた三つの檻と、舞う鴉 | 水を盗んだ者を、下の段から見える高さに吊った。三日目からは、見張りの方が先に渇いた | 吊り番に気づかれず登る | 横木の上の鍵束 | axe・spear | bones・oke_broken・kutsu・wan・ori_bashira・rope_tangle |
| o_sabaki | 1 | 立石の輪と、その真ん中の火 | 段の争いを一人ずつの勝ち負けで裁いた輪。負けた段の水が止まる。勝った者が、いまも次の相手を待つ | 囲まれた輪で一対一 | 輪の真ん中の平石 | knight・axe | tally_post・bones・stone_carry・ishi_wa・helm_spear・wan |
| o_taizou | 4 | 横たわる大きな石の女と、そこから昇る煙 | 書を捧げる女の大像を、読めなくなった者たちが引き倒した。倒した者は行く所が無く、像の脇腹で煮炊きを始めた | 像の上を渡って襲う | 像の胸の上、石の書の間 | axe・spear | v_ishi_35・bed_straw・slab_a・rope_line・wan・rope_tangle |
| o_tsuka | 1 | 頂に傾いた石の立つ、草の塚 | 段を初めて積んだ頭領の塚。入口の石は外へ倒れている。押したのは、中からだった | 狭い石の道へ入る | 石室の棺の脇 | gutterbeast・resident・spear | wan_shiro・candles・stub・oke_broken・kutsu・wan |
| o_tsuribashi | 1 | 二つの石の台に渡した吊り橋と、その下の暗い溝 | 上の段と下の段を継ぐ、ただ一つの橋。両側の橋守りが、相手の縄を半分ずつ切った | 揺れる橋の上で一対一・下の溝を回る | 橋の真下に落ちた者の荷 | spear・elite・gutterbeast | v_step_24・kutsu・lantern_post・barricade・bones・rope_tangle |
| o_yakeya | 5 | 焼け残って一本だけ立つ煙突 | 水を分けなかった家を、隣の三軒が焼いた。煙突だけは、雨水を溜めるのに使えるので残した | 焼け跡を漁る者を襲う・煙突へ登る | 煙突の口の中 | axe・resident・hound・elite | oke_broken・wan・chair_broken・oke_te・yake_ato・shoe_one |
| sekisho | 5 | 道を塞ぐ跳ね棒と、関の灯 | 下の段の者を通さない関。通行の札は、もう誰も作れない | 突破する | 没収の指輪 | knight・spear・axe | creels・barricade・v_ishi_1_s・v_ishi_1_b・v_gutter_2・trunk |
| shio_batake | 8 | 白い段々の畑と、回る鴉 | 水が来なくなり、塩の上がった段々の畑。鍬を持つ者は、もう石しか出ない土を返す | 崩れた畦を伝って戦う | 畦の下の壺 | resident・spear・hound | wall_dry・rubble_wall・wall_dry_end・branch_3・kuwa_k・stick |
| toi_ore | 3 | 崖ぎわに立ち残った水道橋の一連と、落ちる水の光 | 水道橋の一連だけが立ち残り、水運びはまだ、落ちた樋の切れ目へ桶の水を注いでいる | 登る | 樋の上に置き忘れた銭 | resident・spear・axe | v_gutter_2・rubble_small・rubble_wall・kutsu_k・viaduct_arch・pier_broken |
| tori_no_ki | 4 | 鳥籠の下がった木と、舞う鴉 | 潮の刻を言う鳥が、籠ごと木に掛かっている。下に、耳を塞いで死んだ者たち | 飛ぶ相手を落とす | 木の根の耳栓 | cagebird・bonegull・axe | warataba・cage_bird・kutsu・wan_2・stone_carry・greyrock_6 |
| torikumi | 7 | 割れかけた大岩と、石を打つ音 | 石切りの矢を打ち込んだまま捨てた岩。割れ目は今も、一打ごとに広がる | 岩を回り込んで戦う | 岩の芯の晶 | axe・elite | kusabi・boulder_c・nomi_2・rubble_small・stone_carry・boulder_e |
| tsuna_oroshi | 9 | 段の上から下へ張られた長い綱 | 段から段へ荷を下ろした綱。上の者は、もう荷でなく石を下ろしてくる | 綱で滑り降りる | 下の荷置き場の銀 | resident・axe・spear | crate_trays・crane_frame・mooring_post・kago・sack_stack・crates |
| yomi_ishi | 8 | 擁壁の下の灯と、石を打つ音 | 段を支える擁壁に、積んだ者が隠して名を彫った。見つかった石だけが、抜かれている | 読む・壁ぎわで戦う | 裏に名のある石 | axe・spear | wall_dry・slab_a・rubble_small・nomi・lantern_post・oke_broken |
| 倒れた大像 | 5 | 横倒しの石像と、松明の煙 | 像の顔を削れば、像に見られずに済む。削る者たちは、顔の無い像の下で、初めて眠れた | 槌の音に紛れて背から近づく | 像の胸の空洞 | axe・elite・spear・mourner | rubble_small・colossus_fallen・head_statue・tools_dig・ladder_fallen・torch |
| 嘘の道しるべ | 5 | 等しい間で並ぶ積み石の列 | 積み石をたどれば村へ着く、と皆が信じていた。一つだけ、後から動かした者がいる | 上から石を落とす者の下を抜けるか、先に登って斬る | 動かされた石の下の包み | axe・spear・lanternhound・hound | cairn・pack・bones・boulder_c・rubble_small |
| 山城の切れ端 | 5 | 斜面に一枚だけ残る、崩れた城壁の影 | 壁の外から来る物に備えた。来たのは内からで、壁は両側へ崩れた | 壁を登って上から行くか、崩れ口から入るか | 壁番の武器箱 | archer・spear・elite・resident・knight | barricade・rubble_wall・rubble_small・arrows_ground・shield_broken・campfire |
| 岩陰の隠れ家 | 7 | 岩と岩の間に張った布の屋根と、薄い煙 | 追われて隠れ、見つからないまま年を取った。追う者は、とうに死んでいる | 正面か、屋根の布の上から落ちて入る | 隠した荷 | spear・axe・elite | bed_plank・oke・lamp_hand・jars_row・rubble_wall・barricade |
| 崖の祠 | 8 | 崖の途中に、灯が一つだけともる | 登れない者のために、登れた者が代わりに祈った。祈り手は、いまも代わりの名を呼び続けている | 登る・狭い棚で戦う | 祠の供え | laundress・knight・spear・elite・monk | lantern_ground・torch・candles・offering_grave・prayer_strips・cliff_shrine |
| 断崖の書庫 | 5 | 棚に並ぶ壺と、書見台を照らす灯 | 沈む国の名簿を、高い所へ高い所へと移した。写す者は、もう誰の名か知らない | 写す手が止まる前に背から | 名簿の束 | knight・spear・axe・mourner・elite | jars_row・book_stand・crate_coffer・candles・lantern_post・tsukue |
| 木の物見台 | 8 | 縁に立つ、傾いた木の物見台 | 来る者を見張る台。見張りは、来る者より、降りられなくなった自分を見ている | 梯子を登って射手を斬り、床から飛ぶ | 床の上の見張り箱 | archer・spear・resident・axe | watch_wood・arrows_ground・firewood・campfire・stool_pair・barrels |
| 段々の墓 | 8 | 斜面に段で並ぶ墓標と、鳥の輪 | 上の段ほど新しい。最後の段は、掘る者の数より墓の数が多い | 墓を掘る者を背から・起き上がる者に備える | 最上段の埋め残し | axe・spear・mourner・resident・knight | grave・grave_plank・grave_ringstone・grave_slab_broken・soil_mound・coffin_open |
| 焼かれた隊商 | 5 | 荷車の列と、まだ上がる煙 | 追われて止まったのではない。前の車が止まり、後ろの車が火を付けた | 列の両側から来る者を、車を盾に受ける | 縛られたままの荷 | axe・resident・spear・hound・elite | caravan_wreck・arrows_ground・sack_salt_torn・kutsu_small・pack・bones |
| 狼煙の継ぎ所 | 7 | 峰から真っ直ぐ上がる、太い狼煙 | 見えた煙と同じ煙を上げるのが決まり。初めの一本を誰が上げたのか、もう辿れない | 狼煙に乗って高く昇り、次の峰へ飛ぶ | 次の峰へ渡す筈の物 | spear・axe・elite・archer | signal_fire・woodpile・firewood・barrels・rubble_wall・oil_jar |
| 登り切れなかった者 | 8 | 岩に打った杭に結ばれ、風に鳴る赤い布 | あと二手で上の棚だった。先に登った者は、覗き込み、手を出さなかった | 布をたどって登り、上で待つ者と戦う | あと二手の荷 | elite・knight・axe | bones・pack・rope_tangle・helmet・mooring_post・cairn |
| 石落としの台 | 8 | 崖の縁に積んだ石の山と、はためく布 | 下を通る者は敵だと決めた。最初に落とした石が、誰に当たったかは話さない | 落ちて来る石の合間に登る・自分で梃子を引く | 台の下の武具 | axe・spear | boulder_d・rubble_small・stakes_row・rope_coil・cairn・boulder_e |
| 綱の途中の寝床 | 7 | 崖の途中に張り出した板と、そこから出る煙 | 一日では登り切れない崖に、寝るだけの板を掛けた。先に起きた者が、後の者の綱を解いて行った | 上から降りて、寝ている者の頭上を取る | 寝袋の下の路銀 | axe・spear・resident | deck_slab・plank_stack・bedroll・bed_straw・mooring_post・rope_coil_2 |
| 落ちた荷車 | 6 | 崖の下に割れた荷車と、その上を回る鳥 | 上の棚で車輪が外れた。荷は下へ、引き手は上へ残った。上の者は、まだ荷を下ろせと叫んでいる | 下で荷を漁る者と戦い、上の棚へ登って引き手を斬る | 下に銭、上に積み荷の本命 | axe・funamushi・spear・gutterbeast・lanternhound | wheel・cart・barrel_burst・jar_broken・crate_open・bones |
| 逆さの鐘楼 | 6 | 崖の縁の門に吊られた大きな鐘と、はためく布 | 下の谷へ音を落とすために、崖に鐘を吊った。谷の村が沈んでも、音だけは落とし続けた | 鐘を鳴らして下の敵を誘い、上から選んで降りる | 門の根の寄進箱 | spear・axe・elite・mourner | bell_gate・mooring_post・stone_carry・rope_coil・candles |
| 頂の巣 | 4 | 頂を回る大きな鳥の輪 | 光る物を集める鳥が、葬られた者の指輪を順に運び上げた | 登る・巣の主と戦う・滑空で逃げる | 巣の中の指輪 | cagebird・bonegull・cormorant | nest_big・bones・sakana_hone・helmet |
| 風の印と降り口 | 6 | 縁に立つ旗が、風で鳴りながらはためく | 荷を背負って飛んだ者たちが、風の読み方を旗で残した。最後に飛んだ者は、降りた所で待たれていた | 飛ぶ・降りた所で戦う | 降り口の荷 | spear・axe・lanternhound・resident | wind_mark・rope_coil_2・torch・cairn・canvas_heap・canvas_folded |
| 風よけの野営 | 4 | 石を積んだ風よけの陰から、煙が横へ流れる | 頂を目指した組が、風の止むのを待った。待つ間に、下りる理由を一人ずつ失くした | 眠る者を起こさずに斬るか、火を囲む全員と戦うか | 隊長の荷 | spear・axe | windbreak_camp・rubble_wall・campfire・bedroll・pack・hearth_pot |
| 風穴の番 | 5 | 岩の割れ目から布と葉が高く舞い上がる | 山が息をする所。昇った者は帰りにここへ落ちて来るので、番は下で待てばよかった | 番を斬って、風に乗って上の棚へ昇る | 上の棚の荷 | spear・axe・elite | wind_mark・rubble_small・rope_coil_2・boulder_c・bones・cairn |

## 黒砂の炉浜（場面 69種・置いた数 474、ほかに歩く出会い 44）

| 場面 | 数 | 遠くから見える物 | 起きた事 | する事 | 見返り | 敵 | 主な部品 |
|---|---|---|---|---|---|---|---|
| m_bota（中） | 3 | 湯気を引く、黒い三角の山 | 三代かけて積んだ滓の山。頂へ捨てに行く者は、毎日少しずつ長く歩いた | 崩れる坂を登る | 頂の小屋の武具 | resident・spear・ashghoul・axe | slag・log_a・smokehut・handcart_tipped・wind_mark・rubble_small |
| m_dai（中） | 2 | 噴気に囲まれた、平らな岩の台 | 噴気の上に張り出した平らな岩。風見の一族が、ここから帆で浜へ通った | 噴気に乗って台へ昇る・飛び立つ | 台の上の武具 | archer・axe・resident・spear | mooring_post・cliff_a・whale_vert・sack_stack・face_a・rope_coil |
| m_ibaya（中） | 2 | 屋根から煙を上げる大きな鋳場 | 最後の鐘を鋳た大屋。湯を注ぐ合図を出す者が居らず、全員がまだ、柄杓を持って並んでいる | 大屋の中の群れと戦う・煙に乗る | 炉の裏の武具 | resident・axe・spear・hammerer | rubble_small・kizuchi・bell_split・oke_ware・pot_big・woodpile |
| m_kazebei（中） | 3 | 風に向かって立つ、長い塀 | 炉の火を守るため、風へ向けて積んだ長い塀。裏で暮らした者は、火が消えた後も風を恐れた | 塀の切れ目を攻める | 塀の陰の武具 | axe・spear・resident | wall・reedhut・woodpile・oke_ware・hearth_pot・rubble_small |
| m_noriage（中） | 3 | 丘に乗り上げた、折れた大船 | 鐘を積んだ船が、いちばん高い潮で丘の上へ運ばれた。乗り手は、次の潮まで船を離れないと決めた | 傾いた甲板で戦う | 船底の武具 | spear・resident・axe・elite | ship_broken・wind_mark・shovel・hull_side・giant_anchor・kutsu_2 |
| m_rokkaku（中） | 3 | 六角の柱が集まった、城のような岩 | 柱の数を数える番がいた岩。数が合わない日は、番が一本に混じって立った | 柱から柱へ登る | いちばん奥の柱の下の武具 | resident・ashghoul・saltstatue・archer | basalt・slab_a・boulder_e・greyrock_6・boulder_c・tally_post |
| m_sanbon（中） | 3 | 丘に並んで煙を吐く、三本の石の塔 | 一の炉、二の炉、三の炉。火を分け合う決まりだったが、三の炉だけが火を返さなかった。いまも一の炉と二の炉の者が、三の炉を攻めている | 炉から炉へ、煙に乗って渡る | 三の炉のいちばん高い角の武具 | resident・axe・spear・elite | shovel・watch_ruin・rubble_small・helmet・wind_mark・oke_broken |
| m_suribachi（中） | 4 | 縁の高い、大きな掘り跡と櫓 | 銀を追って掘り下げた、すり鉢の穴。底に着いた日に、縁が一度に崩れた | 底へ降りて、登り返す | 底の櫓の武具 | resident・elite・crabhelm・slagcrab | ladder_lean・soil_mound・oke_broken・boulder_d・tools_dig・bones |
| m_takibashi（中） | 1 | 二つの滓の峰を継ぐ高い橋と、下の赤い光 | 滓の峰から峰へ、溶けた滓の桶を運ぶ橋。桶より先に、運び手が落ちるようになって、下の溝は二度と冷えない | 峰を登り、橋で挟まれる・熱い溝を抜ける | 向こうの峰の武具 | slagcrab・spear・elite・resident | bones・slag・greyrock_3・lantern_post・oke_broken・bucket_split |
| k_deshi | 6 | 二つの槌の音と、炉の赤い光 | 親方の拍に、弟子が合わせる。二人のどちらが先に止めるかを、もう誰も覚えていない | 拍を外して崩す | 弟子の初鎚 | hammerer・axe・resident | kugi・greyrock_5・wedge・kusabi・kutsu_2・crucible |
| k_entotsu | 7 | 煙を吐く、崩れた石の塔 | 見張りの塔を、炉の煙突に使った。登る煙が熱すぎて、番の者は降りられなくなった | 崩れた肩を登り、煙に乗って昇る | 塔のいちばん高い角の品 | resident・spear | slag・shovel・soil_mound・greyrock_6・plank_single・handcart_tipped |
| k_fukikko | 6 | 赤く明滅する坩堝と、太い煙 | 注ぐ型はもう無いのに、火だけは落とせない。鞴を踏む者の足は、とうに骨になっている | 火のそばで戦う | 炉口の飾り鋲 | resident・hammerer・elite | slag・tools_carp・kizuchi・plank_single・log_a・crucible |
| k_funetoki | 8 | 砂の上の船腹と、斧の音 | 船を鉄に戻す浜。釘の一本まで抜くが、船の名の板だけは、誰も燃やさない | 解く者と戦う | 船名の板 | axe・resident・elite | plank_single・rope_tangle・hull_side・kugi_bako・kugi・shavings |
| k_funki | 8 | 六つ数えるごとに噴き上がる湯気の柱 | 岩の割れ目から、六つ数えるごとに湯気が噴く。荷を吹き上げて岩へ上げる、近道だった | 噴気に乗って滑空する | 吹き上げられた包み | axe・spear | boulder_e・boulder_d・boulder_c・basalt・cloth_burnt・plank_single |
| k_garasu | 9 | 日を返して光る黒い岩 | 割れば刃になる黒い硝子。磨きすぎた者は、映った自分を相手だと思って斬り合った | 岩陰の射手へ寄る | 映らない鏡 | axe・archer・elite | greyrock_6・slab_a・helmet・arrows_ground・basalt・cloth_burnt |
| k_haihori | 6 | 灰の丘から伸びた手と、立つ煙 | 捨てた灰の中に、自分の灰が混じったと思い込んだ者。山を替えては、手で掘り返す | 足跡の途切れを読む | 灰の中の匙 | ashghoul・resident | kutsu_2・kutsu・soil_mound・plank_single・wan_fuse・shovel |
| k_hajimari | 3 | 頂に傾いた石の立つ、灰を被った塚 | 初めて砂を焼いて鉄を採った者の塚。灰を絶やすなと言い残したので、子孫は塚へ灰を掛け続け、入口は灰の下になった | 狭い石の道へ入る | 石室の棺の脇 | resident・ashghoul | soil_mound・bones・tsuka・oke_broken・wan・shovel |
| k_hassha | 8 | 岩へ延びる導火線と、休む者の煙 | 岩を割る前に、歌を歌い終わるまで離れる決まり。歌い手が死に、火を付ける者だけが残った | 導火線に火を付け、岩ごと吹き飛ばす | 岩の裏の箱 | axe・spear | wedge・stakes_row・rubble_small・plank_single・kutsu_2・kusabi |
| k_hiban | 7 | 三人が囲む火 | 種火を絶やすなと言われた三人。交代の者は来ず、薪はもう、椅子と寝台しか残っていない | 火を囲む背を襲う | 交代の札 | axe・spear・hound | plank_single・log_a・campfire・chair_broken・bed_plank・chopping_block |
| k_igata | 7 | 傾いた大坩堝の赤い光と、昇る煙 | 割れた鋳型の捨て野。大坩堝に、最後の一杯がまだ溶けたまま残っている。型を割る者は、中に残った子が出てくると信じている | 坩堝を傾け、溶けた鉄を型の列へ流す | 型の中の指輪 | axe・spear | shavings・jar_broken・greyrock_2・trough・crucible・kizuchi |
| k_iromi | 7 | 掘り跡の縁に立つ木の物見と、旗 | 炉の煙の色を見て、鉄の出来を知らせる物見。赤い旗が上がったまま、降ろす者がいない | 梯子を登り、床から飛び立つ | 物見の床の硝子 | archer・axe・resident | log_a・lamp_broken・bedroll・handcart_tipped・greyrock_2・oke_broken |
| k_iwami | 7 | 六角の岩の頂の射手と、旗 | 六角の岩の前で、海から戻る舟を数えた見張り。戻らない舟の分だけ、矢を立てた | 矢を避けて近づく | 見張りの遠眼鏡 | archer・spear・axe | basalt・arrows_ground・mooring_post・stakes_row・lamp_broken・bones |
| k_kagura | 6 | 輪になって回る火の粉 | 火の輪を回して、炉へ送る者を慰めた踊り。輪だけが、まだ回っている | 火の粉をかわす | 火の輪の留め具 | cinderfly・axe・spear | torch・bones・pew・musubi・ribbon・cloth_burnt |
| k_kaneba | 3 | 伏せた大鐘の並びと、小さな灯 | 鋳損ねた鐘の捨て場。どれも、鳴らすと違う人の名に聞こえる | 吊り鐘を鳴らして誘い、背を襲う | 鐘の内側の銘 | ringer・axe | bell_swamp・bell_split・lamp_broken・chain_line・rubble_small・greyrock_4 |
| k_kani | 7 | 岩の間で赤く光る殻 | 冷えると動けない蟹が、滓を背に塗って殻を継ぐ。塗り忘れた一匹の殻に、剣が焼き付いている | 殻の暗い所を斬る | 焼き付いた兜 | slagcrab | helm_spear・plank_single・greyrock_6・log_a・shield_broken・slag |
| k_kaokama | 6 | 目と口から火の漏れる、大きな石の顔 | 像の顔を炉にした。口から炭を入れ、目から煙を抜く。鉄より先に、中で祈っていた者が焼けた | ふいごの手を止めさせる | 像の額の上 | resident・elite | shovel・soil_mound・greyrock_3・wedge・slag・plank_single |
| k_kazayoke | 7 | 風下に人の形を残した岩 | 横風を避けて岩陰で眠り、砂に埋もれた者たち。形だけが残り、風が変わると、また少し見える | 岩を伝って射手へ寄る | 風待ちの財布 | archer・axe・spear | greyrock_3・bones・pack・boulder_a・tsue・shovel |
| k_kido | 10 | 坂を下る軌道と、その下の煙 | 鉱車の軌道は、橋が落ちた所で終わっている。それでも車は走り、下で待つ者が荷だけを拾った。いまは、荷でない物も落ちて来る | 止め木を外し、鉱車を下の者へ走らせる | 落ちた車の荷 | spear・axe・elite | log_a・plank_single・rubble_small・door_frame・lantern_post・shovel |
| k_kochi | 10 | 山腹に開いた岩の口と、その前の灯 | 坑口が崩れた夜。掘り出した穴に、中の者はいなかった。掘る者たちは、自分たちが中の者だと、まだ気づいていない | 洞の奥へ入る | 洞の奥の守り札 | resident・spear | lamp_broken・boulder_e・soil_mound・rubble_small・slab_a・bones |
| k_kudaki | 4 | 砕かれていく大きな石の女と、砂埃 | 石灰が足りず、大像を足から砕いて焼いた。胸まで来た時、砕き手は像の顔に覚えがあると言った | 像の上から襲う | 像の胸の上の品 | axe・resident・hammerer | soil_mound・stone_carry・rubble_small・kizuchi・wedge・colossus_fallen |
| k_kusari | 2 | 高い渡り足場と、垂れた鎖 | 逃げた者を吊った渡り足場。石負いは、下ろしてやる代わりに、足もとで眠っている | 足場に登る | 鎖の端の環 | giant・spear | oke_broken・bones・kutsu・soil_mound・chain_line・ladder_lean |
| k_mushi | 5 | 板の隙間から湯気の漏れる小屋 | 地の湯で体を洗った蒸し小屋。湯は熱くなりすぎ、番の者は戸を外から押さえている | 湯気の中で戦う | 湯の花 | tubeworm・axe | tarai・kutsu_2・plank_single・log_a・nuno_2・greyrock_1 |
| k_nageishi | 6 | 空を指して止まった、石投げの長い腕 | 石投げで炉へ投げ込んだのは、石ではなかった。前の日に捕えた、炉の者たちだった。腕は最後の一人を放って、止まっている | 投げ手の輪を崩す・枠の肩へ登る | 重り箱の下 | axe・spear・elite | boulder_e・barrels・bones・kutsu_2・kutsu_k・kutsu |
| k_nukegara | 3 | 立ったまま残った人の形の鋳型と、灯 | 人の形に焼けた土が、列のまま残っている。中の者は溶けて鐘になった。時々、一つが動く | 動く一体を見抜く | 抜けた者の名札 | saltstatue・axe | saltman_a・helmet・kutsu_2・soil_mound・saltman_b・lantern_post |
| k_ochiishi | 11 | 崖の縁に寄せた石と、旗 | 谷の道を通る者から取った通行料。払わない者の上へ、縁から石を落とした。払った者にも | 裏から登り、縁の大石のくさびを抜く | 落とし賃の袋 | resident・axe | greyrock_6・boulder_e・helmet・ladder_lean・mooring_post・bones |
| k_ori | 6 | 赤い火の上に吊られた檻と、昇る煙 | 冷えた者を温める、と触れて吊った檻。下の火は、温める火の太さではなかった | 火の番の目を盗んで登る | 横木の上の留め金 | resident・spear・axe・elite | log_a・shovel・cloth_burnt・bones・ori_bashira・campfire |
| k_shizumu | 4 | 砂に沈んだ大屋根 | 黒い砂に、鋳場が屋根まで沈んだ。沈む間も、中の者は湯を注いでいた | 屋根の下へ潜る | 梁の上の箱 | crabhelm・resident・spear | slab_a・greyrock_4・oke_broken・roof_ruin・plank_single・boulder_d |
| k_shotai | 8 | 焼けた荷車の列と、舞う鴉 | 荷車を並べて一夜を越そうとした隊商。火の粉が一つ、油の荷へ落ちた | 焼け跡を漁る者を襲う | 焼け残りの帳面 | axe・spear・hound | plank_single・cloth_burnt・cart・moufu_2・crate_smashed・barrel_burst |
| k_su | 8 | 六角の岩の頂の、火の粉の上がる巣 | 火の無い岩の頂に、熾を盗んで巣を温める鴉。盗みに入った炉の釦や銀も、一緒に敷いてある | 六角の岩を登る | 落ちた銀 | emberbird・axe | branch_1・branch_2・basalt・bones・stakes_row・plank_single |
| k_sumiguruma | 5 | まだ煙の上がる、焼けた車の列 | 炭を運ぶ車の列が、自分の荷で焼けた。止まれば燃え移ると知って、先頭は一晩走り続けた | 燃え残りの間で戦う | 縛ったままの最後の車の荷 | axe・spear・cindergoat | cloth_burnt・barrel_burst・wheel_k・lamp_broken・caravan_wreck・sack_stack |
| k_sumiyaki | 9 | 炭窯の煙 | 骨まで炭にする窯。焼く木が尽きた後も、煙は同じ色で上がっている | 煙の中で戦う | 窯の口の銭 | axe・ashghoul・spear | cloth_burnt・log_a・woodpile・firewood・bones・branch_1 |
| k_sunahire | 3 | 砂から突き出た肋骨の列 | 砂に埋まった船の肋。足音の乱れた者から、下へ引かれていった。岩の上だけが安全だ | 岩から岩へ渡る | 肋の間の銀 | sandfin | whale_rib・boulder_e・boulder_b・rope_line・kutsu・slab_a |
| k_suteba | 7 | 煙を上げる、黒い滓の山 | 炉から出た滓を捨てる山。桶の列は途切れず、熱い滓の中に、捨てた者自身も混じっていく | 山へ登り、熱い滓の玉を列へ転がす | 山の頂の銀粒 | resident・ashghoul | slag・oke_broken・cloth_burnt・greyrock_5・bucket_over・handcart_tipped |
| k_tameshi | 3 | 立石の輪の中の火花 | 打った刃を、打った者が自分で試す輪。折れた方が焼かれる。親方は一度も負けず、弟子が一人も残っていない | 囲まれた輪で一対一 | 輪の真ん中の黒い平石 | axe・elite・hammerer | cloth_burnt・bones・helm_spear・ishi_wa・greyrock_3・kutsu_2 |
| k_tategushi | 8 | 竪穴の上の巻き上げ櫓 | 竪穴に綱が降りたまま、巻き手は合図を待っている。下からの合図は、三日前から同じ間で続く | 櫓を守る者と戦う | 巻き手の賃札 | resident・spear・elite | soil_mound・lamp_broken・shovel・stakes_row・wedge・tools_dig |
| k_tsuna | 12 | 六角の岩から下へ張られた綱 | 高い岩の荷置き場から、浜へ荷を下ろした綱。縄番は、落ちた仲間の名を縄ごとに憶えている | 綱で滑り降りる | 下の荷の銀 | axe・spear・archer | kutsu_2・mooring_post・oke_broken・wedge・cloth_burnt・kago |
| k_wataribashi | 2 | 二つの滓の山を継ぐ吊り橋と、下の赤い光 | 滓の山から山へ、銀のある滓だけを渡す橋。渡り賃は、荷の重さでなく、体の重さで取った | 橋の上で挟まれる・下の熱い溝を抜ける | 橋の下に落ちた銀 | spear・elite・slagcrab・resident | v_step_24・greyrock_3・lantern_post・kutsu_2・sus_bridge_25・slag |
| k_yagi | 9 | 崖の途中の白い塩と、動く影 | 火口の壁に、塩を求めて山羊が集まる。山羊飼いは足場の選び方を習い、最後の一歩だけ間違えた | 落とされずに登る | 山羊飼いの笛 | cindergoat | bones・lamp_broken・salt_blocks・salt_loaves・tsue・boulder_d |
| k_yagura | 5 | 傾いて焼け残った、三層の木の櫓 | 炉を落とすために百人で曳いた櫓。砂が片方の車輪だけを呑み、傾いて止まった所を、下から焼かれた | 梯子を登り、三層を攻め上がる・頂から飛ぶ | 櫓のいちばん上の床 | archer・axe・spear | arrows_ground・bones・cloth_burnt・barricade・rope_tangle・rope_line |
| k_yakeya | 4 | まだ煙を吐く、一本だけの煙突 | 炉守りの家。火の番の者が、家の竈だけを消し忘れた。煙突は今も温かく、灰の中の者は、寒いと言う | 焼け跡で挟まれる・煙突へ登り煙で昇る | 煙突の口の縁 | ashghoul・axe・spear | cloth_burnt・plank_single・soil_mound・log_a・lamp_broken・chair_broken |
| 倒れた大像 | 8 | 横倒しの石像と、松明の煙 | 像の顔を削れば、像に見られずに済む。削る者たちは、顔の無い像の下で、初めて眠れた | 槌の音に紛れて背から近づく | 像の胸の空洞 | axe・elite・resident・ringer | rubble_small・colossus_fallen・head_statue・tools_dig・ladder_fallen・torch |
| 嘘の道しるべ | 8 | 等しい間で並ぶ積み石の列 | 積み石をたどれば村へ着く、と皆が信じていた。一つだけ、後から動かした者がいる | 上から石を落とす者の下を抜けるか、先に登って斬る | 動かされた石の下の包み | axe・spear・hound・slagcrab | cairn・pack・bones・rubble_small・boulder_c |
| 山城の切れ端 | 7 | 斜面に一枚だけ残る、崩れた城壁の影 | 壁の外から来る物に備えた。来たのは内からで、壁は両側へ崩れた | 壁を登って上から行くか、崩れ口から入るか | 壁番の武器箱 | spear・archer・axe・resident・elite | rubble_wall・rubble_small・shield_broken・campfire・barricade・arrows_ground |
| 岩陰の隠れ家 | 12 | 岩と岩の間に張った布の屋根と、薄い煙 | 追われて隠れ、見つからないまま年を取った。追う者は、とうに死んでいる | 正面か、屋根の布の上から落ちて入る | 隠した荷 | spear・axe・elite | bed_plank・oke・lamp_hand・rubble_wall・barricade・jars_row |
| 崖の祠 | 12 | 崖の途中に、灯が一つだけともる | 登れない者のために、登れた者が代わりに祈った。祈り手は、いまも代わりの名を呼び続けている | 登る・狭い棚で戦う | 祠の供え | spear・monk・resident・ringer・mourner | lantern_ground・torch・candles・offering_grave・prayer_strips・cliff_shrine |
| 断崖の書庫 | 12 | 棚に並ぶ壺と、書見台を照らす灯 | 沈む国の名簿を、高い所へ高い所へと移した。写す者は、もう誰の名か知らない | 写す手が止まる前に背から | 名簿の束 | elite・spear・resident・hammerer・axe | jars_row・book_stand・crate_coffer・candles・lantern_post・tsukue |
| 木の物見台 | 9 | 縁に立つ、傾いた木の物見台 | 来る者を見張る台。見張りは、来る者より、降りられなくなった自分を見ている | 梯子を登って射手を斬り、床から飛ぶ | 床の上の見張り箱 | resident・spear・axe・archer | watch_wood・barrels・arrows_ground・firewood・campfire・stool_pair |
| 段々の墓 | 10 | 斜面に段で並ぶ墓標と、鳥の輪 | 上の段ほど新しい。最後の段は、掘る者の数より墓の数が多い | 墓を掘る者を背から・起き上がる者に備える | 最上段の埋め残し | axe・spear・resident・ashghoul・headsman | grave・grave_plank・grave_ringstone・grave_slab_broken・soil_mound・coffin_open |
| 焼かれた隊商 | 8 | 荷車の列と、まだ上がる煙 | 追われて止まったのではない。前の車が止まり、後ろの車が火を付けた | 列の両側から来る者を、車を盾に受ける | 縛られたままの荷 | axe・resident・spear・slagcrab・tiderider | caravan_wreck・arrows_ground・kutsu_small・pack・bones・sack_salt_torn |
| 狼煙の継ぎ所 | 9 | 峰から真っ直ぐ上がる、太い狼煙 | 見えた煙と同じ煙を上げるのが決まり。初めの一本を誰が上げたのか、もう辿れない | 狼煙に乗って高く昇り、次の峰へ飛ぶ | 次の峰へ渡す筈の物 | spear・axe・elite・archer・resident | signal_fire・woodpile・firewood・barrels・rubble_wall・oil_jar |
| 登り切れなかった者 | 11 | 岩に打った杭に結ばれ、風に鳴る赤い布 | あと二手で上の棚だった。先に登った者は、覗き込み、手を出さなかった | 布をたどって登り、上で待つ者と戦う | あと二手の荷 | elite・axe・knight・monk | bones・pack・rope_tangle・helmet・mooring_post・cairn |
| 石落としの台 | 11 | 崖の縁に積んだ石の山と、はためく布 | 下を通る者は敵だと決めた。最初に落とした石が、誰に当たったかは話さない | 落ちて来る石の合間に登る・自分で梃子を引く | 台の下の武具 | axe・spear | boulder_e・boulder_d・rubble_small・stakes_row・rope_coil・cairn |
| 綱の途中の寝床 | 15 | 崖の途中に張り出した板と、そこから出る煙 | 一日では登り切れない崖に、寝るだけの板を掛けた。先に起きた者が、後の者の綱を解いて行った | 上から降りて、寝ている者の頭上を取る | 寝袋の下の路銀 | axe・spear・resident・archer | deck_slab・plank_stack・bedroll・bed_straw・mooring_post・rope_coil_2 |
| 落ちた荷車 | 11 | 崖の下に割れた荷車と、その上を回る鳥 | 上の棚で車輪が外れた。荷は下へ、引き手は上へ残った。上の者は、まだ荷を下ろせと叫んでいる | 下で荷を漁る者と戦い、上の棚へ登って引き手を斬る | 下に銭、上に積み荷の本命 | axe・hound・spear・cindergoat | wheel・cart・jar_broken・bones・crate_smashed・sack_salt_torn |
| 逆さの鐘楼 | 13 | 崖の縁の門に吊られた大きな鐘と、はためく布 | 下の谷へ音を落とすために、崖に鐘を吊った。谷の村が沈んでも、音だけは落とし続けた | 鐘を鳴らして下の敵を誘い、上から選んで降りる | 門の根の寄進箱 | spear・axe・ringer・elite・resident | bell_gate・mooring_post・stone_carry・rope_coil・candles |
| 頂の巣 | 5 | 頂を回る大きな鳥の輪 | 光る物を集める鳥が、葬られた者の指輪を順に運び上げた | 登る・巣の主と戦う・滑空で逃げる | 巣の中の指輪 | emberbird・bonegull | nest_big・bones・sakana_hone・helmet |
| 風の印と降り口 | 10 | 縁に立つ旗が、風で鳴りながらはためく | 荷を背負って飛んだ者たちが、風の読み方を旗で残した。最後に飛んだ者は、降りた所で待たれていた | 飛ぶ・降りた所で戦う | 降り口の荷 | axe・spear・cindergoat・elite・hammerer | wind_mark・torch・rope_coil_2・cairn・plank_path・canvas_heap |
| 風よけの野営 | 7 | 石を積んだ風よけの陰から、煙が横へ流れる | 頂を目指した組が、風の止むのを待った。待つ間に、下りる理由を一人ずつ失くした | 眠る者を起こさずに斬るか、火を囲む全員と戦うか | 隊長の荷 | spear・axe・resident | windbreak_camp・rubble_wall・campfire・bedroll・pack・hearth_pot |
| 風穴の番 | 10 | 岩の割れ目から布と葉が高く舞い上がる | 山が息をする所。昇った者は帰りにここへ落ちて来るので、番は下で待てばよかった | 番を斬って、風に乗って上の棚へ昇る | 上の棚の荷 | spear・axe・elite | wind_mark・rubble_small・rope_coil_2・boulder_b・boulder_e・cairn |
