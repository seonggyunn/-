"use client";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { needsCaution } from "@/lib/profanity";
import type { Base, Kind, Metal } from "@/lib/catalog";
import { rankLabel, rankMetal, summarize } from "@/lib/summary";
import { Trophy } from "./Trophy";
import { useDialog } from "./useDialog";

export type Cert = {
  id: string; kind: Kind; metal: Metal; base: Base; fromName: string; title: string; message: string; createdAt: string;
  /** 진열장에는 익명으로 보낸 상 */
  anon?: boolean;
  /** 심한 말·연락처·링크가 있을 수 있어 흐리게 보여주는 상장 */
  flagged?: boolean;
};

const kstDate = (iso: string) =>
  new Date(iso).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric" });

type Props = {
  name: string;
  certs: Cert[];
  /** 처음 보여줄 상장 id (없으면 결과 요약부터) */
  startId?: string;
  onClose: () => void;
  onHide: (c: Cert) => void;
  /** 보낸 사람 차단 */
  onBlock: (c: Cert) => void;
  /** 이 상장 한 장을 스토리로 자랑하기 */
  onBrag: (c: Cert) => void;
  onShareResult: () => void;
};

/** 상장 한 장. 넘길 때 다른 장은 다시 그리지 않아요. */
const Paper = memo(function Paper({ a, name, veiled, onUnveil }: { a: Cert; name: string; veiled: boolean; onUnveil: (id: string) => void }) {
  return (
    <div className={veiled ? "paper veiled" : "paper"}>
      <Trophy k={a.kind} m={a.metal} b={a.base} className="corner" />
      <h3>상 장</h3>
      {veiled ? (
        <div className="veil">
          <p>⚠️ 심한 말이나 연락처·계좌·링크가 있을 수 있어 흐리게 가렸어요.</p>
          <button className="btn ghost sm" onClick={() => onUnveil(a.id)}>그래도 보기</button>
        </div>
      ) : null}
      <div className="vt" id={`vt-${a.id}`} tabIndex={-1} aria-hidden={veiled}>{a.title}</div>
      <p className="to">받는 사람 · <b>{name}</b></p>
      <p className="vm" aria-hidden={veiled}>{a.message}</p>
      <div className="vd">{kstDate(a.createdAt)}</div>
      <div className="vf">From. {a.fromName}{a.anon ? <small className="anontag"> · 진열장엔 익명</small> : null}</div>
      <div className="seal" aria-hidden="true">AWARD<br />ME</div>
    </div>
  );
});

/** 공개 후 상장 모아보기: 결과 요약 → 상장을 옆으로 넘기며 읽기 */
export function CertCarousel({ name, certs, startId, onClose, onHide, onBlock, onBrag, onShareResult }: Props) {
  // '그래도 보기'를 누른 상장
  const [unveiled, setUnveiled] = useState<Set<string>>(() => new Set());
  const dialog = useDialog<HTMLDivElement>(onClose);
  const ref = useRef<HTMLDivElement>(null);
  const cur = useRef(0);
  const [i, setI] = useState(0);
  // 결과 요약(순위)에는 상 이름 자체에 심한 말·연락처가 있는 상장만 빼요 (이유만 걸린 상장의 상 이름은 그대로). 상장 수는 모두 세요.
  const s = useMemo(() => ({ ...summarize(certs.filter((c) => !needsCaution(c.title))), total: certs.length }), [certs]);
  // 함수를 한 번만 만들어서, 한 장을 펼쳐도 다른 상장들은 다시 그리지 않아요 (상장이 많을 때 넘김이 끊기지 않게).
  const unveil = useCallback((id: string) => {
    setUnveiled((s) => new Set(s).add(id));
    // 버튼이 사라지니 포커스를 상 이름으로 옮겨요.
    requestAnimationFrame(() => document.getElementById(`vt-${id}`)?.focus({ preventScroll: true }));
  }, []);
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

  // 숨기기로 장 수가 줄면 보던 위치를 맞춰요.
  useEffect(() => {
    if (cur.current > total - 1) {
      cur.current = total - 1;
      setI(total - 1);
    }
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
      <button className="dim" aria-label="닫기" tabIndex={-1} onClick={onClose} />
      <div className="car" ref={dialog} tabIndex={-1}>
        <div className="carhd">
          <b>상장 모아보기</b>
          <span aria-live="polite">{i === 0 ? "결과 요약" : `${i} / ${certs.length}`}</span>
          {current ? <button className="hidebtn" onClick={() => onHide(current)}>숨기기</button> : null}
          <button className="x" onClick={onClose} aria-label="닫기">✕</button>
        </div>
        <div className="track" ref={ref} onScroll={onScroll}>
          <section className="slide" aria-label="결과 요약" inert={i !== 0}>
            <div className="sum">
              <p className="oy">결과 요약</p>
              <h3>{name}님은 {s.distinct}관왕!</h3>
              <p>친구들이 보낸 상장 {s.total}개</p>
              <button className="btn hot" onClick={onShareResult}>결과 스토리 만들기</button>
              <ol>
                {s.top.slice(0, 5).map((t, k) => (
                  <li key={k}>
                    <Trophy k={t.kind} m={rankMetal(t.rank)} b="velvet" />
                    <span>
                      <small>{rankLabel(t)}</small>
                      {t.title}
                    </span>
                    <b>×{t.count}</b>
                  </li>
                ))}
              </ol>
              <p className="hint">옆으로 넘기면 상장을 하나씩 볼 수 있어요 ›</p>
            </div>
          </section>
          {certs.map((a, k) => (
            <section className="slide" key={a.id} aria-label={`${k + 1}번째 상장, ${a.fromName}님`} inert={i !== k + 1}>
              <Paper a={a} name={name} veiled={!!a.flagged && !unveiled.has(a.id)} onUnveil={unveil} />
              <div className="certacts">
                {!a.flagged || unveiled.has(a.id) ? <button className="linkbtn" onClick={() => onBrag(a)}>이 상장 스토리로 자랑하기 ›</button> : null}
                <button className="linkbtn sm mute" onClick={() => onBlock(a)}>보낸 사람 차단</button>
              </div>
            </section>
          ))}
        </div>
        <div className="carft">
          <button className="btn back" onClick={() => go(i - 1)} disabled={i === 0} >‹ 이전</button>
          <button className="btn hot" onClick={() => go(i + 1)} disabled={i >= total - 1} >{i === 0 ? "상장 보기 ›" : "다음 ›"}</button>
        </div>
      </div>
    </div>
  );
}
