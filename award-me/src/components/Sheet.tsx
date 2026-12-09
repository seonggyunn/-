"use client";
import { useDialog } from "./useDialog";

/** 아래에서 올라오는 시트(기본) 또는 가운데 모달(center) */
export function Sheet({ center, label, onClose, children }: { center?: boolean; label: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useDialog<HTMLDivElement>(onClose);
  return (
    <div className={center ? "ov center" : "ov"} role="dialog" aria-modal="true" aria-label={label}>
      <button className="dim" aria-label="닫기" tabIndex={-1} onClick={onClose} />
      <div className="box" ref={ref} tabIndex={-1}>{children}</div>
    </div>
  );
}
