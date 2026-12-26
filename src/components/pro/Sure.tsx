"use client";
import { useEffect, useState } from "react";
import Modal from "../Modal";
import { useT } from "./bits";
import type { L } from "@/lib/i18n";

/* One question in the studio's own window, in place of the browser's grey box. */
type Question = { title: L; text: L; /** What the button does, in the words of the question. */ yes: L; no?: L; danger?: boolean };
let show: ((q: (Question & { done: (yes: boolean) => void }) | null) => void) | null = null;
/** Asks, and answers true only when the person pressed the button that says so. */
export const sure = (q: Question) => new Promise<boolean>((done) => (show ? show({ ...q, done }) : done(false)));

export function Sure() {
  const [q, setQ] = useState<(Question & { done: (yes: boolean) => void }) | null>(null), t = useT();
  useEffect(() => { show = setQ; return () => { show = null; }; }, []);
  if (!q) return null; const end = (yes: boolean) => { setQ(null); q.done(yes); };
  return (
    <Modal label={t(q.title)} onClose={() => end(false)} className="!w-[min(440px,calc(100vw-24px))]">
      <div className="grid gap-3 p-5" data-sure>
        <h2 className="font-display text-[20px] leading-snug"><bdi>{t(q.title)}</bdi></h2><p>{t(q.text)}</p>
        <div className="mt-2 flex flex-wrap justify-end gap-2"><button type="button" autoFocus className="pro-b pro-line" onClick={() => end(false)}>{t(q.no ?? { en: "Cancel", ar: "إلغاء" })}</button><button type="button" data-yes className={q.danger ? "pro-b !bg-(--alert) !px-4 !text-(--panel)" : "pro-b pro-go !px-4"} onClick={() => end(true)}>{t(q.yes)}</button></div>
      </div>
    </Modal>
  );
}
