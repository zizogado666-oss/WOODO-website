"use client";
import { useLayoutEffect, useRef, type ReactNode } from "react";

/** A native modal dialog: the page behind is inert, Escape closes it and focus returns to the opener. */
export default function Modal({ label, onClose, className, children }: { label: string; onClose: () => void; className: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null), close = useRef(onClose);
  close.current = onClose;
  useLayoutEffect(() => {
    const d = ref.current!, on = () => close.current();
    // Escape is answered at once: the close event comes a moment later and would shut a window opened in between. A file picker's cancel bubbles up here too.
    const esc = (e: Event) => { if (e.target === d) { e.preventDefault(); on(); } };
    d.addEventListener("cancel", esc); d.addEventListener("close", on);
    d.showModal();
    document.documentElement.style.overflow = "hidden";
    return () => { d.removeEventListener("cancel", esc); d.removeEventListener("close", on); d.close(); document.documentElement.style.overflow = ""; };
  }, []);
  return <dialog ref={ref} aria-label={label} onClick={(e) => { if (e.target === ref.current) onClose(); }} className={className}>{children}</dialog>;
}
