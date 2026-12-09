"use client";
import Link from "next/link";
import { signOut } from "next-auth/react";

type Props = {
  open: boolean;
  onClose: () => void;
  loggedIn: boolean;
  onFaq: () => void;
  onCopy?: () => void;
  onLeave: () => void;
};

export function Drawer({ open, onClose, loggedIn, onFaq, onCopy, onLeave }: Props) {
  if (!open) return null;
  const contact = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return (
    <div className="drawer" role="dialog" aria-modal="true" aria-label="메뉴">
      <button className="dim" aria-label="메뉴 닫기" onClick={onClose} />
      <nav className="panel">
        <button className="x" onClick={onClose} aria-label="닫기">✕</button>
        <Link className="it lg" href="/">{loggedIn ? "내 시상식 ›" : "로그인 / 회원가입 ›"}</Link>
        <hr />
        <button className="it" onClick={onFaq}>자주 묻는 질문</button>
        {onCopy ? <button className="it" onClick={onCopy}>이 시상식 링크 복사</button> : null}
        {loggedIn ? (
          <>
            <hr />
            <button className="it sm" onClick={() => signOut({ callbackUrl: "/" })}>로그아웃</button>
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
    </div>
  );
}
