"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { PER_PAGE, type Base, type Kind, type Metal } from "@/lib/catalog";
import { Trophy } from "./Trophy";

export type ShelfAward = { id: string; kind: Kind; metal: Metal; base: Base; fromName: string };

type Props = {
  year: number;
  awards: ShelfAward[];
  isOwner: boolean;
  giveHref: string;
  /** 이 브라우저에서 내가 준 트로피 */
  mine: Set<string>;
  onOpen: (a: ShelfAward) => void;
};

/** 트로피 진열장. 12개씩 한 칸이고, 옆으로 밀어서 다음 칸을 봐요. */
export function Shelf({ year, awards, isOwner, giveHref, mine, onOpen }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const cur = useRef(0);
  const [pg, setPg] = useState(0);

  const pages: ShelfAward[][] = [];
  for (let i = 0; i < awards.length; i += PER_PAGE) pages.push(awards.slice(i, i + PER_PAGE));
  // 친구에게는 항상 빈 자리(+)가 보이게 마지막 칸이 꽉 찼으면 빈 칸을 하나 더 둬요.
  if (!pages.length || (!isOwner && pages[pages.length - 1].length === PER_PAGE)) pages.push([]);

  const go = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const n = Math.max(0, Math.min(pages.length - 1, i));
    const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: n * el.clientWidth, behavior: smooth ? "smooth" : "auto" });
  };
  // 스크롤할 때마다 다시 그리지 않도록, 칸 번호가 바뀔 때만 상태를 바꿔요.
  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    const n = Math.round(el.scrollLeft / el.clientWidth);
    if (n !== cur.current) {
      cur.current = n;
      setPg(n);
    }
  };

  return (
    <>
      <div className="cab">
        <div className="sign">{year} AWARDS</div>
        <div className="pages" ref={ref} onScroll={onScroll}>
          {pages.map((list, pi) => (
            <div className="page" key={pi} role="group" aria-label={`진열장 ${pi + 1}번째 칸`}>
              {[0, 1, 2].map((r) => (
                <div className="row" key={r}>
                  {[0, 1, 2, 3].map((c) => {
                    const a = list[r * 4 + c];
                    if (a) {
                      const m = mine.has(a.id);
                      return (
                        <button
                          key={a.id}
                          className={m ? "slot mine" : "slot"}
                          onClick={() => onOpen(a)}
                          aria-label={`${a.fromName}님이 준 트로피${m ? " (내가 준 상)" : ""}`}
                        >
                          <Trophy k={a.kind} m={a.metal} b={a.base} />
                          <span className="nm">{a.fromName}</span>
                        </button>
                      );
                    }
                    return isOwner ? (
                      <span key={c} className="slot empty"><i /></span>
                    ) : (
                      <Link key={c} className="slot empty" href={giveHref} aria-label="상 수여하기"><i>+</i></Link>
                    );
                  })}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      {pages.length > 1 ? (
        <div className="pager">
          <button disabled={pg === 0} onClick={() => go(pg - 1)} aria-label="이전 칸">‹</button>
          <span aria-live="polite">{pg + 1} / {pages.length}</span>
          <button disabled={pg >= pages.length - 1} onClick={() => go(pg + 1)} aria-label="다음 칸">›</button>
        </div>
      ) : null}
    </>
  );
}
