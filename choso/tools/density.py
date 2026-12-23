"""密度の検査は tools/audit_world.py に統合した。ここから呼んでも同じ（build/audit.md の一番上の表と build/density.png）。"""
import os,sys
os.execv(sys.executable,[sys.executable,os.path.join(os.path.dirname(os.path.abspath(__file__)),'audit_world.py')]+[a for a in sys.argv[1:] if a!='--map'])
