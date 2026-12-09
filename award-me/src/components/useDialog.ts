"use client";
import { useEffect, useRef } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * 시트·모달 공통 동작
 * - 열리면 안쪽 첫 버튼(또는 autoFocus)으로 포커스를 옮기고
 * - Tab 이 바깥(가려진 화면)으로 새지 않게 가두고
 * - Esc 로 닫고, 닫히면 원래 누르던 버튼으로 포커스를 돌려줘요.
 */
export function useDialog<T extends HTMLElement>(onClose: () => void) {
  const ref = useRef<T>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const visible = () =>
      el ? [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => !x.closest("[inert]") && x.getClientRects().length > 0) : [];
    const auto = el?.querySelector<HTMLElement>("[data-autofocus]");
    (auto ?? visible()[0] ?? el)?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close.current();
        return;
      }
      if (e.key !== "Tab" || !el) return;
      const items = visible();
      if (!items.length) return e.preventDefault();
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (!active || !el.contains(active)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (prev && document.contains(prev)) prev.focus({ preventScroll: true });
    };
  }, []);
  return ref;
}
