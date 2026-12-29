#!/usr/bin/env python3
"""野の中身（js/tenkuu/no.js）を、都の入口 js/tenkuu/tenkuu.js につなぐ当て布。使い方：ateru.py <choso/dev の写し>。見つからない・二つ以上ある時は止まる"""
import sys, pathlib
p = pathlib.Path(sys.argv[1]) / 'js/tenkuu/tenkuu.js'; s = p.read_text()
IRI = 'new No(this)' in s  # 統合の係が本体へ入れた後は、都の入口の分は飛ばす
def nao(a, b):
    global s
    if IRI: return
    if s.count(a) != 1: raise SystemExit(f'{p.name}：{s.count(a)} か所：{a[:80]}')
    s = s.replace(a, b)
nao("import { sites, BUN, TAKA } from './teki.js';", "import { sites, BUN, TAKA } from './teki.js';\nimport { No } from './no.js';")
nao("this.HK = new Hikari(this); }", "this.HK = new Hikari(this); this.NN = new No(this); }")
nao("this.K ??= new Shikake(this);", "this.K ??= new Shikake(this); await this.NN.hairu().catch(e => console.error('野の中身', e.message));")
nao("await me.M.soroe({ x, z }); }", "await me.M.soroe({ x, z }); for (let i = 0; i < 160 && me.NN.matsu({ x, z }); i++) await new Promise(r => setTimeout(r, 6)); }")
nao("this.on = 0; this.K?.katazuke();", "this.on = 0; this.NN.deru(); this.K?.katazuke();")
nao("tick(dt, T) { this.HK.tick(dt, T); if", "tick(dt, T) { this.HK.tick(dt, T); this.NN.tick(dt, T); if")
p.write_text(s)
p = pathlib.Path(sys.argv[1]) / 'js/tenkuu/kami_mono.js'; s = p.read_text(); IRI = 'noW(BUKI9)' in s  # 野の武器を同じ一覧へ足し、絵の道を物ごとの置き場から引く
nao("import { M9 } from './kami_m.js';", "import { M9 } from './kami_m.js';\nimport { noW } from './no_buki.js';")
nao("export function kamiW(D) { for", "export function kamiW(D) { noW(BUKI9); for")
nao("(BUKI9[id] ? KA + 'i/' :", "(BUKI9[id] ? BUKI9[id].at.replace(/w\\/$/, 'i/') :")
nao("(id.startsWith('tk_') ? KA + 'i/' :", "(id.startsWith('no_y_') ? 'assets/tenkuu_no/i/' : id.startsWith('tk_') ? KA + 'i/' :")
p.write_text(s); print('野：当てた')
