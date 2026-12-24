# 一つずつ、優先の枠で
cd /tmp/claude-0/s/678062605581/scratchpad/w2; H=/home/user/project_CLEF/choso/tools/heavy.sh; export HEAVY_PRI=1 HEAVY_MAX=600
$H bash om7.sh 今 kl > om_今.log 2>&1
$H bash om7.sh 直 kc > om_直.log 2>&1
PX=k1 $H bash kuro.sh > k1.log 2>&1
echo 済み > jun.ok
