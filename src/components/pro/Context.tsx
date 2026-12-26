"use client";
import { Fragment, useEffect, useLayoutEffect, useRef } from "react";
import { MenuItem, useT, type IconName } from "./bits";
import type { Command } from "./Dialogs";

export type At = { x: number; y: number };
/** The menu at the pointer: right click, the menu key, or a long press. Arrow keys move through it, Escape closes it. */
export function ContextMenu({ at, title, groups, icons = {}, onClose }: { at: At; title: string; groups: Command[][]; icons?: Record<string, IconName>; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null), t = useT();
  useLayoutEffect(() => { const b = box.current!, r = b.getBoundingClientRect(); b.style.left = `${Math.max(8, Math.min(at.x + (document.dir === "rtl" || b.dir === "rtl" ? -r.width : 0), innerWidth - r.width - 8))}px`; b.style.top = `${Math.max(8, Math.min(at.y, innerHeight - r.height - 8))}px`; b.style.visibility = "visible"; b.querySelector<HTMLElement>("button:not(:disabled)")?.focus({ preventScroll: true }); }, [at]);
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null, close = (e: Event) => { if (!box.current?.contains(e.target as Node)) onClose(); };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); e.stopPropagation(); onClose(); return; }
      const l = [...box.current!.querySelectorAll<HTMLElement>("button:not(:disabled)")], n = l.indexOf(document.activeElement as HTMLElement), to = ({ ArrowDown: (n + 1) % l.length, ArrowUp: (n - 1 + l.length) % l.length, Home: 0, End: l.length - 1 } as Record<string, number>)[e.key];
      if (to !== undefined) { e.preventDefault(); l[to]?.focus(); } if (e.key !== "Enter" && e.key !== " ") e.stopPropagation();
    };
    addEventListener("pointerdown", close, true); addEventListener("wheel", close, true); addEventListener("keydown", key, true); addEventListener("blur", onClose); addEventListener("resize", onClose);
    return () => { removeEventListener("pointerdown", close, true); removeEventListener("wheel", close, true); removeEventListener("keydown", key, true); removeEventListener("blur", onClose); removeEventListener("resize", onClose); if (back?.isConnected && document.activeElement === document.body) back.focus({ preventScroll: true }); };
  }, [onClose]);
  return (
    <div ref={box} data-context role="menu" aria-label={title} onContextMenu={(e) => e.preventDefault()} style={{ visibility: "hidden" }} className="fixed z-50 max-h-[calc(100dvh-16px)] min-w-[240px] max-w-[320px] overflow-y-auto border border-(--line) bg-(--panel) py-1.5 text-(--text) shadow-[0_10px_30px_rgb(0_0_0/.22)]">
      <p className="truncate px-3 pb-1.5 pt-0.5 font-medium"><bdi>{title}</bdi></p>
      {groups.filter((g) => g.length).map((g, i) => <Fragment key={i}><hr className="my-1 border-(--line)" />{g.map((c) => <MenuItem key={c.id} role="menuitem" data-do={c.id} icon={icons[c.id]} keys={c.keys} disabled={c.off} onClick={() => { onClose(); c.run(); }}>{t(c.label)}</MenuItem>)}</Fragment>)}
    </div>
  );
}
