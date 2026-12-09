"use client";
import { useEffect, useRef, useState } from "react";
import type { Base, Kind, Metal } from "@/lib/catalog";
import { summarize } from "@/lib/summary";
import { Trophy } from "./Trophy";

export type Cert = { id: string; kind: Kind; metal: Metal; base: Base; fromName: string; title: string; message: string; createdAt: string };

const kstDate = (iso: string) =>
  new Date(iso).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric" });

type Props = {
  name: string;
  certs: Cert[];
  /** 처음 보여줄 상장 id (없으면 결과 요약부터) */
  startId?: string;
  onClose: () => void;
  onHide: (c: Cert) => void;
  onShareResult: () => void;
};

/** 공개 후 상장 모아보기: 결과 요약 → 상장을 옆으로 넘기며 읽기 */
export function CertCarousel({ name, certs, startId, onClose, onHide, onShareResult }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const cur = useRef(0);
  const [i, setI] = useState(0);
  const s = summarize(certs);
  const total = certs.length + 1; // 첫 장은 결과 요약

  const go = (n: number, smooth = true) => {
    const el = ref.current;
    if (!el) return;
    const k = Math.max(0, Math.min(total - 1, n));
    el.scrollTo({ left: k * el.clientWidth, behavior: smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto" });
  };

  useEffect(() => {
    if (!startId) return;
    const k = certs.findIndex((c) => c.id === startId);
    if (k >= 0) requestAnimationFrame(() => go(k + 1, false));
    // 처음 열 때 한 번만 이동해요.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(cur.current + 1);
      if (e.key === "ArrowLeft") go(cur.current - 1);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total]);

  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    const n = Math.round(el.scrollLeft / el.clientWidth);
    if (n !== cur.current) {
      cur.current = n;
      setI(n);
    }
  };

  const current = i > 0 ? certs[i - 1] : null;

  return (
    <div className="ov full" role="dialog" aria-modal="true" aria-label="상장 모아보기">
      <div className="car">
        <div className="carhd">
          <b>상장 모아보기</b>
          <span>{i === 0 ? "결과 요약" : `${i} / ${certs.length}`}</span>
          <button className="x" onClick={onClose} aria-label="닫기">✕</button>
        </div>
        <div className="track" ref={ref} onScroll={onScroll}>
          <section className="slide" aria-label="결과 요약">
            <div className="sum">
              <p className="oy">결과 요약</p>
              <h3>{name}님은<br />{s.distinct}관왕!</h3>
              <p>친구들이 보낸 상장 {s.total}개</p>
              <ol>
                {s.top.slice(0, 5).map((t, k) => (
                  <li key={k}>
                    <Trophy k={t.kind} m={k === 0 ? "gold" : k === 1 ? "silver" : "bronze"} b="velvet" />
                    <span>{t.title}</span>
                    <b>×{t.count}</b>
                  </li>
                ))}
              </ol>
              <button className="btn hot" onClick={onShareResult}>결과 스토리 만들기</button>
              <p className="hint">옆으로 넘기면 상장을 하나씩 볼 수 있어요 ›</p>
            </div>
          </section>
          {certs.map((a) => (
            <section className="slide" key={a.id} aria-label={`${a.fromName}님의 상장`}>
              <div className="paper">
                <Trophy k={a.kind} m={a.metal} b={a.base} className="corner" />
                <h3>상 장</h3>
                <div className="vt">{a.title}</div>
                <p className="to">받는 사람 · <b>{name}</b></p>
                <p className="vm">{a.message}</p>
                <div className="vd">{kstDate(a.createdAt)}</div>
                <div className="vf">From. {a.fromName}</div>
                <div className="seal">AWARD<br />ME</div>
              </div>
            </section>
          ))}
        </div>
        <div className="carft">
          <button className="btn back" onClick={() => go(i - 1)} disabled={i === 0} aria-label="이전 상장">‹</button>
          {current ? (
            <button className="btn back wide" onClick={() => onHide(current)}>이 상장 숨기기</button>
          ) : (
            <button className="btn back wide" onClick={() => go(1)}>상장 보기</button>
          )}
          <button className="btn hot" onClick={() => go(i + 1)} disabled={i >= total - 1} aria-label="다음 상장">›</button>
        </div>
      </div>
    </div>
  );
}
