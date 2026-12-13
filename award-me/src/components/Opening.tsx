"use client";
import { Trophy } from "./Trophy";
import { useDialog } from "./useDialog";

/** 12월 31일 공개 후 주인이 처음 들어왔을 때: 커튼이 열리며 시상식 개막 */
export function Opening({ name, year, total, onOpen, onClose }: { name: string; year: number; total: number; onOpen: () => void; onClose: () => void }) {
  const ref = useDialog<HTMLDivElement>(onClose);
  return (
    <div className="opening" role="dialog" aria-modal="true" aria-label="시상식 개막">
      <div className="oc" ref={ref} tabIndex={-1}>
        <Trophy k="cup" m="gold" b="velvet" className="big" />
        <p className="oy">{year} AWARDS</p>
        <h2>{name}님의<br />시상식이 열렸어요!</h2>
        <p>친구들이 보낸 상장 {total}개가 기다리고 있어요</p>
        <button className="btn hot" onClick={onOpen} data-autofocus>상장 열어보기</button>
        <button className="later" onClick={onClose}>나중에 볼게요</button>
      </div>
      <div className="cur l" aria-hidden="true" />
      <div className="cur r" aria-hidden="true" />
    </div>
  );
}
