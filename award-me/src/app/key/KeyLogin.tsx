"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Trophy } from "@/components/Trophy";
import { signIn } from "@/lib/auth-client";
import { isKey, saveKey } from "@/lib/guest";

// 개발 모드에서 효과가 두 번 돌아도 한 번만 처리해요 (두 번째엔 주소창의 열쇠가 이미 지워져 있어요).
let started = false;

/** 열쇠 링크(/key#열쇠)로 들어오면 이 기기에도 열쇠를 저장하고 주인으로 들어가요. */
export function KeyLogin() {
  const [bad, setBad] = useState(false);
  useEffect(() => {
    if (started) return;
    started = true;
    const raw = location.hash.slice(1);
    // 주소창·방문 기록에 열쇠가 남지 않게 바로 지워요.
    history.replaceState(null, "", "/key");
    // 열쇠 없이 들어왔으면(로그인 뒤 뒤로가기 등) 첫 화면으로 보내요. 이미 로그인돼 있으면 내 시상식으로 가요.
    if (!raw) return void location.replace("/");
    let k = "";
    try {
      k = decodeURIComponent(raw);
    } catch {
      return setBad(true);
    }
    if (!isKey(k)) return setBad(true);
    saveKey(k);
    signIn("guest", "/", { key: k }).then((err) => { if (err) setBad(true); }).catch(() => setBad(true));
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
