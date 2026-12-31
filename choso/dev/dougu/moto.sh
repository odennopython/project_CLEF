cd /home/user/project_CLEF/choso/dev; mkdir -p $2; seq 0 7 | xargs -P3 -I{} sh -c 'timeout 420 node dougu/te.cjs '$1' moto_e '$2' {} 8 > '$2'/l{} 2>&1'; cat $2/l?
