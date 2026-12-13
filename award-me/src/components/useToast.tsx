"use client";
import { useCallback, useEffect, useRef, useState } from "react";

type Act = { label: string; fn: () => void };

/** 화면 아래 잠깐 뜨는 알림. 버튼이 달린 알림은 더 오래(7초) 떠 있어요. */
export function useToast() {
  const [t, setT] = useState<{ msg: string; act?: Act; on: boolean }>({ msg: "", on: false });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const actBtn = useRef<HTMLButtonElement>(null);
  // 되돌리기 같은 버튼이 달린 알림은 그 버튼으로 포커스를 옮겨요 (숨긴 트로피가 사라져 포커스를 잃지 않게, 키보드로도 누를 수 있게).
  useEffect(() => {
    if (t.on && t.act) actBtn.current?.focus({ preventScroll: true });
  }, [t]);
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
          ref={actBtn}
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
