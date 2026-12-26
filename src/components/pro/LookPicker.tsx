"use client";
import { useContext, useId, useState } from "react";
import { Check, Choice, Env, Icon, Length, patchOf, Swatch, useLook, useT } from "./bits";
import type { L } from "@/lib/i18n";
import SurfaceFields from "./SurfaceFields";
import { allMaterials, cuts, customs, finishes, hasCut, lookKey, material, paints, sameLook, takesFinish, type Custom, type Cut, type Look, type Material } from "./materials";

const KINDS: [Material["kind"], L][] = [["solid", { en: "Solid wood", ar: "خشب صلب" }], ["sheet", { en: "Boards", ar: "ألواح" }], ["metal", { en: "Metal", ar: "معدن" }], ["glass", { en: "Glass", ar: "زجاج" }], ["stone", { en: "Stone and tile", ar: "حجر وبلاط" }], ["fabric", { en: "Fabric and leather", ar: "قماش وجلد" }], ["other", { en: "Paint and other", ar: "دهان وأخرى" }]];
export type Kinds = Material["kind"][];
/** Colours that sit well with wood: plaster and sand, clay, greens, blues, darks. */
const cloths = ["#f0ede6", "#e4dccd", "#cfc2ac", "#b7a68c", "#8b7a63", "#b98564", "#a5613f", "#7b3b34", "#7e8a6a", "#4c5a52", "#23473c", "#6d8f9c", "#3f6a6b", "#2f3b4a", "#5c5d50", "#2a2724"];
const CORE: Record<NonNullable<Material["core"]>, L> = { mdf: { en: "On MDF", ar: "على MDF" }, chip: { en: "On chipboard", ar: "على خشب حبيبي" }, ply: { en: "On plywood", ar: "على أبلكاش" }, block: { en: "On blockboard", ar: "على كونتر" } };
const tile = "aspect-square cursor-pointer border border-black/25 aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-(--mark)";
/** Letters compared without case, accents or the Arabic hamza forms. */
const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f\u064b-\u0655]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");

export default function LookPicker({ look, onChange, only, disabled }: { look: Look; onChange: (l: Look, tag?: string) => void; only?: Kinds; disabled?: boolean }) {
  const t = useT(), { used = [], onMat } = useContext(Env), name = useLook(), m = material(look.m), id = useId(), [find, setFind] = useState(""), [edit, setEdit] = useState<Custom | null>(null);
  const wood = takesFinish(m), tint = wood ? look.f === "paint" || look.f === "stain" : m.kind === "fabric" || ["plaster", "ceramic", "tile", "concrete", "coat-white", "glass-white"].includes(m.id), hues = wood ? paints : cloths;
  const fits = (x: Material) => (only ? only.includes(x.kind) : x.kind !== "other") && !["leaf", "screen", "led"].includes(x.id), words = plain(find).split(/\s+/).filter(Boolean), found = allMaterials().filter((x) => fits(x) && words.every((w) => plain(`${x.label.en} ${x.label.ar} ${x.code ?? ""} ${x.by ?? ""}`).includes(w)));
  const pick = (x: Material) => onChange(takesFinish(x) ? { ...(wood ? look : {}), m: x.id, f: wood ? look.f : "oil" } : { m: x.id, f: "raw", ...(x.kind === m.kind && x.kind === "fabric" && look.c ? { c: look.c } : {}), ...(x.kind === m.kind && look.lay ? { lay: look.lay } : {}) });
  const dot = (x: Material) => <button key={x.id} type="button" data-mat={x.id} title={t(x.label)} aria-label={t(x.label)} aria-pressed={x.id === look.m} onClick={() => pick(x)} className={tile} style={{ background: patchOf(x) }} />;
  const mine = customs.find((c) => c.id === look.m), kept = used.filter((l) => fits(material(l.m))).slice(0, 14), own = found.filter((x) => x.rev !== undefined);
  if (edit) return <OwnMaterial start={edit} onClose={() => setEdit(null)} onSave={(c) => { onMat!(c); setEdit(null); onChange({ m: c.id, f: "raw" }); }} />;
  const make = () => setEdit(newOwn((["sheet", "solid", "stone", "fabric"] as const).find((k) => !only || only.includes(k))));
  return (
    <fieldset disabled={disabled} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
      <label className="relative block"><span className="sr-only">{t({ en: "Find a material", ar: "ابحث عن خامة" })}</span><input type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder={t({ en: "Find a material", ar: "ابحث عن خامة" })} className="pro-in" /></label>
      {!words.length && kept.length > 1 && <div role="group" aria-label={t({ en: "In this design", ar: "في هذا التصميم" })}><p className="mb-1.5 text-[13px] text-(--dim)">{t({ en: "In this design", ar: "في هذا التصميم" })}</p><div className="flex flex-wrap gap-1.5">{kept.map((l) => <button key={lookKey(l)} type="button" title={name(l)} aria-label={name(l)} aria-pressed={sameLook(l, look)} onClick={() => onChange(l)} className="cursor-pointer aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-(--mark)"><Swatch look={l} className="block h-8 w-8" /></button>)}</div></div>}
      {(own.length > 0 || onMat) && !(words.length && !own.length) && <div role="group" aria-label={t({ en: "Your own", ar: "خاماتك" })}><p className="mb-1.5 text-[13px] text-(--dim)">{t({ en: "Your own", ar: "خاماتك" })}</p><div className="grid grid-cols-5 gap-1.5">{own.map(dot)}{onMat && <button type="button" onClick={make} data-mat="new" title={t({ en: "Add your own material", ar: "أضف خامة خاصة بك" })} aria-label={t({ en: "Add your own material", ar: "أضف خامة خاصة بك" })} className="pro-line grid aspect-square cursor-pointer place-items-center border-dashed hover:bg-(--lift)"><Icon name="plus" /></button>}</div></div>}
      {KINDS.map(([k, l]) => { const its = found.filter((x) => x.kind === k && x.rev === undefined); return its.length > 0 && <div key={k} role="group" aria-label={t(l)}><p className="mb-1.5 text-[13px] text-(--dim)">{t(l)}</p><div className="grid grid-cols-5 gap-1.5">{its.map(dot)}</div></div>; })}
      {!found.length && <p className="text-(--dim)">{t({ en: "Nothing here has that name.", ar: "لا توجد خامة بهذا الاسم." })}</p>}
      <div className="text-[13px] leading-snug"><p className="font-medium">{t(m.label)}</p><p className="text-(--dim)">{[m.core && t(CORE[m.core]), t({ en: `${m.density} kg/m³`, ar: `${m.density} كجم/م³` }), m.done && t({ en: "comes finished", ar: "جاهزة التشطيب" }), m.by, m.code].filter(Boolean).join(t({ en: ", ", ar: "، " }))}</p>
        {mine && onMat && <div className="mt-1.5 flex gap-4"><button type="button" className="cursor-pointer underline underline-offset-4" onClick={() => setEdit(mine)}>{t({ en: "Change it", ar: "عدّلها" })}</button></div>}</div>
      {wood && <Choice label={t({ en: "Finish", ar: "التشطيب" })} value={look.f} of={finishes.map((f) => [f.id, t(f.label)])} onChange={(f) => onChange({ m: look.m, f, ...(look.cut ? { cut: look.cut } : {}), ...(look.adj ? { adj: look.adj } : {}), ...(look.lay ? { lay: look.lay } : {}), ...(f === "paint" || f === "stain" ? { c: look.c ?? (f === "paint" ? paints[0] : "#8a5a3a") } : {}) })} />}
      {hasCut(m) && look.f !== "paint" && <Choice label={t({ en: "Cut of the log", ar: "قطع الجذع" })} value={look.cut ?? ""} of={cuts.map((c) => [c.id, t(c.label)])} onChange={(c: Cut | "") => { const { cut: _, ...rest } = look; void _; onChange(c ? { ...rest, cut: c } : rest); }} />}
      {tint && (
        <div className="flex flex-wrap items-center gap-1.5">
          {hues.map((c) => <button key={c} type="button" aria-label={t({ en: `Colour ${c}`, ar: `لون ${c}` })} aria-pressed={look.c === c} onClick={() => onChange({ ...look, c })} className="h-7 w-7 cursor-pointer border border-black/25 aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-(--mark)" style={{ background: c }} />)}
          <label htmlFor={id} className="sr-only">{t({ en: "Any other colour", ar: "لون آخر" })}</label><input id={id} type="color" value={look.c ?? m.light} onChange={(e) => onChange({ ...look, c: e.target.value }, "tint")} className="h-7 w-9 cursor-pointer bg-transparent" />
        </div>
      )}
      <SurfaceFields look={look} onChange={onChange} />
    </fieldset>
  );
}

const hex = (r: number, g: number, b: number) => `#${[r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`;
/** Shrinks a photo to what the drawing needs and works out its average colour, which stands in for it in links. */
async function shrink(file: File): Promise<{ img: string; light: string; dark: string; shape: number }> {
  const pic = await createImageBitmap(file), k = Math.min(1, 768 / Math.max(pic.width, pic.height)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(pic.width * k)); c.height = Math.max(1, Math.round(pic.height * k));
  const g = c.getContext("2d", { willReadFrequently: true })!; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(pic, 0, 0, c.width, c.height); pic.close();
  const d = g.getImageData(0, 0, c.width, c.height).data, sum = [0, 0, 0]; let n = 0; for (let i = 0; i < d.length; i += 64) { for (let j = 0; j < 3; j++) sum[j] += d[i + j]; n++; } const [r, gr, b] = sum.map((v) => v / n);
  let img = ""; for (const q of [0.86, 0.7, 0.5, 0.3]) { img = c.toDataURL("image/jpeg", q); if (img.length < 260_000) break; }
  return { img, light: hex(r, gr, b), dark: hex(r * 0.8, gr * 0.8, b * 0.8), shape: c.height / c.width };
}

export const newOwn = (kind: Custom["kind"] = "sheet"): Custom => ({ id: `my-${Date.now().toString(36)}`, name: "", kind, core: "mdf", light: "#b08d62", dark: "#7f6240", rough: 0.55, grain: false, on: 0 });
export function OwnMaterial({ start, onSave, onClose }: { start: Custom; onSave: (c: Custom) => void; onClose: () => void }) {
  const t = useT(), [c, setC] = useState(start), [note, setNote] = useState(""), set = (x: Partial<Custom>) => setC((o) => ({ ...o, ...x })), nameId = useId(), byId = useId(), codeId = useId(), toneId = useId(), shineId = useId(), mm = c.mm ?? [600, 600];
  const take = async (f?: File) => { if (!f) return; try { const { img, light, dark, shape } = await shrink(f); set({ img, light, dark, mm: [mm[0], Math.min(5000, Math.max(10, Math.round(mm[0] * shape)))], name: c.name || f.name.replace(/\.[^.]+$/, "").slice(0, 60) }); setNote(""); } catch { setNote(t({ en: "That picture could not be opened. Use a JPG, PNG or WebP file.", ar: "تعذر فتح الصورة. استخدم ملف JPG أو PNG أو WebP." })); } };
  const line = (id: string, label: L, v: string, on: (s: string) => void, max: number) => <div className="grid grid-cols-[1fr_var(--choice,150px)] items-center gap-x-3"><label htmlFor={id} className="leading-tight text-(--dim)">{t(label)}</label><input id={id} className="pro-in" value={v} maxLength={max} onChange={(e) => on(e.target.value)} /></div>;
  return (
    <form className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2.5" onSubmit={(e) => { e.preventDefault(); if (!c.name.trim()) return setNote(t({ en: "Give it a name first.", ar: "اكتب اسمًا أولًا." })); onSave({ ...c, name: c.name.trim(), on: Date.now() }); }}>
      <p className="font-medium">{t(start.on ? { en: "Change your material", ar: "عدّل خامتك" } : { en: "Your own material", ar: "خامة خاصة بك" })}</p>
      <div className="flex items-center gap-3"><span aria-hidden className="h-16 w-16 shrink-0 border border-black/20" style={{ background: c.img ? `url("${c.img}") center/cover` : c.light }} />
        <div className="grid gap-1"><label className="pro-b pro-line relative cursor-pointer focus-within:outline-2"><Icon name="photo" />{t(c.img ? { en: "Another picture", ar: "صورة أخرى" } : { en: "Add a picture", ar: "أضف صورة" })}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ""; }} /></label>{c.img && <button type="button" className="cursor-pointer text-start underline underline-offset-4" onClick={() => setC(({ img: _i, mm: _m, ...o }) => { void _i; void _m; return o; })}>{t({ en: "Plain colour only", ar: "لون سادة فقط" })}</button>}</div></div>
      <p className="text-[13px] text-(--dim)">{t({ en: "Photograph a flat sample straight on, in even light. Use only pictures you have the right to use.", ar: "صوّر عينة مسطحة من الأمام بإضاءة متساوية. استخدم فقط صورًا لديك حق استخدامها." })}</p>
      {line(nameId, { en: "Name", ar: "الاسم" }, c.name, (name) => set({ name }), 60)}
      <Choice label={t({ en: "It is a", ar: "نوعها" })} value={c.kind} of={KINDS.filter(([k]) => ["sheet", "solid", "stone", "fabric"].includes(k)).map(([k, l]) => [k as Custom["kind"], t(l)])} onChange={(kind) => set({ kind })} />
      {c.kind === "sheet" && <Choice label={t({ en: "Board inside", ar: "اللوح الداخلي" })} value={c.core} of={(Object.keys(CORE) as Custom["core"][]).map((k) => [k, t(CORE[k])])} onChange={(core) => set({ core })} />}
      {c.img ? <><Length label={t({ en: "Picture shows, across", ar: "عرض ما في الصورة" })} value={mm[0]} min={10} max={5000} onChange={(v) => set({ mm: [+v, mm[1]] })} /><Length label={t({ en: "Picture shows, upwards", ar: "ارتفاع ما في الصورة" })} value={mm[1]} min={10} max={5000} onChange={(v) => set({ mm: [mm[0], +v] })} /></>
        : <div className="grid grid-cols-[1fr_auto] items-center"><label htmlFor={toneId} className="text-(--dim)">{t({ en: "Colour", ar: "اللون" })}</label><input id={toneId} type="color" value={c.light} onChange={(e) => set({ light: e.target.value, dark: e.target.value })} className="h-8 w-14 cursor-pointer bg-transparent" /></div>}
      <div className="grid gap-0.5"><label htmlFor={shineId} className="flex justify-between text-(--dim)"><span>{t({ en: "Surface", ar: "السطح" })}</span><span>{t(c.rough < 0.15 ? { en: "High gloss", ar: "لامع جدًا" } : c.rough < 0.4 ? { en: "Satin", ar: "نصف لامع" } : c.rough < 0.75 ? { en: "Matt", ar: "مط" } : { en: "Super-matt", ar: "مط فائق" })}</span></label><input id={shineId} type="range" min={0.04} max={1} step={0.02} value={c.rough} onChange={(e) => set({ rough: +e.target.value })} className="w-full accent-(--go)" /></div>
      <Check label={t({ en: "Has a grain, so parts must not be turned", ar: "لها تعريق، فلا تُدار القطع" })} value={c.grain} onChange={(grain) => set({ grain })} />
      {line(byId, { en: "Supplier", ar: "المورد" }, c.by ?? "", (by) => set({ by }), 60)}{line(codeId, { en: "Code", ar: "الكود" }, c.code ?? "", (code) => set({ code }), 40)}
      {note && <p role="alert" className="text-(--alert)">{note}</p>}
      <div className="flex gap-2"><button type="submit" className="pro-b pro-go flex-1">{t({ en: "Save material", ar: "احفظ الخامة" })}</button><button type="button" className="pro-b pro-line" onClick={onClose}>{t({ en: "Cancel", ar: "إلغاء" })}</button></div>
    </form>
  );
}
