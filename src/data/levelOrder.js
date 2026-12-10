// Shared ordering for library content: easiest level first, then by the plan
// day it belongs to (pieces without a day come after those with one). The
// sort is stable, so items keep their written order otherwise.

export const LEVEL_RANK = { A1: 0, A2: 1, B1: 2, B2: 3, C1: 4 };

export function byLevel(items, levelOf = (x) => x.level) {
  const rank = (x) => LEVEL_RANK[levelOf(x)] ?? 9;
  const day = (x) => x.day ?? 999;
  return [...items].sort((a, b) => rank(a) - rank(b) || day(a) - day(b));
}
