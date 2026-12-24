for i in $(seq 117); do git -C /home/user/project_CLEF log --oneline -6 | grep -q "便3" && break; sleep 5; done; git -C /home/user/project_CLEF log --oneline -3; date +%T
