cd $(dirname $0)/t; for k in "$@"; do ffmpeg -loglevel error -y -i ${k}_v0.png -i ${k}_v1.png -filter_complex "[0]scale=-1:440[a];[a][1]hstack" p_$k.png; done
