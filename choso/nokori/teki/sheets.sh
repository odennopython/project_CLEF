cd $(dirname $0); H=/home/user/project_CLEF/choso/tools/heavy.sh; export HEAVY_MAX=200
$H node run.js sheet knight 7 "$(node cells.mjs knight idle:0 walk:.1,.6 k_slash:.6,.78,.88,1.3 k_thrust:.6,.82,1.2 k_over:.9,1.04,1.13,1.75 k_bash:.7,.86,1.1 k_follow:.5,.66,1.05 k_broken:.8)" > sh.log 2>&1
$H node run.js sheet archer 7 "$(node cells.mjs archer idle:0 walk:.1,.6 a_shot:.6,1.2,1.35,2 a_fan:.7,1.4,1.52 a_stab:.7,.86,1.2 a_hop:.32 a_stag:.8)" >> sh.log 2>&1
$H node run.js sheet monk 7 "$(node cells.mjs monk idle:0 walk:.1,.6 m_pool:.9,1.06,1.7 m_wave:.95,1.1,1.8 m_ring:.9,1.02,1.8 m_staff:.76,.9,1.02,1.45)" >> sh.log 2>&1
$H node run.js sheet diver 7 "$(node cells.mjs diver idle:0 walk:.1,.6 d_rise:.5,.76,.9,1.7 d_rake:.7,.88,1.4,1.56,2.1 d_lunge:.8,.98,1.16,1.9)" >> sh.log 2>&1
$H node run.js sheet giant 7 "$(node cells.mjs giant idle:0 walk:.1,.6 g_slam:.95,1.28,1.4,2.3 g_sweep:1.05,1.26,1.4,2.1 g_stomp:.9,1.03 g_back:.84,1.02 g_throw:1.0,1.46)" >> sh.log 2>&1
$H node run.js sheet boss_salt 7 "$(node cells.mjs boss_salt idle:0 walk:.1 bs_sweep:1.0,1.18,1.6 bs_back:.62,.8 bs_thrust:1.0,1.2 bs_twin:.98,1.14,2.02 bs_slam:1.2,1.42,2.3 bs_stomp:.92,1.04 bs_spikes:1.02,1.14 bs_beam:1.4,2.6 bs_judge:1.1 bs_leap:1.24,1.54 bs_tide:1.4,1.56)" >> sh.log 2>&1
echo SHEETSDONE >> sh.log
