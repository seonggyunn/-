import type { Kind } from "./catalog";

/** 공개 후 결과 요약: 가장 많이 받은 상, 몇 관왕인지 */
export function summarize(list: { title: string; kind: Kind }[]) {
  const byTitle = new Map<string, { title: string; count: number; kind: Kind }>();
  for (const a of list) {
    const key = a.title.replace(/\s+/g, "");
    const cur = byTitle.get(key);
    if (cur) cur.count++;
    else byTitle.set(key, { title: a.title, count: 1, kind: a.kind });
  }
  const top = [...byTitle.values()].sort((a, b) => b.count - a.count);
  return { total: list.length, distinct: top.length, top };
}
