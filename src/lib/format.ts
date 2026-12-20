/** 0..1 → "62%"; tiny non-zero progress shows "<1%" so first answers visibly count. */
export const pct = (n: number) => (n > 0 && n < 0.005 ? '<1%' : `${Math.round(n * 100)}%`)
