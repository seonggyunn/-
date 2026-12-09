"use client";
import { useCallback, useRef, useState } from "react";

type Act = { label: string; fn: () => void };

/** 화면 아래 잠깐 뜨는 알림. 버튼이 달린 알림은 더 오래(7초) 떠 있어요. */
export function useToast() {
  const [t, setT] = useState<{ msg: string; act?: Act; on: boolean }>({ msg: "", on: false });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((msg: string, act?: Act) => {
    setT({ msg, act, on: true });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setT((x) => ({ ...x, on: false })), act ? 7000 : 3600);
  }, []);
  const node = (
    <div className={t.on ? "toast on" : "toast"} role="status" aria-live="polite">
      <span>{t.msg}</span>
      {t.act && t.on ? (
        <button
          onClick={() => {
            setT((x) => ({ ...x, on: false }));
            t.act!.fn();
          }}
        >
          {t.act.label}
        </button>
      ) : null}
    </div>
  );
  return [node, show] as const;
}
