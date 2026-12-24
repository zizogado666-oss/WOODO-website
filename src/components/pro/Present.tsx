"use client";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { L } from "@/lib/i18n";
import { Icon, IconButton, useLook, useSay, useT } from "./bits";
import { lookOf } from "./furniture";
import { isProp, sizeOf, type Item, type Project } from "./project";
import type { Stage } from "./stage";
import { shots } from "./views";

type Props = { project: Project; stage: RefObject<Stage | null>; evening: boolean; onEvening: () => void; soft: boolean; onSoft: () => void; onPicture: () => void; onClose: () => void; onQuote: () => void };
/** The design shown on its own: a slow tour, close views, day and evening. The tools are out of sight until it is closed. */
export default function Present({ project, stage, evening, onEvening, soft, onSoft, onPicture, onClose, onQuote }: Props) {
  const t = useT(), say = useSay(), look = useLook(), { room, items } = project, [at, setAt] = useState(0), [play, setPlay] = useState(false), [piece, setPiece] = useState<Item | null>(null), end = useRef<HTMLButtonElement>(null);
  const places = useMemo(() => [...(room ? shots(items, room) : []), ...project.seen.map((s, i) => ({ ...s, id: `seen${i}`, label: { en: s.name, ar: s.name } as L }))], [items, room, project.seen]), made = items.filter((i) => !isProp(i) && !i.hidden);
  const go = (i: number, ms = 1600) => { const p = places[i]; if (!p) return; setAt(i); setPiece(null); stage.current?.look(p.at, p.to, p.fov, ms); };
  useEffect(() => { if (places.length) go(0, 0); else stage.current?.focus([]); end.current?.focus(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!play) return; const id = setTimeout(() => { if (places.length > 1) go((at + 1) % places.length, 2800); else { stage.current?.turn(0.5, 0); setAt((n) => n + 1); } }, places.length > 1 ? 6500 : 1200); return () => clearTimeout(id); }, [play, at]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between" role="region" aria-label={t({ en: "Presentation", ar: "العرض التقديمي" })}>
      <div className="flex items-start justify-between gap-4 p-5 min-[900px]:p-8">
        <div className="bg-(--bg) px-4 py-2.5"><p className="font-display text-[clamp(20px,2.4vw,32px)] leading-tight">{project.name}</p>{piece && <p className="mt-1 leading-snug"><span className="font-medium">{piece.name}</span><span className="block tabular-nums">{sizeOf(piece).map(say).join(" × ")}</span><span className="block text-(--dim)">{look(piece.kind === "board" ? piece.look : lookOf(piece.looks, "body"))}</span></p>}</div>
        <button ref={end} type="button" className="pro-b pointer-events-auto !min-h-11 bg-(--panel) !px-4" onClick={onClose}><Icon name="close" />{t({ en: "Back to designing", ar: "العودة للتصميم" })}</button>
      </div>
      <div className="pointer-events-auto mx-auto mb-4 flex max-w-[calc(100%-24px)] flex-wrap items-center justify-center bg-(--panel) p-1" role="toolbar" aria-label={t({ en: "Presentation", ar: "العرض التقديمي" })}>
        <IconButton icon={play ? "pause" : "play"} label={play ? t({ en: "Pause the tour", ar: "أوقف الجولة" }) : t({ en: "Play a tour", ar: "شغّل جولة" })} onClick={() => setPlay(!play)} />
        {places.length > 0 && <select aria-label={t({ en: "View", ar: "المنظر" })} className="pro-in !w-auto" value={at} onChange={(e) => { setPlay(false); go(+e.target.value); }}>{places.map((p, i) => <option key={p.id} value={i}>{t(p.label)}</option>)}</select>}
        {made.length > 0 && <select aria-label={t({ en: "Look at a piece", ar: "انظر إلى قطعة" })} className="pro-in !w-auto !max-w-[190px]" value={piece?.id ?? ""} onChange={(e) => { const i = made.find((x) => x.id === e.target.value) ?? null; setPlay(false); setPiece(i); if (i) stage.current?.focus([i.id]); }}><option value="">{t({ en: "Look at a piece", ar: "انظر إلى قطعة" })}</option>{made.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select>}
        {room && <button type="button" className="pro-b" aria-pressed={evening} onClick={onEvening}><Icon name="sun" />{t({ en: "Evening", ar: "مساء" })}</button>}
        <button type="button" className="pro-b max-[700px]:!hidden" aria-pressed={soft} onClick={onSoft}>{t({ en: "Soft background", ar: "خلفية ناعمة" })}</button>
        <button type="button" className="pro-b" onClick={onPicture}><Icon name="photo" />{t({ en: "Picture", ar: "صورة" })}</button>
        <button type="button" className="pro-b pro-go !px-4" onClick={onQuote}>{t({ en: "Ask for a price", ar: "اطلب السعر" })}</button>
      </div>
    </div>
  );
}
