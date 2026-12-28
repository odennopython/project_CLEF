import sys, shutil
B=sys.argv[1]+'/'
exec(open('/tmp/claude-0/s/678062605581/scratchpad/omoi/ateru52.py',encoding='utf8').read().split('# ---- 描く細かさ')[0].split("B=sys.argv[1]+'/'")[1])
N='/tmp/claude-0/s/678062605581/scratchpad/omoi/nana/'
# ---- 武器が手から離れたままになる：手の中の本当の位置を武器そのものに持たせ、背・腰から戻る時は必ずそこへ戻す
R('arms.js',[("if (L.mat.depth) m.customDepthMaterial = L.mat.depth; h.add(m); return m; };","if (L.mat.depth) m.customDepthMaterial = L.mat.depth; m.userData.te = [m.position.clone(), m.quaternion.clone()]; h.add(m); return m; };"),
("const stow = (p.mo?.cl?.X?.stow ?? 0) > 0; let y = 0, sp = 0;","const X9 = p.mo?.cl?.X; if (X9 && X9.stow > 0 && X9.wn !== X9.wo) X9.wo = X9.wn; else { if (X9?.stow > 0) X9.stow = 0; /* 背の置き場を今のコマで決めていない＝置き去り。手へ戻す */ for (const m of [B0, W1.off]) { const t = m?.userData.te; if (t && /^hand/.test(m.parent?.name ?? '') && m.position.distanceToSquared(t[0]) > 1e-6) { m.position.copy(t[0]); m.quaternion.copy(t[1]); m.updateMatrixWorld(true); } } } const stow = (X9?.stow ?? 0) > 0; let y = 0, sp = 0;")])
R('anim/climb.js',[("    const e = X.stow; for (const o of wpn) {","    X.wn = (X.wn ?? 0) + 1; const e = X.stow; for (const o of wpn) {"),
("if (m !== o.m) { o.m = m; if (m) { o.p0 = m.position.clone(); o.q0 = m.quaternion.clone(); } o.moved = 0; }","if (m !== o.m) { o.m = m; if (m) { const te = m.userData.te; o.p0 = (te?.[0] ?? m.position).clone(); o.q0 = (te?.[1] ?? m.quaternion).clone(); } o.moved = 0; }"),
("if (!o.moved) { o.p0.copy(m.position); o.q0.copy(m.quaternion); }","if (!o.moved) { const te = m.userData.te; o.p0.copy(te?.[0] ?? m.position); o.q0.copy(te?.[1] ?? m.quaternion); }")])
R('glide.js',[("w.position.copy(G0.x); w.quaternion.copy(G0.q);","const te = w.userData.te; w.position.copy(te?.[0] ?? G0.x); w.quaternion.copy(te?.[1] ?? G0.q);")])
