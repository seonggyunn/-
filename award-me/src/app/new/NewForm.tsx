"use client";
import { useActionState, useState } from "react";
import { clip, len, LIMITS } from "@/lib/catalog";
import { openCeremony } from "./actions";

/** initial: 친구에게 상을 주고 바로 넘어왔을 때, 그때 쓴 닉네임을 미리 채워둬요. */
export function NewForm({ initial = "" }: { initial?: string }) {
  const [state, action, pending] = useActionState(openCeremony, null);
  const [name, setName] = useState(initial);
  return (
    <form className="form" action={action}>
      <label htmlFor="name">시상식에서 불릴 이름 ({len(name)}/{LIMITS.name}자)</label>
      <input id="name" name="name" className="nick" value={name} onChange={(e) => setName(clip(e.target.value, LIMITS.name))}
        placeholder="닉네임" required autoComplete="nickname" aria-invalid={!!state?.error} aria-describedby="nameHelp" />
      <p id="nameHelp" className="fine" style={{ margin: 0 }}>이름은 나중에 메뉴에서 바꿀 수 있어요.</p>
      {state?.error ? <div className="err" role="alert">{state.error}</div> : null}
      <button className="btn hot" disabled={pending}>{pending ? "여는 중…" : "내 시상식 열기"}</button>
    </form>
  );
}
