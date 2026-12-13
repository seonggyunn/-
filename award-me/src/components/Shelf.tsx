"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ITEMS, METALS, PER_PAGE, type Base, type Kind, type Metal } from "@/lib/catalog";
import { Trophy } from "./Trophy";

/** anon: 진열장에는 익명으로 보낸 상 (주인에게는 닉네임이, 다른 사람에게는 '익명'이 와요) */
export type ShelfAward = { id: string; kind: Kind; metal: Metal; base: Base; fromName: string; anon?: boolean };

type Props = {
  year: number;
  awards: ShelfAward[];
  isOwner: boolean;
  /** 친구용 상 주기 주소. 진열장이 꽉 찼으면 null */
  giveHref: string | null;
  /** 이 브라우저에서 내가 준 트로피 */
  mine: Set<string>;
  onOpen: (a: ShelfAward) => void;
  /** 이 트로피가 있는 칸으로 넘겨요 (key 가 바뀔 때마다) */
  focus?: { id: string; key: number } | null;
};

const kindName = (k: Kind) => ITEMS.find((i) => i.k === k)?.n ?? "트로피";

/** 트로피 진열장. 12개씩 한 칸이고, 옆으로 밀거나 양옆 화살표로 넘겨요. */
export function Shelf({ year, awards, isOwner, giveHref, mine, onOpen, focus }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const cur = useRef(0);
  const [pg, setPg] = useState(0);

  const pages: ShelfAward[][] = [];
  for (let i = 0; i < awards.length; i += PER_PAGE) pages.push(awards.slice(i, i + PER_PAGE));
  // 친구에게는 항상 빈 자리(+)가 보이게, 마지막 칸이 꽉 찼으면 빈 칸을 하나 더 둬요.
  if (!pages.length || (!isOwner && giveHref && pages[pages.length - 1].length === PER_PAGE)) pages.push([]);

  const go = (i: number, smooth = true) => {
    const el = ref.current;
    if (!el) return;
    const n = Math.max(0, Math.min(pages.length - 1, i));
    const motion = smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: n * el.clientWidth, behavior: motion ? "smooth" : "auto" });
  };

  useEffect(() => {
    if (!focus) return;
    const idx = awards.findIndex((a) => a.id === focus.id);
    if (idx >= 0) go(Math.floor(idx / PER_PAGE), focus.key > 0);
    // 표시할 트로피가 바뀔 때만 넘겨요.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.id, focus?.key]);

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

  let plusShown = false;
  const many = pages.length > 1;

  return (
    <div className="cab">
      <div className="sign">
        {year} AWARDS{many ? <span className="pgno" aria-live="polite"> · {pg + 1}/{pages.length}</span> : null}
      </div>
      {many ? (
        <>
          <button className="pgbtn prev" disabled={pg === 0} onClick={() => go(pg - 1)} aria-label="이전 칸">‹</button>
          <button className="pgbtn next" disabled={pg >= pages.length - 1} onClick={() => go(pg + 1)} aria-label="다음 칸">›</button>
        </>
      ) : null}
      <div className="pages" ref={ref} onScroll={onScroll}>
        {pages.map((list, pi) => (
          <div className="page" key={pi} role="group" aria-label={`진열장 ${pi + 1}번째 칸`} inert={pi !== pg}>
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
                        aria-label={`${a.anon && !isOwner ? "익명의 친구가" : `${a.fromName}님이`} 준 ${METALS[a.metal].n} ${kindName(a.kind)}${m ? ", 내가 준 상" : ""}${a.anon && isOwner ? ", 진열장에는 익명" : ""}`}
                      >
                        <Trophy k={a.kind} m={a.metal} b={a.base} />
                        <span className={a.anon ? "nm anon-nm" : "nm"}>{a.fromName}</span>
                      </button>
                    );
                  }
                  if (!isOwner && giveHref) {
                    // 빈 자리는 모두 눌러지지만, 키보드·화면 읽기에는 첫 번째만 보여요 (같은 링크를 여러 번 읽지 않게).
                    const first = !plusShown;
                    plusShown = true;
                    return first ? (
                      <Link key={c} className="slot empty" href={giveHref} aria-label="빈 자리, 상 수여하기"><i>+</i></Link>
                    ) : (
                      <Link key={c} className="slot empty" href={giveHref} tabIndex={-1} aria-hidden="true"><i>+</i></Link>
                    );
                  }
                  return <span key={c} className="slot empty" aria-hidden="true"><i /></span>;
                })}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
