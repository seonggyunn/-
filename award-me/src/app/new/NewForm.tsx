"use client";
import { useActionState } from "react";
import { LIMITS } from "@/lib/catalog";
import { openCeremony } from "./actions";

export function NewForm() {
  const [state, action, pending] = useActionState(openCeremony, null);
  return (
    <form className="form" action={action}>
      <label htmlFor="name">시상식에서 불릴 이름</label>
      <input id="name" name="name" className="nick" maxLength={LIMITS.name} placeholder={`닉네임 (최대 ${LIMITS.name}자)`} required autoComplete="nickname" />
      {state?.error ? <div className="err">{state.error}</div> : null}
      <button className="btn hot" disabled={pending}>{pending ? "여는 중…" : "내 시상식 열기"}</button>
    </form>
  );
}
