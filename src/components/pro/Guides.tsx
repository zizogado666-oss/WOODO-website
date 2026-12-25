"use client";
import type { L } from "@/lib/i18n";
import { Choice, useT } from "./bits";

/** Lines to compose a picture by. They are drawn over the view and never saved in the picture. */
export type Guide = "" | "thirds" | "centre" | "golden" | "cross" | "safe";
export const SIZES: [string, L][] = [["1600x1200", { en: "Standard, 1600 × 1200", ar: "عادي، 1600 × 1200" }], ["1920x1080", { en: "Full HD, 1920 × 1080", ar: "Full HD، 1920 × 1080" }], ["2560x1440", { en: "2K, 2560 × 1440", ar: "2K، 2560 × 1440" }], ["3840x2160", { en: "4K, 3840 × 2160", ar: "4K، 3840 × 2160" }], ["1080x1350", { en: "Instagram, 1080 × 1350", ar: "إنستجرام، 1080 × 1350" }], ["1080x1080", { en: "Square, 1080 × 1080", ar: "مربع، 1080 × 1080" }]];
const GUIDES: [Guide, L][] = [["", { en: "None", ar: "بدون" }], ["thirds", { en: "Thirds", ar: "أثلاث" }], ["centre", { en: "Centre lines", ar: "خطوط المنتصف" }], ["golden", { en: "Golden section", ar: "النسبة الذهبية" }], ["cross", { en: "Diagonals", ar: "أقطار" }], ["safe", { en: "Safe margin, 5%", ar: "هامش أمان ٥٪" }]];
const LINES: Record<Guide, string> = { "": "", thirds: "M33.333 0V100M66.667 0V100M0 33.333H100M0 66.667H100", centre: "M50 0V100M0 50H100", golden: "M38.2 0V100M61.8 0V100M0 38.2H100M0 61.8H100", cross: "M0 0L100 100M100 0L0 100", safe: "M5 5H95V95H5Z" };

export const GuidePick = ({ value, onChange, disabled }: { value: Guide; onChange: (g: Guide) => void; disabled?: boolean }) => { const t = useT(); return <Choice label={t({ en: "Guides", ar: "خطوط مساعدة" })} value={value} of={GUIDES.map(([v, l]) => [v, t(l)])} onChange={onChange} disabled={disabled} />; };
/** The lines themselves, white on a dark edge so that they show on any picture. They fill the box they stand in. */
export const GuideLines = ({ guide }: { guide: Guide }) => <svg data-guides={guide} aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" fill="none">{[["#000", 3, 0.35], ["#fff", 1, 0.95]].map(([c, w, o]) => <path key={c} d={LINES[guide]} stroke={c as string} strokeWidth={w} strokeOpacity={o} vectorEffect="non-scaling-stroke" />)}</svg>;
/** Where the saved picture ends, over the live view. A picture always keeps the full height of the view, so only its width differs. */
export function Frame({ guide, size }: { guide: Guide; size: string }) {
  const [w, h] = size.split("x").map(Number);
  return <div data-frame={size} className="pointer-events-none absolute inset-0 overflow-hidden"><div className="absolute inset-y-0 left-1/2 -translate-x-1/2 shadow-[0_0_0_4000px_rgb(0_0_0/.28)]" style={{ aspectRatio: `${w} / ${h}` }}>{guide && <GuideLines guide={guide} />}</div></div>;
}
