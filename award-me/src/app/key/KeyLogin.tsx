"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Trophy } from "@/components/Trophy";
import { signIn } from "@/lib/auth-client";
import { isKey, saveKey } from "@/lib/guest";

/** 열쇠 링크(/key#열쇠)로 들어오면 이 기기에도 열쇠를 저장하고 주인으로 들어가요. */
export function KeyLogin() {
  const [bad, setBad] = useState(false);
  useEffect(() => {
    const k = decodeURIComponent(location.hash.slice(1));
    // 주소창·방문 기록에 열쇠가 남지 않게 바로 지워요.
    history.replaceState(null, "", "/key");
    if (!isKey(k)) return setBad(true);
    saveKey(k);
    signIn("guest", "/", { key: k }).catch(() => setBad(true));
  }, []);
  return (
    <div className="done">
      <Trophy k="cup" m="gold" b="velvet" className="big" />
      {bad ? (
        <>
          <h2>열쇠 링크가 올바르지 않아요</h2>
          <p>링크를 끝까지 복사했는지 확인해 주세요.</p>
          <Link className="linkbtn" href="/">처음으로 ›</Link>
        </>
      ) : (
        <>
          <h2>내 시상식으로 들어가는 중…</h2>
          <p>잠시만 기다려 주세요.</p>
        </>
      )}
    </div>
  );
}
