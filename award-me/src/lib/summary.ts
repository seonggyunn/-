import type { Kind } from "./catalog";

export type Ranked = { title: string; count: number; kind: Kind; rank: number; tie: boolean };

/**
 * 공개 후 결과 요약: 가장 많이 받은 상, 몇 관왕인지.
 * 개수가 같으면 같은 순위(공동 1위)로 매기고, 같은 개수끼리는 먼저 받은 상이 앞에 와요.
 */
export function summarize(list: { title: string; kind: Kind }[]) {
  const byTitle = new Map<string, { title: string; count: number; kind: Kind; first: number }>();
  list.forEach((a, i) => {
    const key = a.title.replace(/\s+/g, "");
    const cur = byTitle.get(key);
    if (cur) cur.count++;
    else byTitle.set(key, { title: a.title, count: 1, kind: a.kind, first: i });
  });
  const sorted = [...byTitle.values()].sort((a, b) => b.count - a.count || a.first - b.first);
  const top: Ranked[] = sorted.map((t) => {
    const rank = 1 + sorted.filter((x) => x.count > t.count).length;
    const tie = sorted.filter((x) => x.count === t.count).length > 1;
    return { title: t.title, count: t.count, kind: t.kind, rank, tie };
  });
  return { total: list.length, distinct: top.length, top };
}

/** 순위 이름: 1위는 "가장 많이 받은 상", 같은 개수면 "공동 ○위" */
export const rankLabel = (t: Ranked) => (t.rank === 1 ? (t.tie ? "공동 1위" : "가장 많이 받은 상") : `${t.tie ? "공동 " : ""}${t.rank}위`);

/** 순위별 메달 색 (같은 순위는 같은 색) */
export const rankMetal = (rank: number) => (rank === 1 ? "gold" : rank === 2 ? "silver" : "bronze") as "gold" | "silver" | "bronze";
