"use client";
import { useState, type ReactNode } from "react";
import { Check, Choice, Count, Entry, Icon, Length, Num, Section, Swatch, unitName, useLook, useSay, useT } from "./bits";
import { defsOf, lookOf, resolve, roles, template, type Def, type Formula, type Role, type Side, type V3 } from "./furniture";
import type { Look } from "./materials";
import { material } from "./materials";
import { EdgeMark } from "./Dock";
import { edgeName, frameOf, type Edge } from "./making";
import type { Command } from "./Dialogs";
import LookPicker, { type Kinds } from "./LookPicker";
import { align, clashes, make, saw, sizeOf, worldBox, type Board, type Item, type Piece } from "./project";
import { HowMany, OnWall, RowTool, States } from "./Precise";
import type { Room } from "./room";
import { units, type Unit } from "./units";
import { cutList } from "./workshop";

export type Change = (fn: (items: Item[]) => Item[], tag?: string) => void;
type Props = {
  /** Workshop detail: thicknesses, links between sizes, single boards. */ pro: boolean; top?: ReactNode; onCompare: () => void; onMatch: () => void;
  items: Item[]; ids: string[]; part: string | null; unit: Unit; step: number; onUnit: (u: Unit) => void; onStep: (n: number) => void; onHot: (axis: number | null) => void;
  room: Room | null; onFlag: (k: "hidden" | "locked") => void; onCount: (n: number) => void; commands: Command[]; change: Change; add: (made: Item[], swap?: string[]) => void; act: { duplicate(): void; remove(): void; break(): void; repeat(count: number, axis: 0 | 1 | 2, gap: number): void; pickWhole(): void };
};
const W = {
  w: { en: "Width", ar: "العرض" }, h: { en: "Height", ar: "الارتفاع" }, d: { en: "Depth", ar: "العمق" }, name: { en: "Name", ar: "الاسم" }, size: { en: "Size", ar: "المقاس" }, place: { en: "Position", ar: "المكان" },
  x: { en: "Left to right", ar: "يمين ويسار" }, y: { en: "Above the floor", ar: "عن الأرض" }, z: { en: "Back to front", ar: "أمام وخلف" }, turn: { en: "Turned", ar: "الدوران" }, mat: { en: "Materials", ar: "الخامات" }, one: { en: "Material", ar: "الخامة" },
  dup: { en: "Duplicate", ar: "تكرار" }, del: { en: "Delete", ar: "حذف" }, brk: { en: "Break into boards", ar: "فك إلى ألواح" }, locked: { en: "Locked. Unlock it to make changes.", ar: "مقفلة. افتح القفل للتعديل." },
};
const AXES: [string, { en: string; ar: string }][] = [["0", { en: "To the right", ar: "لليمين" }], ["1", { en: "Upwards", ar: "لأعلى" }], ["2", { en: "To the front", ar: "للأمام" }]];

/** Upholstery offers cloth, handles offer metal, and so on, so nobody has to scroll past what cannot be used. */
export const ROLE_KINDS: Partial<Record<Role, Kinds>> = { metal: ["metal"], soft: ["fabric", "sheet"], glass: ["glass"], top: ["solid", "sheet", "stone", "glass"], front: ["sheet", "solid", "glass"], accent: ["fabric", "sheet", "stone", "other"] };
export function Look1({ title, look, from, only, onChange, onReset, disabled }: { title: string; look: Look; from?: string; only?: Kinds; onChange: (l: Look, tag?: string) => void; onReset?: () => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false), name = useLook(), t = useT();
  return (
    <div>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full cursor-pointer items-center gap-3 py-1 text-start hover:bg-(--lift)">
        <Swatch look={look} className="h-9 w-9" /><span className="min-w-0 flex-1 leading-tight"><span className="block">{title}</span><span className="block truncate text-[13px] text-(--dim)">{from ?? name(look)}</span></span><Icon name="down" className={open ? "rotate-180" : ""} />
      </button>
      {open && <div className="pt-3 pb-3"><LookPicker look={look} only={only} onChange={onChange} disabled={disabled} />{onReset && <button type="button" className="mt-2 cursor-pointer underline underline-offset-4" onClick={onReset} disabled={disabled}>{t({ en: "Same as the rest", ar: "مثل باقي القطعة" })}</button>}</div>}
    </div>
  );
}

export default function Properties(props: Props) {
  const { items, ids, part, unit, step, pro, top, onCompare, onMatch, onUnit, onStep, onHot, change, act, commands, room, onFlag, onCount } = props, t = useT(), say = useSay(), nameOf = useLook();
  const sel = items.filter((i) => ids.includes(i.id)), one = sel.length === 1 ? sel[0] : null;
  const [more, setMore] = useState(false), [rep, setRep] = useState({ n: 1, axis: "0", gap: 0 });
  const edit = (it: Item, tag = "") => change((all) => all.map((i) => (i.id === it.id ? it : i)), tag && `${it.id}:${tag}`);

  const actions = (
    <div className="grid grid-cols-2 gap-2 px-4 py-4">
      <button type="button" className="pro-b pro-line" onClick={act.duplicate}><Icon name="copy" />{t(W.dup)}</button>
      <button type="button" className="pro-b pro-line" onClick={act.remove} disabled={sel.every((i) => i.locked)}><Icon name="bin" />{t(W.del)}</button>
      {pro && one?.kind === "piece" && !template(one.tpl)!.prop && <button type="button" className="pro-b pro-line col-span-2" onClick={act.break} disabled={one.locked}>{t(W.brk)}</button>}
      {(["mirror", "mirror-copy", "ongrid"] as const).map((id) => { const c = commands.find((x) => x.id === id)!; return <button key={id} type="button" data-do={id} className={`pro-b pro-line ${id === "ongrid" ? "col-span-2" : ""}`} title={c.keys} disabled={c.off} onClick={c.run}>{id !== "ongrid" && <Icon name="mirror" />}{t(c.label)}</button>; })}
    </div>
  );
  const repeat = (
    <Section title={t({ en: "Repeat", ar: "تكرار متتابع" })}>
      <Count label={t({ en: "Copies", ar: "عدد النسخ" })} value={rep.n} min={1} max={20} onChange={(n) => setRep({ ...rep, n })} />
      <Choice label={t({ en: "Direction", ar: "الاتجاه" })} value={rep.axis} of={AXES.map(([v, l]) => [v, t(l)])} onChange={(axis) => setRep({ ...rep, axis })} />
      <Length label={t({ en: "Space between", ar: "المسافة بينها" })} value={rep.gap} min={0} max={5000} onChange={(gap) => setRep({ ...rep, gap: gap as number })} />
      <button type="button" className="pro-b pro-line" onClick={() => act.repeat(rep.n, +rep.axis as 0 | 1 | 2, rep.gap)}>{t({ en: "Add copies", ar: "أضف النسخ" })}</button>
    </Section>
  );

  /* Nothing chosen: the project as a whole */
  if (!sel.length) {
    const rows = cutList(items), boards = rows.reduce((n, r) => n + r.qty, 0), kg = rows.reduce((n, r) => n + r.kg * r.qty, 0);
    return (
      <>
        <Section title={t({ en: "Project", ar: "المشروع" })}>
          <Choice label={t({ en: "Units", ar: "الوحدة" })} value={unit} of={units.map((u) => [u, t(unitName[u])])} onChange={onUnit} />
          <Choice label={t({ en: "Snap to every", ar: "التقريب إلى" })} value={`${step}`} of={[1, 5, 10, 50].map((n) => [`${n}`, say(n)])} onChange={(v) => onStep(+v)} />
        </Section>
        <Section title={t({ en: "In this project", ar: "محتويات المشروع" })}>
          {([[{ en: "Pieces", ar: "القطع" }, items.length], ...(pro ? [[{ en: "Boards", ar: "الألواح" }, boards] as const] : []), [{ en: "Estimated weight", ar: "الوزن التقريبي" }, `${kg.toFixed(0)} ${t({ en: "kg", ar: "كجم" })}`]] as const).map(([l, v]) => <p key={l.en} className="flex justify-between"><span className="text-(--dim)">{t(l)}</span><span className="tabular-nums">{v}</span></p>)}
        </Section>
        <p className="px-4 py-4 text-(--dim)">{t({ en: "Click a piece to change it. Click it again to pick a single board.", ar: "انقر على قطعة لتعديلها، وانقر مرة أخرى لاختيار لوح واحد منها." })}</p>
      </>
    );
  }

  /* Several things chosen */
  if (!one) {
    const hit = clashes(sel).length;
    return (
      <>
        <States sel={sel} onFlag={onFlag} />
        <Section title={t({ en: `${sel.length} chosen`, ar: `${sel.length} مختارة` })}>
          {([["0", { en: "Left to right", ar: "يمين ويسار" }, [["min", { en: "Left", ar: "يسار" }], ["mid", { en: "Middle", ar: "وسط" }], ["max", { en: "Right", ar: "يمين" }]]], ["2", { en: "Depth", ar: "العمق" }, [["min", { en: "Back", ar: "خلف" }], ["mid", { en: "Middle", ar: "وسط" }], ["max", { en: "Front", ar: "أمام" }]]], ["1", { en: "Height", ar: "الارتفاع" }, [["min", { en: "Bottom", ar: "أسفل" }], ["mid", { en: "Middle", ar: "وسط" }], ["max", { en: "Top", ar: "أعلى" }]]]] as const).map(([axis, l, to]) => (
            <div key={axis} role="group" aria-label={t({ en: `Line up: ${l.en}`, ar: `محاذاة: ${l.ar}` })} className="grid grid-cols-3 gap-1">{to.map(([v, x]) => <button key={v} type="button" className="pro-b pro-line" onClick={() => change((all) => align(all, ids, +axis as 0 | 1 | 2, v))}>{t(x)}</button>)}</div>
          ))}
          <div className="mt-1 grid gap-1">{["group", "ungroup", "even-x", "even-z", "even-y", "mirror-deep", "wear", "swapmat"].map((id) => commands.find((c) => c.id === id)!).filter((c) => !c.off).map((c) => <button key={c.id} type="button" data-do={c.id} className="pro-b pro-line" title={c.keys} onClick={c.run}>{t(c.label)}</button>)}</div>
          {hit > 0 && <p className="text-(--alert)">{t({ en: "Some of these take up the same space.", ar: "بعضها يشغل المساحة نفسها." })}</p>}
        </Section>
        <RowTool ids={ids} onEdit={change} />{repeat}{actions}
      </>
    );
  }

  const off = !!one.locked, made = make(one);
  const nameField = <Entry label={t(W.name)} text={one.name} disabled={off} read={(s) => { if (!s.trim()) return t({ en: "Type a name.", ar: "اكتب اسمًا." }); edit({ ...one, name: s.trim().slice(0, 120) }); }} />;

  const noteField = pro && <Section title={t({ en: "Note for the workshop", ar: "ملاحظة للورشة" })}>
    <textarea key={one.note ?? ""} dir="auto" rows={2} maxLength={400} disabled={off} aria-label={t({ en: "Note for the workshop", ar: "ملاحظة للورشة" })} className="pro-in !h-auto py-1.5" defaultValue={one.note} onBlur={(e) => { const note = e.target.value.trim() || undefined; if (note !== one.note) edit({ ...one, note }); }} />
    <p className="text-[13px] text-(--dim)">{t({ en: "Printed on the workshop papers only. It never goes on a customer’s paper or in a shared link.", ar: "تُطبع على أوراق الورشة فقط، ولا تظهر في أوراق العميل أو في رابط المشاركة." })}</p>
  </Section>;

  /* One board inside a piece */
  const board = one.kind === "piece" && part ? made.parts.find((p) => p.key === part) : null;
  if (one.kind === "piece" && board) {
    const own = one.own[board.key] ?? {}, set = (o: typeof own, tag?: string) => edit({ ...one, own: { ...one.own, [board.key]: { ...own, ...o } } }, tag);
    const flat = [0, 1, 2].filter((a) => a !== board.grain).sort((a, b) => board.size[b] - board.size[a]), kindOf = material(board.look.m).kind, f = frameOf(board), band: Side[] = own.band ?? board.band ?? [], ax = "xyz", sides = ([["L1", `${ax[f.across]}-`, f.l], ["L2", `${ax[f.across]}+`, f.l], ["S1", `${ax[f.grain]}-`, f.w], ["S2", `${ax[f.grain]}+`, f.w]] as [Edge, Side, number][]);
    return (
      <>
        <Section title={t(board.name)} aside={<button type="button" className="cursor-pointer underline underline-offset-4" onClick={act.pickWhole}>{one.name}</button>}>
          {([[{ en: "Length, with the grain", ar: "الطول مع الألياف" }, board.size[board.grain]], [W.w, board.size[flat[0]]], [{ en: "Thickness", ar: "السُمك" }, board.size[flat[1]]]] as const).map(([l, v]) => <p key={l.en} className="flex justify-between"><span className="text-(--dim)">{t(l)}</span><span className="tabular-nums">{say(v)}</span></p>)}
          <p className="text-(--dim)">{t(!pro ? { en: "Its size follows the piece.", ar: "مقاسه يتبع القطعة." } : { en: "Its size follows the piece. To change it freely, break the piece into boards.", ar: "مقاسه يتبع القطعة. لتغييره بحرية، فك القطعة إلى ألواح." })}</p>
        </Section>
        <Section title={t(W.one)}>
          <Look1 title={t(roles[board.role])} look={board.look} disabled={off} onChange={(look, tag) => set({ look }, tag)} onReset={own.look ? () => set({ look: undefined }) : undefined} />
          {board.shape === "box" && <button type="button" className="pro-b pro-line" disabled={off} onClick={() => set({ grain: flat[0] as 0 | 1 | 2 })}><Icon name="rotate" />{t({ en: "Turn the grain", ar: "اقلب اتجاه الألياف" })}</button>}
          <Check label={t({ en: "Leave this board out", ar: "استبعد هذا اللوح" })} value={!!own.hidden} disabled={off} onChange={(hidden) => set({ hidden })} />
        </Section>
        {pro && !board.fixed && !board.decor && <Section title={t({ en: "For the workshop", ar: "للورشة" })} aside={own.band ? <button type="button" className="cursor-pointer underline underline-offset-4" onClick={() => set({ band: undefined })}>{t({ en: "Usual banding", ar: "الشريط المعتاد" })}</button> : undefined}>
          {kindOf === "sheet" && board.look.f !== "paint" ? <fieldset className="grid grid-cols-2 gap-x-3"><legend className="mb-1 flex items-center text-(--dim)"><EdgeMark edges={sides.filter(([, s]) => band.includes(s)).map(([e]) => e)} />{t({ en: "Edges with banding", ar: "الحواف ذات الشريط" })}</legend>{sides.map(([e, s, v]) => <Check key={e} label={`${t(edgeName[e])}, ${say(v)}`} value={band.includes(s)} disabled={off} onChange={(on) => set({ band: on ? [...band, s] : band.filter((x) => x !== s) })} />)}</fieldset> : kindOf === "sheet" && <p className="text-(--dim)">{t({ en: "Painted boards get no banding.", ar: "الألواح المدهونة بلا شريط حافة." })}</p>}
          {kindOf === "sheet" && material(board.look.m).grain && <Check label={t({ en: "May be turned on the sheet, against the grain", ar: "يمكن لفه على اللوح عكس الألياف" })} value={!!own.turn} disabled={off} onChange={(on) => set({ turn: on || undefined })} />}
          <Entry label={t({ en: "Note for the cut list", ar: "ملاحظة لقائمة القطع" })} text={own.note ?? ""} disabled={off} read={(v) => set({ note: v.trim().slice(0, 120) || undefined })} />
        </Section>}
      </>
    );
  }

  const place = (keys: (0 | 1 | 2)[]) => (
    <Section title={t(W.place)}>
      {([[0, W.x], [2, W.z]] as const).map(([a, l]) => <Length key={a} label={t(l)} value={one.pos[a]} disabled={off} onChange={(v) => { const pos = [...one.pos] as V3; pos[a] = v as number; edit({ ...one, pos }, `p${a}`); }} />)}
      <Length label={t(W.y)} value={worldBox(one).min[1]} disabled={off} onChange={(v) => { const pos = [...one.pos] as V3; pos[1] += (v as number) - worldBox(one).min[1]; edit({ ...one, pos }, "p1"); }} />
      {keys.map((a) => <Num key={a} label={keys.length === 1 ? t(W.turn) : `${t(W.turn)} ${"xyz"[a]}`} suffix="°" value={one.rot[a]} min={-360} max={360} step={a === 1 ? 15 : 5} disabled={off} onChange={(v) => { const rot = [...one.rot] as V3; rot[a] = v; edit({ ...one, rot }, `r${a}`); }} />)}
    </Section>
  );
  const states = <States sel={sel} onFlag={onFlag} />, many = <HowMany it={one} items={items} room={!!room} onCount={onCount} />, wall = room && (one.kind === "board" || !["top", "ceiling"].includes(template(one.tpl)!.on ?? "")) && <OnWall it={one} room={room} onEdit={edit} />;
  const lockNote = off && <p className="flex items-center gap-2 border-b border-(--line) px-4 py-3 text-(--dim)"><Icon name="lock" />{t(W.locked)}</p>;

  /* A loose board */
  if (one.kind === "board") {
    const b = one as Board, set = (o: Partial<Board>, tag?: string) => edit({ ...b, ...o }, tag), round = b.shape === "cyl", ax = b.axis ?? 1;
    const resizeTo = (a: number, v: number) => { const size = [...b.size] as V3; size[a] = v; if (round && a !== ax) for (const k of [0, 1, 2]) if (k !== ax) size[k] = v; set({ size }, `s${a}`); };
    return (
      <>
        {states}{lockNote}
        <Section title={t(round ? { en: "Round bar", ar: "عمود دائري" } : { en: "Board", ar: "لوح" })}>
          {nameField}
          {(round ? [ax, (ax + 1) % 3] : [0, 1, 2]).map((a, i) => <Length key={a} label={round ? t(i ? { en: "Diameter", ar: "القطر" } : { en: "Length", ar: "الطول" }) : t([W.w, W.h, W.d][a])} value={b.size[a]} min={3} max={6000} disabled={off} onChange={(v) => resizeTo(a, v as number)} onHot={(on) => onHot(on ? a : null)} />)}
        </Section>
        <Section title={t(W.one)}>
          <Look1 title={t(W.one)} look={b.look} disabled={off} onChange={(look, tag) => set({ look }, tag)} />
          {!round && <Choice label={t({ en: "Grain runs along", ar: "الألياف باتجاه" })} value={`${b.grain}`} of={[["0", t(W.w)], ["1", t(W.h)], ["2", t(W.d)]]} disabled={off} onChange={(v) => set({ grain: +v as 0 | 1 | 2 })} />}
          {!round && material(b.look.m).kind === "sheet" && <Bands b={b} off={off} onChange={(band) => set({ band })} />}
        </Section>
        {place([0, 1, 2])}{wall}{many}
        {!round && <SawBox b={b} off={off} onCut={(two) => props.add(two, [b.id])} />}
        {noteField}{repeat}{actions}
      </>
    );
  }

  /* A piece built from a template */
  const it = one as Piece, tpl = template(it.tpl)!, { p, bad } = resolve(tpl, it.raw), defs = defsOf(tpl), counts = defs.filter((d) => d.type === "int").map((d) => d.key);
  const vars = Object.fromEntries(defs.filter((d) => d.type === "len" || d.type === "int").map((d) => [d.key, p[d.key] as number]));
  const set = (key: string, v: number | string | boolean | Formula) => edit({ ...it, raw: { ...it.raw, [key]: v } }, key);
  const field = (d: Def) => {
    if (d.when && !d.when(p)) return null;
    const label = t(d.label), hot = ({ w: 0, h: 1, d: 2 } as Record<string, number>)[d.key], raw = it.raw[d.key];
    if (d.type === "bool") { const other = !!it.flip && d.key === "left"; return <Check key={d.key} label={label} value={p[d.key] !== other} disabled={off} onChange={(v) => set(d.key, v !== other)} />; }
    // A mirrored piece shows its left where its plan says right
    const seen = (v: string) => (it.flip && d.type === "pick" ? ({ left: "right", right: "left" } as Record<string, string>)[v] ?? v : v);
    if (d.type === "pick") return <Choice key={d.key} label={label} value={p[d.key] as string} of={d.of.map(([v, l]) => [v, t(d.of.find(([x]) => x === seen(v))?.[1] ?? l)])} disabled={off} onChange={(v) => set(d.key, v)} />;
    if (d.type === "int") return <Count key={d.key} label={label} value={p[d.key]} min={d.min} max={d.max} disabled={off} onChange={(v) => set(d.key, v)} />;
    return (
      <div key={d.key}>
        <Length label={label} tag={pro ? d.key : undefined} value={p[d.key]} min={d.min} max={d.max} link={typeof raw === "object" ? raw : undefined} vars={pro ? Object.fromEntries(Object.entries(vars).filter(([k]) => k !== d.key)) : undefined} counts={counts} disabled={off} onChange={(v) => set(d.key, v)} onHot={hot === undefined ? undefined : (on) => onHot(on ? hot : null)} />
        {bad.includes(d.key) && <p className="mt-1 text-[13px] text-(--alert)">{t({ en: "This link cannot be worked out, so the standard size is used.", ar: "تعذر حساب هذا الربط، لذلك استُخدم المقاس الأساسي." })}</p>}
      </div>
    );
  };
  const used = [...new Set(made.parts.filter((x) => !x.fixed).map((x) => x.role))], names = nameOf, extra = defs.filter((d) => pro && d.part === "more" && (!d.when || d.when(p)));
  return (
    <>
      {states}{lockNote}{top}
      {made.issues.length > 0 && <ul className="grid gap-2 border-b border-(--line) px-4 py-3">{made.issues.map((i) => <li key={i.text.en} className={i.level === "stop" ? "text-(--alert)" : "text-(--dim)"}>{t(i.text)}</li>)}</ul>}
      <Section title={t(W.size)}>{nameField}{defs.filter((d) => ["w", "h", "d"].includes(d.key)).map(field)}</Section>
      {defs.some((d) => !["w", "h", "d"].includes(d.key) && !d.part && (!d.when || d.when(p))) && <Section title={t(tpl.prop ? { en: "Details", ar: "التفاصيل" } : { en: "Construction", ar: "التكوين" })}>
        {defs.filter((d) => !["w", "h", "d"].includes(d.key) && !d.part).map(field)}
        {extra.length > 0 && <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className="flex min-h-8 cursor-pointer items-center justify-between text-start">{t({ en: "Thicknesses and details", ar: "السُمك والتفاصيل" })}<Icon name="down" className={more ? "rotate-180" : ""} /></button>}
        {more && extra.map(field)}
        {pro && <p className="text-[13px] text-(--dim)">{t({ en: "Sizes accept sums and links: 2400/3, or w/2 to follow the width.", ar: "المقاسات تقبل العمليات والربط: 2400/3 أو w/2 لتتبع العرض." })}</p>}
      </Section>}
      {defs.some((d) => d.part === "bays") && <Section title={t({ en: "Inside each bay", ar: "داخل كل قسم" })}>{defs.filter((d) => d.part === "bays").map(field)}{(p.cols as number) > 1 && <p className="text-[13px] text-(--dim)">{t({ en: "A width of 0 shares the space that is left.", ar: "العرض 0 يعني اقتسام المساحة المتبقية." })}</p>}</Section>}
      {defs.some((d) => d.part === "light" && (!d.when || d.when(p))) && <Section title={t({ en: "Lighting", ar: "الإضاءة" })}>{defs.filter((d) => d.part === "light").map(field)}</Section>}
      {used.length > 0 && <Section title={t(W.mat)}>
        {used.map((r: Role) => { const own = it.looks[r], linked = !own && ["top", "front", "leg"].includes(r) && used.includes("body"); return (
          <Look1 key={r} title={t(roles[r])} look={lookOf(it.looks, r)} from={linked ? `${t({ en: "Same as the body", ar: "مثل الهيكل" })}` : names(lookOf(it.looks, r))} only={ROLE_KINDS[r]} disabled={off}
            onChange={(l, tag) => edit({ ...it, looks: { ...it.looks, [r]: l } }, tag && tag + r)} onReset={own && ["top", "front", "leg"].includes(r) ? () => { const looks = { ...it.looks }; delete looks[r]; edit({ ...it, looks }); } : undefined} />
        ); })}
        {!tpl.prop && <><button type="button" className="pro-b pro-line" onClick={onCompare}>{t({ en: "Compare it in other woods", ar: "قارنها بأخشاب أخرى" })}</button>{items.some((i) => i.id !== it.id && i.kind === "piece" && !template(i.tpl)!.prop) && <button type="button" className="pro-b pro-line" onClick={onMatch}>{t({ en: "Use these materials on every piece", ar: "استخدم هذه الخامات في كل القطع" })}</button>}</>}
      </Section>}
      {place([1])}{wall}{many}
      {!tpl.prop && noteField}{sizeOf(it).every((v) => v > 0) && repeat}{actions}
    </>
  );
}

const EDGES: [Side, { en: string; ar: string }][] = [["x-", { en: "Left", ar: "يسار" }], ["x+", { en: "Right", ar: "يمين" }], ["y-", { en: "Bottom", ar: "أسفل" }], ["y+", { en: "Top", ar: "أعلى" }], ["z-", { en: "Back", ar: "خلف" }], ["z+", { en: "Front", ar: "أمام" }]];
function Bands({ b, off, onChange }: { b: Board; off: boolean; onChange: (s: Side[]) => void }) {
  const t = useT(), thin = b.size.indexOf(Math.min(...b.size));
  return <fieldset disabled={off}><legend className="mb-1 text-(--dim)">{t({ en: "Edge banding", ar: "شريط الحافة" })}</legend><div className="grid grid-cols-2 gap-x-4">{EDGES.filter(([s]) => "xyz".indexOf(s[0]) !== thin).map(([s, l]) => <Check key={s} label={t(l)} value={b.band.includes(s)} onChange={(on) => onChange(on ? [...b.band, s] : b.band.filter((x) => x !== s))} />)}</div></fieldset>;
}
function SawBox({ b, off, onCut }: { b: Board; off: boolean; onCut: (two: Item[]) => void }) {
  const t = useT(), [axis, setAxis] = useState("0"), [at, setAt] = useState<number | null>(null), a = +axis as 0 | 1 | 2, where = at ?? Math.round(b.size[a] / 2);
  const two = saw(b, a, where, (n) => `${b.name} ${"ab"[n - 1]}`);
  return (
    <Section title={t({ en: "Saw in two", ar: "قص إلى جزأين" })}>
      <Choice label={t({ en: "Across the", ar: "عبر" })} value={axis} of={[["0", t(W.w)], ["1", t(W.h)], ["2", t(W.d)]]} onChange={(v) => { setAxis(v); setAt(null); }} disabled={off} />
      <Length label={t({ en: "First part", ar: "الجزء الأول" })} value={where} min={3} max={b.size[a]} onChange={(v) => setAt(v as number)} disabled={off} />
      <button type="button" className="pro-b pro-line" disabled={off || !two} onClick={() => two && onCut(two)}>{t({ en: "Cut (3 mm saw)", ar: "قص (منشار 3 مم)" })}</button>
    </Section>
  );
}
