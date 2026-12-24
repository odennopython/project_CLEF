cd /tmp/claude-0/s/678062605581/scratchpad/w2; export NODE_PATH=/opt/node22/lib/node_modules
timeout 280 node gpu.cjs $PWD/base > gpu_前.log 2>&1; timeout 280 node gpu.cjs $PWD/stage > gpu_後.log 2>&1
