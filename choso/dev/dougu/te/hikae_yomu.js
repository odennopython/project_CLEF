// 束ねた形で、式の控えが読まれているか。全体の数・使った数・合わなかった数
async () => { const { g, nap } = TE; await nap(2000); const k = g.R?.hikae?.kazu ?? globalThis.__g?.R?.hikae?.kazu; return [k ?? '控えが無い', k?.zen > 0 ? '合格' : '不合格']; }
