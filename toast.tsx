"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface ToastItem {
  id: number;
  message: string;
  tone: "info" | "error" | "success";
}

export function useToasts() {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);

  const push = useCallback((message: string, tone: ToastItem["tone"] = "info") => {
    const id = ++seq.current;
    setItems((prev) => [...prev, { id, message, tone }]);
    window.setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), 5200);
  }, []);

  const dismiss = useCallback((id: number) => setItems((prev) => prev.filter((t) => t.id !== id)), []);

  return { items, push, dismiss };
}

export function ToastHost({ items, dismiss }: { items: ToastItem[]; dismiss: (id: number) => void }) {
  if (!items.length) return null;
  return (
    <div className="toast-wrap" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`toast ${t.tone === "error" ? "err" : ""}`} onClick={() => dismiss(t.id)}>
          <span>{t.tone === "error" ? "!" : t.tone === "success" ? "✓" : "i"}</span>
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}

/** Keeps a modal usable with Escape and locks background scrolling. */
export function useModal(onClose: () => void, open: boolean) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose, open]);
}
