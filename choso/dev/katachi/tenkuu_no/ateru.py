#!/usr/bin/env python3
"""野の中身（js/tenkuu/no.js）を、都の入口 js/tenkuu/tenkuu.js につなぐ当て布。使い方：ateru.py <choso/dev の写し>。見つからない・二つ以上ある時は止まる"""
import sys, pathlib
p = pathlib.Path(sys.argv[1]) / 'js/tenkuu/tenkuu.js'; s = p.read_text()
if 'new No(this)' in s: print('野：もう入っている'); sys.exit()
def nao(a, b):
    global s
    if s.count(a) != 1: raise SystemExit(f'tenkuu.js：{s.count(a)} か所：{a[:80]}')
    s = s.replace(a, b)
nao("import { sites, BUN, TAKA } from './teki.js';", "import { sites, BUN, TAKA } from './teki.js';\nimport { No } from './no.js';")
nao("this.HK = new Hikari(this); }", "this.HK = new Hikari(this); this.NN = new No(this); }")
nao("this.K ??= new Shikake(this);", "this.K ??= new Shikake(this); await this.NN.hairu().catch(e => console.error('野の中身', e.message));")
nao("await me.M.soroe({ x, z }); }", "await me.M.soroe({ x, z }); for (let i = 0; i < 160 && me.NN.matsu({ x, z }); i++) await new Promise(r => setTimeout(r, 6)); }")
nao("this.on = 0; this.K?.katazuke();", "this.on = 0; this.NN.deru(); this.K?.katazuke();")
nao("tick(dt, T) { this.HK.tick(dt, T); if", "tick(dt, T) { this.HK.tick(dt, T); this.NN.tick(dt, T); if")
p.write_text(s); print('野：当てた')
