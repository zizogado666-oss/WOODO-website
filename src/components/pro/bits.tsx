"use client";
import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { L, Lang } from "@/lib/i18n";
import type { Formula } from "./furniture";
import { finish, finishes, material, materials, paints, takesFinish, type Look, type Material } from "./materials";
import { evaluate, show, type Unit } from "./units";

export const Env = createContext<{ lang: Lang; unit: Unit }>({ lang: "en", unit: "mm" });
export const useT = () => { const { lang } = useContext(Env); return (l: L) => l[lang]; };
export const unitName: Record<Unit, L> = { mm: { en: "mm", ar: "مم" }, cm: { en: "cm", ar: "سم" }, m: { en: "m", ar: "م" }, ft: { en: "ft and in", ar: "قدم وبوصة" }, in: { en: "in", ar: "بوصة" } };
export const lengthText = (mm: number, unit: Unit, lang: Lang) => (unit === "ft" ? show(mm, unit) : `${show(mm, unit)} ${unitName[unit][lang]}`);
export const useSay = () => { const { lang, unit } = useContext(Env); return (mm: number) => lengthText(mm, unit, lang); };

const ICONS = {
  select: "M5 3l11 7-5 1.2L8.4 16z", move: "M10 2v16M2 10h16M10 2L8 4.4M10 2l2 2.4M10 18l-2-2.4M10 18l2-2.4M2 10l2.4-2M2 10l2.4 2M18 10l-2.4-2M18 10l-2.4 2", rotate: "M16.5 10A6.5 6.5 0 1 1 13 4.2M13 1.5v3.2h-3.2", size: "M3 17V8.5h8.5V17zM11.5 3H17v5.5M17 3l-6 6",
  measure: "M2.5 13.5l11-11 4 4-11 11zM6 10l2 2M8.5 7.5l1.4 1.4M11 5l2 2", undo: "M7 4L3 8l4 4M3 8h9a4.5 4.5 0 0 1 0 9H8", redo: "M13 4l4 4-4 4M17 8H8a4.5 4.5 0 0 0 0 9h4", eye: "M1.8 10S5 4.5 10 4.5 18.2 10 18.2 10 15 15.5 10 15.5 1.8 10 1.8 10zM10 12.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z", hidden: "M3 3l14 14M6 5.6A8.600 8.600 0 0 1 10 4.500c5 0 8.200 5.500 8.200 5.500a14 14 0 0 1-2.600 3.100M4 7.300A14 14 0 0 0 1.800 10S5 15.500 10 15.500a8 8 0 0 0 3-.6",
  lock: "M4.500 9h11v8h-11zM6.500 9V6.500a3.500 3.500 0 0 1 7 0V9", unlock: "M4.500 9h11v8h-11zM6.500 9V6.500a3.500 3.500 0 0 1 6.600-1.600", bin: "M3.500 5.500h13M8 5.500V3h4v2.500M5 5.500l.8 11.500h8.400L15 5.500M8.300 8.500v5.500M11.700 8.500v5.500", copy: "M7 7h10v10H7zM13 7V3H3v10h4", find: "M8.500 14.500a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM13 13l4.500 4.500",
  theme: "M10 17a7 7 0 1 0 0-14zM10 3v14", fit: "M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4", persp: "M4 6l12-3v14L4 14zM10 4.500v11M4 10h12", grid: "M3 3h14v14H3zM3 7.700h14M3 12.300h14M7.700 3v14M12.300 3v14", snap: "M4 3h4v7a2 2 0 0 0 4 0V3h4v7a6 6 0 0 1-12 0zM4 6h4M12 6h4", dims: "M3 5v10M17 5v10M3 10h14M3 10l2.500-2M3 10l2.500 2M17 10l-2.500-2M17 10l-2.500 2",
  plus: "M10 4v12M4 10h12", minus: "M4 10h12", close: "M4.500 4.500l11 11M15.500 4.500l-11 11", down: "M5 7.500l5 5 5-5", alone: "M3 6V3h3M14 3h3v3M17 14v3h-3M6 17H3v-3M7 7h6v6H7z", full: "M12 3h5v5M17 3l-6 6M8 17H3v-5M3 17l6-6", panel: "M3 3.500h14v13H3zM8 3.500v13", dock: "M3 3.500h14v13H3zM3 11.500h14", photo: "M2.500 5.500h4l1.200-2h4.600l1.200 2h4v11h-15zM10 14a3.200 3.200 0 1 0 0-6.400A3.200 3.200 0 0 0 10 14z", out: "M10 12.500V2.500M6.500 6L10 2.500 13.500 6M3.500 11v6h13v-6",
  room: "M3 17V6l7-3.500L17 6v11zM8 17v-6h4v6", sun: "M10 13.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM10 1.500v2.500M10 16v2.500M1.500 10H4M16 10h2.500M4 4l1.700 1.700M14.300 14.300L16 16M16 4l-1.700 1.700M5.700 14.300L4 16", walk: "M10.500 4.500a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zM10 6.500L8.500 11.500l3 2.500 1 4.500M8.500 11.500L6 18M10 6.500L6.500 8.500 6 11M10 6.500l2.500 3 2.500.500",
  person: "M10 6.500a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400zM6.500 8h7v5.500H12V18H8v-4.500H6.500z", ideas: "M7.500 14.500h5M8.300 17h3.400M10 2.800a5 5 0 0 0-3.200 8.900c.700.600 1 1.300 1 2.100v.700h4.400v-.700c0-.800.300-1.500 1-2.100A5 5 0 0 0 10 2.800z", heart: "M10 16.500S3 12.500 3 7.500A3.600 3.600 0 0 1 10 6a3.600 3.600 0 0 1 7 1.500c0 5-7 9-7 9z", share: "M5 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM15 7a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM15 18a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM7.200 8.800l5.600-3.100M7.200 11.200l5.600 3.100", play: "M6 3.500v13l10.500-6.500z", pause: "M6 4v12M14 4v12",
  swap: "M3 7h13M13 4l3 3-3 3M17 13H4M7 10l-3 3 3 3", door: "M5 18V2.500h10V18M2.500 18h15M12 10v1", turn: "M4 10a6 6 0 1 0 2-4.500M6 2v3.500h3.500", stretch: "M2.500 4v12M17.500 4v12M5 10h10M5 10l2.500-2.500M5 10l2.500 2.500M15 10l-2.500-2.500M15 10l-2.500 2.500", more: "M4 10h.01M10 10h.01M16 10h.01", check: "M4 10.500l4 4 8-9", list: "M3 5h14M3 10h14M3 15h9",
  box: "M10 2.500l7 3.500v8l-7 3.500L3 14V6zM3 6l7 3.500L17 6M10 9.500v8", tune: "M3 6h8M15 6h2M13 4v4M3 14h2M9 14h8M7 12v4", table: "M3 4h14v12H3zM3 8h14M8 8v8",
};
export type IconName = keyof typeof ICONS;
export const Icon = ({ name, className = "" }: { name: IconName; className?: string }) => <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" aria-hidden className={`shrink-0 ${className}`}><path d={ICONS[name]} /></svg>;

export const IconButton = ({ icon, label, keys, on, className = "", ...rest }: { icon: IconName; label: string; keys?: string; on?: boolean } & React.ComponentProps<"button">) => (
  <button type="button" aria-label={label} title={keys ? `${label} (${keys})` : label} aria-pressed={on} className={`pro-b ${className}`} {...rest}><Icon name={icon} /></button>
);

/** A button that opens a small panel. Escape or a click elsewhere closes it. */
export function Menu({ label, icon, text, children, up, className = "" }: { label: string; icon: IconName; text?: string; children: (close: () => void) => ReactNode; up?: boolean; className?: string }) {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null), close = () => { setOpen(false); box.current?.querySelector("button")?.focus(); };
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); }, key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
    addEventListener("pointerdown", away, true); addEventListener("keydown", key, true);
    return () => { removeEventListener("pointerdown", away, true); removeEventListener("keydown", key, true); };
  }, [open]);
  return (
    <div ref={box} className={`relative ${className}`}>
      <button type="button" className="pro-b w-full" aria-label={label} title={label} aria-expanded={open} onClick={() => setOpen(!open)}><Icon name={icon} />{text && <span className="max-[1240px]:hidden">{text}</span>}</button>
      {open && <div className={`absolute z-20 max-h-[min(420px,60dvh)] min-w-[230px] overflow-y-auto border border-(--line) bg-(--panel) py-1.5 shadow-[0_10px_30px_rgb(0_0_0/.22)] ${up ? "bottom-full mb-2" : "top-full mt-1"} pro-menu`}>{children(close)}</div>}
    </div>
  );
}
export const MenuItem = ({ icon, children, keys, ...rest }: { icon?: IconName; keys?: string } & React.ComponentProps<"button">) => <button type="button" {...rest} className="flex min-h-9 w-full cursor-pointer items-center gap-3 px-3 text-start hover:bg-(--lift) disabled:cursor-default disabled:opacity-40 aria-pressed:font-medium aria-pressed:shadow-[inset_3px_0_0_var(--go)] max-[999px]:min-h-11">{icon && <Icon name={icon} />}<span className="flex-1">{children}</span>{keys && <kbd dir="ltr" className="font-sans text-(--dim) max-[999px]:hidden">{keys}</kbd>}</button>;

/* ---------- Fields ---------- */
type EntryProps = { label: string; bare?: boolean; tag?: string; text: string; /** Takes what was typed. Returns a message when it cannot be used. */ read: (s: string) => string | void; nudge?: (steps: number) => void; suffix?: string; disabled?: boolean; onHot?: (on: boolean) => void; placeholder?: string };
export function Entry({ label, bare, tag, text, read, nudge, suffix, disabled, onHot, placeholder }: EntryProps) {
  const id = useId(), [draft, setDraft] = useState<string | null>(null), [note, setNote] = useState("");
  const take = (leaving: boolean) => {
    if (draft === null) return;
    const problem = draft.trim() === text ? undefined : read(draft);
    if (problem) { setNote(problem); if (leaving) setDraft(null); } else { setNote(""); setDraft(null); }
  };
  const shown = draft ?? text;
  const input = (
    <input id={id} className="pro-in" dir="ltr" autoComplete="off" spellCheck={false} value={shown} placeholder={placeholder} disabled={disabled} aria-label={bare ? label : undefined} title={bare ? note || label : undefined}
      aria-invalid={!!note && draft !== null} aria-describedby={note && !bare ? `${id}-n` : undefined} style={bare ? ({ "--n": Math.max(3, shown.length) } as React.CSSProperties) : undefined}
      onFocus={(e) => { setNote(""); onHot?.(true); const t = e.currentTarget; requestAnimationFrame(() => t.select()); }} onBlur={() => { take(true); onHot?.(false); }} onChange={(e) => { setDraft(e.target.value); setNote(""); }}
      onKeyDown={(e) => {
        if (e.key === "Enter") { take(false); const t = e.currentTarget; requestAnimationFrame(() => t.select()); }
        else if (e.key === "Escape" && draft !== null) { e.stopPropagation(); setDraft(null); setNote(""); }
        else if (e.key === "Escape") e.currentTarget.blur();
        else if (nudge && draft === null && (e.key === "ArrowUp" || e.key === "ArrowDown")) { e.preventDefault(); nudge((e.key === "ArrowUp" ? 1 : -1) * (e.shiftKey ? 10 : 1)); }
      }} />
  );
  if (bare) return input;
  return (
    <div className="grid grid-cols-[1fr_116px] items-center gap-x-3">
      <label htmlFor={id} className="leading-tight text-(--dim)">{label}{tag && <> <bdi className="text-[12px]">{tag}</bdi></>}</label>
      <span className="relative">{input}{suffix && <span className="pointer-events-none absolute inset-y-0 end-2 grid place-items-center text-[12px] text-(--dim)">{suffix}</span>}</span>
      {note && <p id={`${id}-n`} role="alert" className="col-span-2 mt-1 text-[13px] text-(--alert)">{note}</p>}
    </div>
  );
}

const STEP: Record<Unit, number> = { mm: 1, cm: 10, m: 10, ft: 25.4, in: 3.175 };
export type LengthProps = { label: string; bare?: boolean; tag?: string; value: number; min?: number; max?: number; link?: Formula; vars?: Record<string, number>; counts?: string[]; onChange: (v: number | Formula) => void; disabled?: boolean; onHot?: (on: boolean) => void };
/** A length in the current unit. Accepts sums, and where `vars` is given, links such as w/2. */
export function Length({ value, min = -1e5, max = 1e5, link, vars, counts, onChange, ...rest }: LengthProps) {
  const { unit } = useContext(Env), t = useT(), say = useSay();
  return <Entry {...rest} text={link ? link.f : show(value, unit)} suffix={link ? `= ${show(value, unit)}` : undefined}
    nudge={link ? undefined : (n) => onChange(Math.min(max, Math.max(min, Math.round((value + n * STEP[unit]) * 10) / 10)))}
    read={(s) => {
      const v = evaluate(s, unit, vars, counts);
      if (v === null) return t(vars ? { en: "Type a length, a sum such as 2400/3, or a link such as w/2.", ar: "اكتب مقاسًا أو عملية مثل 2400/3 أو ربطًا مثل w/2." } : { en: "Type a length or a sum such as 2400/3.", ar: "اكتب مقاسًا أو عملية مثل 2400/3." });
      if (v < min - 0.01 || v > max + 0.01) return t({ en: `Between ${show(min, unit)} and ${say(max)}.`, ar: `بين ${show(min, unit)} و${say(max)}.` });
      onChange(vars && evaluate(s, unit) === null ? { f: s.trim(), u: unit } : Math.round(v * 10) / 10);
    }} />;
}
export function Num({ value, min = -1e9, max = 1e9, step = 1, onChange, ...rest }: Omit<EntryProps, "text" | "read" | "nudge"> & { value: number | null; min?: number; max?: number; step?: number; onChange: (v: number) => void }) {
  const t = useT(), tidy = (v: number) => Math.round(v * 100) / 100;
  return <Entry {...rest} text={value === null ? "" : `${tidy(value)}`} nudge={(n) => onChange(Math.min(max, Math.max(min, tidy((value ?? 0) + n * step))))}
    read={(s) => { const v = evaluate(s.replace(/,/g, ""), "mm"); if (v === null) return t({ en: "Type a number.", ar: "اكتب رقمًا." }); if (v < min || v > max) return t({ en: `Between ${min} and ${max}.`, ar: `بين ${min} و${max}.` }); onChange(tidy(v)); }} />;
}
export const Count = ({ label, value, min, max, onChange, disabled }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void; disabled?: boolean }) => {
  const t = useT();
  return (
    <div role="group" aria-label={label} className="grid grid-cols-[1fr_116px] items-center gap-x-3">
      <span className="leading-tight text-(--dim)">{label}</span>
      <span className="flex items-center justify-between bg-(--lift)">
        <button type="button" className="pro-b" disabled={disabled || value <= min} onClick={() => onChange(value - 1)} aria-label={t({ en: `${label}: one less`, ar: `${label}: أقل بواحد` })}><Icon name="minus" /></button>
        <output className="tabular-nums">{value}</output>
        <button type="button" className="pro-b" disabled={disabled || value >= max} onClick={() => onChange(value + 1)} aria-label={t({ en: `${label}: one more`, ar: `${label}: أكثر بواحد` })}><Icon name="plus" /></button>
      </span>
    </div>
  );
};
export const Check = ({ label, value, onChange, disabled }: { label: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) => (
  <label className="flex min-h-8 cursor-pointer items-center justify-between gap-3 text-(--dim)">{label}<input type="checkbox" checked={value} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="h-[18px] w-[18px] accent-(--go)" /></label>
);
export function Choice<V extends string>({ label, value, of, onChange, disabled }: { label: string; value: V; of: [V, string][]; onChange: (v: V) => void; disabled?: boolean }) {
  const id = useId();
  return <div className="grid grid-cols-[1fr_var(--choice,116px)] items-center gap-x-3"><label htmlFor={id} className="leading-tight text-(--dim)">{label}</label><select id={id} className="pro-in" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value as V)}>{of.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>;
}
export const Section = ({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) => (
  <section className="grid gap-2 border-b border-(--line) px-4 py-4"><div className="flex min-h-6 items-center justify-between"><h3 className="font-medium">{title}</h3>{aside}</div>{children}</section>
);

/* ---------- Materials ---------- */
/** A small patch of grain, drawn from the same colours as the 3D material. */
const patch = (m: Material) => {
  if (m.kind === "metal" && m.id !== "steel") return `linear-gradient(115deg, ${m.dark}, #fff8 48%, ${m.light} 52%), ${m.light}`;
  if (m.tex === "vein") return `linear-gradient(118deg, transparent 38%, ${m.dark} 41%, transparent 45% 66%, ${m.dark} 67%, transparent 69%), ${m.light}`;
  if (m.tex === "weave" || m.tex === "loop") return `repeating-linear-gradient(0deg, ${m.dark}55 0 1px, transparent 1px 3px), repeating-linear-gradient(90deg, ${m.dark}55 0 1px, transparent 1px 3px), ${m.light}`;
  if (m.tex === "pits" || m.tex === "speck") return `radial-gradient(${m.dark} 0.8px, transparent 1.2px) 0 0/7px 5px, ${m.light}`;
  if (!m.grain) return m.light;
  const ch = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255, row = (i: number) => `<feFunc${"RGB"[i]} type="table" tableValues="${ch(m.dark, i).toFixed(3)} ${((ch(m.dark, i) + ch(m.light, i)) / 2).toFixed(3)} ${ch(m.light, i).toFixed(3)} ${ch(m.light, i).toFixed(3)}"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><filter id="g" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${(0.55 / m.ring + 0.05).toFixed(3)} .008" numOctaves="3" seed="${m.ring}"/><feColorMatrix values="2.2 0 0 0 -.6 2.2 0 0 0 -.6 2.2 0 0 0 -.6 0 0 0 0 1"/><feComponentTransfer>${[0, 1, 2].map(row).join("")}</feComponentTransfer></filter><rect width="64" height="64" filter="url(#g)"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") center/cover ${m.light}`;
};
const patches = new Map(materials.map((m) => [m.id, patch(m)]));
export const Swatch = ({ look, className = "h-7 w-7" }: { look: Look; className?: string }) => <span aria-hidden className={`inline-block shrink-0 border border-black/20 ${className}`} style={{ background: look.c && (look.f === "paint" || !takesFinish(material(look.m))) ? look.c : patches.get(look.m) }} />;
export const useLook = () => { const t = useT(); return (l: Look) => { const m = material(l.m); return !takesFinish(m) || l.f === "raw" ? t(m.label) : `${t(m.label)}${t({ en: ", ", ar: "، " })}${t(finish(l.f).label).toLowerCase()}`; }; };

const KINDS: [Material["kind"], L][] = [["solid", { en: "Solid wood", ar: "خشب صلب" }], ["sheet", { en: "Boards", ar: "ألواح" }], ["metal", { en: "Metal", ar: "معدن" }], ["glass", { en: "Glass", ar: "زجاج" }], ["stone", { en: "Stone and tile", ar: "حجر وبلاط" }], ["fabric", { en: "Fabric and leather", ar: "قماش وجلد" }], ["other", { en: "Paint and other", ar: "دهان وأخرى" }]];
export type Kinds = Material["kind"][];
/** Colours that sit well with wood: plaster and sand, clay, greens, blues, darks. */
const cloths = ["#f0ede6", "#e4dccd", "#cfc2ac", "#b7a68c", "#8b7a63", "#b98564", "#a5613f", "#7b3b34", "#7e8a6a", "#4c5a52", "#23473c", "#6d8f9c", "#3f6a6b", "#2f3b4a", "#5c5d50", "#2a2724"];
export function LookPicker({ look, onChange, only, disabled }: { look: Look; onChange: (l: Look, tag?: string) => void; only?: Kinds; disabled?: boolean }) {
  const t = useT(), m = material(look.m), id = useId(), wood = m.kind === "solid" || m.kind === "sheet", tint = wood ? look.f === "paint" || look.f === "stain" : m.kind === "fabric" || ["plaster", "ceramic", "tile", "concrete"].includes(m.id), hues = wood ? paints : cloths;
  return (
    <fieldset disabled={disabled} className="grid gap-3">
      {KINDS.filter(([k]) => !only ? k !== "other" : only.includes(k)).map(([k, l]) => (
        <div key={k} role="group" aria-label={t(l)}>
          <p className="mb-1.5 text-[13px] text-(--dim)">{t(l)}</p>
          <div className="grid grid-cols-7 gap-1.5">
            {materials.filter((x) => x.kind === k && !["leaf", "screen", "led"].includes(x.id)).map((x) => (
              <button key={x.id} type="button" title={t(x.label)} aria-label={t(x.label)} aria-pressed={x.id === look.m} onClick={() => onChange(takesFinish(x) ? { ...(wood ? look : {}), m: x.id, f: wood ? look.f : "oil" } : { m: x.id, f: "raw", ...(x.kind === m.kind && x.kind === "fabric" && look.c ? { c: look.c } : {}) })}
                className="aspect-square cursor-pointer border border-black/25 aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-(--mark)" style={{ background: patches.get(x.id) }} />
            ))}
          </div>
        </div>
      ))}
      <p className="text-[13px]">{t(m.label)}</p>
      {wood && <Choice label={t({ en: "Finish", ar: "التشطيب" })} value={look.f} of={finishes.map((f) => [f.id, t(f.label)])} onChange={(f) => onChange({ m: look.m, f, ...(f === "paint" || f === "stain" ? { c: look.c ?? (f === "paint" ? paints[0] : "#8a5a3a") } : {}) })} />}
      {tint && (
        <div className="flex flex-wrap items-center gap-1.5">
          {hues.map((c) => <button key={c} type="button" aria-label={t({ en: `Colour ${c}`, ar: `لون ${c}` })} aria-pressed={look.c === c} onClick={() => onChange({ ...look, c })} className="h-7 w-7 cursor-pointer border border-black/25 aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-(--mark)" style={{ background: c }} />)}
          <label htmlFor={id} className="sr-only">{t({ en: "Any other colour", ar: "لون آخر" })}</label><input id={id} type="color" value={look.c ?? m.light} onChange={(e) => onChange({ ...look, c: e.target.value }, "tint")} className="h-7 w-9 cursor-pointer bg-transparent" />
        </div>
      )}
    </fieldset>
  );
}

/** A bar between two panels. Drag it, or focus it and use the arrow keys. */
export function Split({ label, value, min, max, onChange, across, sign }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void; across?: boolean; sign: 1 | -1 }) {
  const fit = (v: number) => onChange(Math.round(Math.min(max, Math.max(min, v))));
  return <div role="separator" tabIndex={0} aria-label={label} aria-orientation={across ? "horizontal" : "vertical"} aria-valuenow={value} aria-valuemin={min} aria-valuemax={max} className="pro-split"
    onKeyDown={(e) => { const d = ({ ArrowLeft: across ? 0 : -1, ArrowRight: across ? 0 : 1, ArrowUp: across ? -1 : 0, ArrowDown: across ? 1 : 0 } as Record<string, number>)[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); fit(value + d * sign * 20); } }}
    onPointerDown={(e) => {
      const el = e.currentTarget, from = across ? e.clientY : e.clientX;
      el.setPointerCapture(e.pointerId);
      const go = (m: PointerEvent) => fit(value + ((across ? m.clientY : m.clientX) - from) * sign);
      const end = () => { el.removeEventListener("pointermove", go); el.removeEventListener("pointerup", end); el.removeEventListener("pointercancel", end); };
      el.addEventListener("pointermove", go); el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
    }} />;
}
