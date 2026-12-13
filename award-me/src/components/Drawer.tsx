"use client";
import Link from "next/link";
import { signOut } from "@/lib/auth-client";
import { useDialog } from "./useDialog";

type Props = {
  onClose: () => void;
  loggedIn: boolean;
  onFaq: () => void;
  onCopy?: () => void;
  onLeave: () => void;
  /** 주인에게만: 시상식 이름 바꾸기 */
  onRename?: () => void;
  /** 주인에게만: 다른 기기에서 관리하기 (열쇠 링크) */
  onKey?: () => void;
  /** 주인에게만, 공개 전: 12월 31일 공개 알림을 캘린더에 넣는 파일 주소 */
  calendarHref?: string;
  /** 주인에게만: 숨긴 상·차단 관리 */
  onHidden?: () => void;
  /** 주인에게만: 아이디 만들기 / 비밀번호 바꾸기 */
  onAccount?: () => void;
  /** 주인의 아이디 (없으면 null) */
  username?: string | null;
};

function Panel({ onClose, loggedIn, onFaq, onCopy, onLeave, onRename, onKey, calendarHref, onHidden, onAccount, username }: Props) {
  const ref = useDialog<HTMLElement>(onClose);
  const contact = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return (
    <nav className="panel" ref={ref} tabIndex={-1}>
      <button className="x" onClick={onClose} aria-label="메뉴 닫기">✕</button>
      <Link className="it lg" href="/">{loggedIn ? "내 시상식 ›" : "로그인 / 회원가입 ›"}</Link>
      <hr />
      {onAccount ? <button className="it" onClick={onAccount}>{username ? `아이디 ${username} · 비밀번호 바꾸기` : "아이디 만들기 (다른 기기에서 로그인)"}</button> : null}
      {onRename ? <button className="it" onClick={onRename}>시상식 이름 바꾸기</button> : null}
      {onKey ? <button className="it" onClick={onKey}>다른 기기에서 관리하기</button> : null}
      {calendarHref ? <a className="it" href={calendarHref} download onClick={onClose}>12월 31일 공개 알림 받기 (캘린더)</a> : null}
      {onHidden ? <button className="it" onClick={onHidden}>숨긴 상·차단 관리</button> : null}
      {onCopy ? <button className="it" onClick={onCopy}>이 시상식 링크 복사</button> : null}
      <button className="it" onClick={onFaq}>자주 묻는 질문</button>
      {loggedIn ? (
        <>
          <hr />
          <button className="it sm" onClick={() => signOut("/")}>로그아웃</button>
          <button className="it sm" onClick={onLeave}>탈퇴하기</button>
        </>
      ) : null}
      <div className="logo">AWARD ME</div>
      <small>친구들이 주는 연말 시상식</small>
      <small>
        <Link href="/privacy">개인정보처리방침</Link> · <Link href="/terms">이용약관</Link>
      </small>
      {contact ? <small>문의 {contact}</small> : null}
    </nav>
  );
}

export function Drawer({ open, ...p }: Props & { open: boolean }) {
  if (!open) return null;
  return (
    <div className="drawer" role="dialog" aria-modal="true" aria-label="메뉴">
      <button className="dim" aria-label="메뉴 닫기" tabIndex={-1} onClick={p.onClose} />
      <Panel {...p} />
    </div>
  );
}
