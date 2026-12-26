"use client";
import { useId, useState } from "react";
import { Choice, Icon, Length, useT } from "./bits";
import type { L } from "@/lib/i18n";
import { ADJ, adjusted, material, takesFinish, type AdjKey, type Look } from "./materials";
import { formats, patternOf, patterns, trueLength, type Lay, type Pattern } from "./patterns";
import { numbers } from "./skin";

/* The finer properties of a surface: how rough, how deep, how large the figure is and which way it lies, and how tiles or boards are laid. */
const NAMES: Record<AdjKey, { label: L; ends: [L, L]; pct?: boolean }> = {
  scale: { label: { en: "Size of the pattern", ar: "حجم النقش" }, ends: [{ en: "Finer", ar: "أدق" }, { en: "Larger", ar: "أكبر" }], pct: true }, turn: { label: { en: "Turn the pattern", ar: "تدوير النقش" }, ends: [{ en: "Left", ar: "يسار" }, { en: "Right", ar: "يمين" }] },
  rough: { label: { en: "Roughness", ar: "الخشونة" }, ends: [{ en: "Mirror smooth", ar: "أملس كالمرآة" }, { en: "Dull", ar: "مطفي" }], pct: true }, relief: { label: { en: "Depth of the relief", ar: "عمق البروز" }, ends: [{ en: "Flat", ar: "مسطح" }, { en: "Deep", ar: "عميق" }], pct: true },
  polish: { label: { en: "Clear coat", ar: "طبقة لامعة شفافة" }, ends: [{ en: "None", ar: "بدون" }, { en: "Full", ar: "كاملة" }], pct: true }, shine: { label: { en: "Strength of reflections", ar: "قوة الانعكاس" }, ends: [{ en: "Weak", ar: "ضعيف" }, { en: "Strong", ar: "قوي" }], pct: true },
  vary: { label: { en: "Variation from piece to piece", ar: "التفاوت من قطعة لأخرى" }, ends: [{ en: "Even", ar: "متساوٍ" }, { en: "Lively", ar: "متنوع" }], pct: true }, metal: { label: { en: "Metallic", ar: "معدني" }, ends: [{ en: "No", ar: "لا" }, { en: "Fully", ar: "بالكامل" }], pct: true },
  tint: { label: { en: "Depth of the tint", ar: "كثافة اللون" }, ends: [{ en: "Clear", ar: "شفاف" }, { en: "Dark", ar: "داكن" }], pct: true }, see: { label: { en: "See-through", ar: "الشفافية" }, ends: [{ en: "Solid", ar: "مصمت" }, { en: "Sheer", ar: "شفاف" }], pct: true },
};
/** The properties that mean something for this kind of material. */
export function propsOf(l: Look): AdjKey[] {
  const m = material(l.m); if (m.kind === "glass") return m.id.startsWith("mirror") ? ["rough"] : m.clear ? ["tint", "rough", "shine"] : ["rough", "polish"]; if (m.kind === "metal") return ["rough", "metal", "polish"];
  const plain = takesFinish(m) && l.f === "paint"; return [...(plain ? [] : ["scale", "turn"] as AdjKey[]), "rough", "relief", "polish", "shine", ...(plain ? [] : ["vary"] as AdjKey[]), ...(m.kind === "fabric" || m.kind === "other" ? ["see"] as AdjKey[] : []), ...(plain || m.kind === "other" ? ["metal"] as AdjKey[] : [])];
}
/** Where a slider stands before anyone has moved it. */
const start = (l: Look, k: AdjKey): number => { const n = (ADJ[k] as readonly number[])[2]; if (n !== undefined) return n; const v = numbers({ ...l, adj: undefined }), r = k === "rough" ? (v[21] > 0.5 ? v[22] / 0.7 : v[3]) : k === "polish" ? v[21] : v[20]; return Math.min(ADJ[k][1], Math.max(ADJ[k][0], r)); };
/** A small drawing of a pattern. */
export const PatternIcon = ({ p }: { p: Pattern }) => {
  const d: Record<Pattern, string> = {
    stack: "M0 8h24M0 16h24M8 0v24M16 0v24", brick: "M0 6h24M0 12h24M0 18h24M12 0v6M6 6v6M18 6v6M12 12v6M6 18v6M18 18v6", third: "M0 6h24M0 12h24M0 18h24M4 0v6M20 0v6M10 6v6M16 12v6M4 18v6M20 18v6", plank: "M6 0v24M12 0v24M18 0v24M0 9h6M6 17h6M12 5h6M18 14h6",
    herring: "M0 12 12 0M0 24 24 0M12 24 24 12M0 12l6 6M6 6l6 6M12 0l6 6M12 12l6 6M18 6l6 6M6 18l6 6", chevron: "M0 6 12 0l12 6M0 14 12 8l12 6M0 22l12-6 12 6M12 0v24", basket: "M12 0v24M0 12h24M4 0v12M8 0v12M16 12v12M20 12v12M12 4h12M12 8h12M0 16h12M0 20h12", hex: "M6 1h8l4 7-4 7H6L2 8zM14 15l4 7M18 8h6M6 15l-4 7",
    scale: "M0 6a6 6 0 0 0 12 0 6 6 0 0 0 12 0M-6 12a6 6 0 0 0 12 0 6 6 0 0 0 12 0 6 6 0 0 0 12 0M0 18a6 6 0 0 0 12 0 6 6 0 0 0 12 0", penny: "M1 6a5 5 0 1 0 10 0 5 5 0 1 0-10 0M13 6a5 5 0 1 0 10 0 5 5 0 1 0-10 0M7 16a5 5 0 1 0 10 0 5 5 0 1 0-10 0", diamond: "M0 12 6 0l12 24 6-12L18 0 6 24z", octagon: "M8 1h8l7 7v8l-7 7H8l-7-7V8z",
  };
  return <svg aria-hidden viewBox="0 0 24 24" className="h-7 w-7 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.2}><path d={d[p]} /></svg>;
};
/** Kinds of material that are laid in pieces. */
const laysOf = (l: Look) => { const m = material(l.m); return (m.kind === "stone" && !["concrete"].includes(m.id)) || m.grain || m.id === "ceramic" || ["glass-white", "glass-black", "cork"].includes(m.id) || (m.kind === "stone" && !!m.img); };

export default function SurfaceFields({ look, onChange }: { look: Look; onChange: (l: Look, tag?: string) => void }) {
  const t = useT(), id = useId(), [open, setOpen] = useState(false), keys = propsOf(look), n = Object.keys(look.adj ?? {}).length + (look.lay ? 1 : 0), lay = look.lay, m = material(look.m);
  const put = (x: Partial<Lay>, tag = "") => onChange({ ...look, lay: { ...lay!, ...x } }, tag), without = () => { const { lay: _, ...rest } = look; void _; onChange(rest); }, few = formats.filter((f) => !!f.wood === m.grain), same = lay && few.find((f) => f.lay.p === lay.p && f.lay.w === lay.w && f.lay.h === lay.h);
  const say = (k: AdjKey, v: number) => (k === "turn" ? `${Math.round(v)}°` : `${Math.round(v * 100)}%`);
  return (
    <div className="grid gap-2.5 border-t border-(--line) pt-2.5">
      <button type="button" aria-expanded={open} aria-controls={id} data-surface onClick={() => setOpen(!open)} className="flex cursor-pointer items-center justify-between gap-2 text-start"><span>{t({ en: "Surface properties", ar: "خصائص السطح" })}{n > 0 && <span className="text-(--dim)"> {t({ en: `(${n} changed)`, ar: `(${n} معدّلة)` })}</span>}</span><Icon name="down" className={open ? "rotate-180" : ""} /></button>
      {open && <div id={id} className="grid gap-2.5">
        {laysOf(look) && <div className="grid gap-2">
          <Choice label={t(m.grain ? { en: "Laid as", ar: "طريقة التركيب" } : { en: "Tiles", ar: "البلاط" })} value={!lay ? "" : same?.id ?? "own"} of={[["", t(m.grain ? { en: "As one board", ar: "كلوح واحد" } : { en: "One surface, no joints", ar: "سطح واحد بلا فواصل" })], ...few.map((f): [string, string] => [f.id, t(f.label)]), ...(lay && !same ? [["own", t({ en: "Your own size", ar: "مقاس خاص" })] as [string, string]] : [])]} onChange={(v) => { if (!v) return without(); const f = few.find((x) => x.id === v); if (f) onChange({ ...look, lay: { ...f.lay, ...(lay && !f.lay.c2 ? { jc: lay.jc } : {}) } }); }} />
          {lay && <>
            <div role="group" aria-label={t({ en: "Pattern", ar: "النمط" })} className="grid grid-cols-6 gap-1">{patterns.map((p) => <button key={p.id} type="button" data-pattern={p.id} title={t(p.label)} aria-label={t(p.label)} aria-pressed={lay.p === p.id} onClick={() => put({ p: p.id })} className="grid aspect-square cursor-pointer place-items-center text-(--dim) hover:bg-(--lift) aria-pressed:bg-(--lift) aria-pressed:text-(--ink) aria-pressed:shadow-[inset_0_-2px_0_var(--go)]"><PatternIcon p={p.id} /></button>)}</div>
            <Length label={t({ en: "Width of a piece", ar: "عرض القطعة" })} value={lay.w} min={8} max={4000} onChange={(v) => put({ w: v as number }, "lay-w")} />
            {!patternOf(lay.p).one && <Length label={t({ en: "Length of a piece", ar: "طول القطعة" })} value={Math.round(trueLength(lay) * 10) / 10} min={8} max={4000} onChange={(v) => put({ h: v as number }, "lay-h")} />}
            <Length label={t({ en: "Joint", ar: "الفاصل" })} value={lay.j} min={0} max={20} onChange={(v) => put({ j: v as number }, "lay-j")} />
            <div className="flex items-center justify-between"><label htmlFor={`${id}j`} className="text-(--dim)">{t({ en: "Colour of the joint", ar: "لون الفاصل" })}</label><input id={`${id}j`} type="color" value={lay.jc} onChange={(e) => put({ jc: e.target.value }, "lay-jc")} className="h-7 w-12 cursor-pointer bg-transparent" /></div>
            <div className="flex items-center justify-between gap-2"><label htmlFor={`${id}2`} className="text-(--dim)">{t({ en: "Second colour", ar: "لون ثانٍ" })}</label><span className="flex items-center gap-2">{lay.c2 && <button type="button" className="cursor-pointer underline underline-offset-4" onClick={() => { const { c2: _, ...rest } = lay; void _; onChange({ ...look, lay: rest }); }}>{t({ en: "Take away", ar: "إزالة" })}</button>}<input id={`${id}2`} type="color" value={lay.c2 ?? "#2c2a28"} onChange={(e) => put({ c2: e.target.value }, "lay-c2")} className={`h-7 w-12 cursor-pointer bg-transparent ${lay.c2 ? "" : "opacity-40"}`} /></span></div>
          </>}</div>}
        {keys.map((k) => { const [lo, hi] = ADJ[k], v = look.adj?.[k] ?? start(look, k), on = look.adj?.[k] !== undefined; return (
          <div key={k} className="grid gap-0.5"><div className="flex items-baseline justify-between gap-2"><label htmlFor={`${id}${k}`} className={on ? "" : "text-(--dim)"}>{t(NAMES[k].label)}</label><span className="tabular-nums">{say(k, v)}</span></div>
            <input id={`${id}${k}`} data-adj={k} type="range" min={lo} max={hi} step={k === "turn" ? 5 : 0.01} value={v} onChange={(e) => onChange(adjusted(look, k, +e.target.value), `adj-${k}`)} className="h-6 w-full accent-(--go)" /><span className="flex justify-between text-[12px] text-(--dim)"><span>{t(NAMES[k].ends[0])}</span><span>{t(NAMES[k].ends[1])}</span></span></div>); })}
        {look.adj && <button type="button" className="cursor-pointer justify-self-start underline underline-offset-4" onClick={() => { const { adj: _, ...rest } = look; void _; onChange(rest); }}>{t({ en: "Back to how the material comes", ar: "ارجع إلى الخامة الأصلية" })}</button>}
      </div>}
    </div>
  );
}
