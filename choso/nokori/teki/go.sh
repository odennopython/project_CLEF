#!/bin/bash
cd $(dirname $0); n=$1; shift; echo "$@" > $n.rest; while [ -n "$(cat $n.rest | tr -d ' \n')" ]; do HEAVY_MAX=299 /home/user/project_CLEF/choso/tools/heavy.sh ./many.sh $n $(cat $n.rest); done; echo ALLDONE >> $n.all
