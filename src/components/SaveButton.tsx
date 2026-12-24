"use client";
import { list, useList, type Saved } from "@/lib/list";
import type { Lang } from "@/lib/i18n";

const T = { add: { en: "Add to my list", ar: "أضف إلى قائمتي" }, on: { en: "In my list", ar: "في قائمتي" }, remove: { en: "Remove from my list", ar: "أزل من قائمتي" } };
/** A peg that drops into its hole when the piece is on the list. */
export const Peg = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M2 13h5m6 0h5M7 13v5h6v-5" />
    <rect x="7" width="6" height="9" y={on ? 9 : 1.5} fill={on ? "currentColor" : "none"} className="transition-[y] duration-300 ease-[var(--ease-expo)]" />
  </svg>
);

export default function SaveButton({ item, name, lang, icon = false, className = "" }: { item: Saved; name: string; lang: Lang; icon?: boolean; className?: string }) {
  const on = useList().some((x) => x.id === item.id);
  const click = () => (on ? list.remove(item.id) : list.add({ ...item, qty: 1 }));
  return (
    <button type="button" onClick={click} aria-pressed={on} aria-label={icon ? `${(on ? T.remove : T.add)[lang]}: ${name}` : undefined}
      className={`${icon ? "grid h-11 w-11 place-items-center" : "inline-flex min-h-11 items-center gap-2.5 text-[16px]"} transition-colors ${on ? "text-chalk" : "hover:text-chalk"} ${className}`}>
      <Peg on={on} />{!icon && <span>{(on ? T.on : T.add)[lang]}</span>}
    </button>
  );
}
