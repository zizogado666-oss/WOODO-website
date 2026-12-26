"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import type { L } from "@/lib/i18n";
import Modal from "../Modal";
import { fovOf, mmOf } from "./camera";
import { Choice, Icon, IconButton, Menu, MenuItem, unitName, Swatch, useLook, useSay, useT, type IconName } from "./bits";
import { Head, type Command } from "./Dialogs";
import { lookOf, template } from "./furniture";
import { GuidePick, SIZES, type Guide } from "./Guides";
import LookPicker from "./LookPicker";
import { roles, type Role } from "./kit";
import { ROLE_KINDS } from "./Properties";
import { allMaterials, material, type Look } from "./materials";
import { make, type Item, type Piece, type Seen } from "./project";
import { bounds, type Room } from "./room";
import type { Quality, Stage, Tool, ViewName } from "./stage";
import type { Mode } from "./store";
import { units, type Unit } from "./units";
import { shows, type Show } from "./modes";
import type { Cut_ } from "./section";
import { shots } from "./views";

export const TOOLS: [Tool, L, string, IconName][] = [["select", { en: "Select and drag", ar: "اختيار وسحب" }, "V", "select"], ["move", { en: "Move", ar: "تحريك" }, "W", "move"], ["rotate", { en: "Rotate", ar: "تدوير القطعة" }, "E", "rotate"], ["size", { en: "Resize", ar: "تغيير المقاس" }, "R", "size"], ["measure", { en: "Measure", ar: "قياس" }, "M", "measure"]];
/** The sign beside a command in the menus. */
export const ICON_OF: Record<string, IconName> = { group: "box", ungroup: "swap", style: "copy", wear: "theme", swapmat: "theme", turn: "turn", mirror: "mirror", "mirror-copy": "mirror", "mirror-deep": "mirror", dup: "copy", copy: "copy", del: "bin", hide: "hidden", lock: "lock", swap: "swap", rename: "tune", ajar: "door", fit: "fit", alone: "alone", fix: "fit", break: "box", ongrid: "snap", flat: "room", room: "room", grid: "grid", snap: "snap", dims: "dims", cost: "cost", all: "select", show: "eye", "open-edit": "tune", "open-swing": "door", "open-del": "bin", "wall-edit": "tune", "lamp-edit": "sun", "lamp-del": "bin" };
export const opens = (it: Item) => it.kind === "piece" && make(it).parts.some((p) => p.swing || p.slide);

/** Four ways to set out the same screen for the same design. */
export const MODES: { id: Mode; label: L; about: L; icon: IconName }[] = [
  { id: "quick", label: { en: "Quick furniture", ar: "أثاث سريع" }, about: { en: "Pick a piece and change its size and materials", ar: "اختر قطعة وغيّر مقاسها وخاماتها" }, icon: "plus" },
  { id: "design", label: { en: "Designer", ar: "مصمم" }, about: { en: "Every option, sums in sizes, single boards", ar: "كل الخيارات والعمليات في المقاسات والألواح المفردة" }, icon: "tune" },
  { id: "room", label: { en: "Rooms", ar: "الغرف" }, about: { en: "Walls, doors, light and layout first", ar: "الحوائط والأبواب والإضاءة والتوزيع أولًا" }, icon: "room" },
  { id: "make", label: { en: "Workshop", ar: "الورشة" }, about: { en: "Cut list, sheets, hardware, cost and checks", ar: "قائمة القطع والألواح والإكسسوارات والتكلفة والمراجعة" }, icon: "table" },
];
/** What is chosen, how big it is, and how the pointer behaves. */
export function StatusBar({ items, sel, room, sizes, unit, onUnit, snap, step, onSnap, pace }: { items: Item[]; sel: Item[]; room: Room | null; sizes: [number, number, number] | null; unit: Unit; onUnit: (u: Unit) => void; snap: boolean; step: number; onSnap: () => void; pace: { fps: number; mode: string } | null }) {
  const t = useT(), say = useSay(), b = room && bounds(room.pts), size = sizes?.map((v) => say(v)).join(" × "), n = items.filter((i) => !i.hidden).length, kept = sel.length > 1 && !!sel[0].group && sel.every((i) => i.group === sel[0].group);
  return (
    <div data-status role="group" aria-label={t({ en: "Status", ar: "الحالة" })} className="flex h-8 flex-none items-center gap-5 border-t border-(--line) bg-(--panel) px-3 text-[13px] whitespace-nowrap text-(--dim) tabular-nums">
      <span className="min-w-0 truncate text-(--text)">{sel.length === 1 ? `${sel[0].name}: ${size}` : sel.length ? t({ en: `${sel.length} chosen${kept ? ", kept together" : ""}: ${size}`, ar: `${sel.length} مختارة${kept ? "، مجمّعة" : ""}: ${size}` }) : t({ en: "Nothing chosen", ar: "لا شيء مختار" })}</span>
      <span>{t({ en: `${n} ${n === 1 ? "piece" : "pieces"}`, ar: `${n} قطعة` })}</span>
      {b && <span>{t({ en: `Room ${say(b.x1 - b.x0)} × ${say(b.z1 - b.z0)}`, ar: `الغرفة ${say(b.x1 - b.x0)} × ${say(b.z1 - b.z0)}` })}</span>}
      <span className="flex-1" />
      {pace && pace.fps > 0 && <span>{t({ en: `${pace.fps} frames a second`, ar: `${pace.fps} إطار في الثانية` })}</span>}
      <button type="button" aria-pressed={snap} onClick={onSnap} className="h-7 cursor-pointer px-1.5 hover:text-(--text) aria-pressed:text-(--text)">{snap ? t({ en: `Snaps to ${say(step)}`, ar: `يلتقط كل ${say(step)}` }) : t({ en: "Snapping is off", ar: "الالتقاط متوقف" })}</button>
      <label className="flex items-center gap-1.5"><span className="sr-only">{t({ en: "Units", ar: "الوحدة" })}</span><select className="h-7 cursor-pointer bg-transparent text-(--text)" value={unit} onChange={(e) => onUnit(e.target.value as Unit)}>{units.map((u) => <option key={u} value={u}>{t(unitName[u])}</option>)}</select></label>
    </div>
  );
}

/** What can be done with the chosen piece, beside the piece itself. */
export function PieceBar({ one, many, room, ajar, act, more }: { more: Command[]; one: Item | null; many: boolean; room: boolean; ajar: boolean; act: Record<"edit" | "turn" | "open" | "fit" | "looks" | "duplicate" | "replace" | "lock" | "hide" | "remove" | "focus", () => void> }) {
  const t = useT(), off = !!one?.locked;
  return (
    <div className="flex items-center" role="toolbar" aria-label={t({ en: "Chosen piece", ar: "القطعة المختارة" })}>
      {one && <span className="max-w-[150px] truncate ps-3 pe-1 font-medium max-[700px]:hidden">{one.name}</span>}
      <IconButton icon="tune" label={t({ en: "Edit size and materials", ar: "عدّل المقاس والخامات" })} onClick={act.edit} className="min-[1000px]:!hidden" />
      {one && <IconButton icon="turn" label={t({ en: "Turn a quarter", ar: "أدر ربع دورة" })} disabled={off} onClick={act.turn} />}
      {one && opens(one) && <IconButton icon="door" label={ajar ? t({ en: "Close its doors and drawers", ar: "أغلق الأبواب والأدراج" }) : t({ en: "Open its doors and drawers", ar: "افتح الأبواب والأدراج" })} on={ajar} onClick={act.open} />}
      {one && room && one.kind === "piece" && template(one.tpl)!.on === undefined && <IconButton icon="stretch" label={t({ en: "Fit to the wall", ar: "ملاءمة عرض الحائط" })} disabled={off} onClick={act.fit} />}
      <IconButton icon="copy" label={t({ en: "Duplicate", ar: "تكرار" })} keys="Ctrl+D" onClick={act.duplicate} />
      {one?.kind === "piece" && <IconButton icon="swap" label={t({ en: "Replace with another model", ar: "استبدلها بموديل آخر" })} disabled={off} onClick={act.replace} />}
      <IconButton icon="bin" label={t({ en: "Delete", ar: "حذف" })} keys="Delete" disabled={off} onClick={act.remove} />
      <Menu label={t({ en: "More", ar: "المزيد" })} icon="more">{(close) => { const go = (f: () => void) => () => { close(); f(); }; return <>
        <MenuItem icon="fit" keys="F" onClick={go(act.focus)}>{t({ en: "Look at it closely", ar: "انظر إليها عن قرب" })}</MenuItem>
        {more.map((c) => <MenuItem key={c.id} icon={ICON_OF[c.id]} keys={c.keys} onClick={go(c.run)}>{t(c.label)}</MenuItem>)}
        {one && !many && one.kind === "piece" && !template(one.tpl)!.prop && <MenuItem icon="box" onClick={go(act.looks)}>{t({ en: "Compare it in other woods", ar: "قارنها بأخشاب أخرى" })}</MenuItem>}
        <MenuItem icon={off ? "unlock" : "lock"} keys="L" onClick={go(act.lock)}>{off ? t({ en: "Unlock", ar: "افتح القفل" }) : t({ en: "Lock in place", ar: "ثبّت مكانها" })}</MenuItem>
        <MenuItem icon="hidden" keys="H" onClick={go(act.hide)}>{t({ en: "Hide", ar: "إخفاء" })}</MenuItem></>; }}</Menu>
    </div>
  );
}

export type ViewSet = { ortho: boolean; apart: number; alone: boolean; grid: boolean; dims: boolean; snap: boolean; upright: boolean; fov: number; cut: Cut_ | null; guide: Guide; shape: string; clean: boolean };
type Flip = Exclude<keyof ViewSet, "apart" | "fov" | "cut" | "guide" | "shape" | "clean">;
/** The ways the design can be drawn. */
export function DrawMenu({ show, onShow }: { show: Show; onShow: (s: Show) => void }) {
  const t = useT(), now = shows.find((s) => s.id === show)!;
  return <Menu up label={t({ en: `Drawn as: ${now.label.en}`, ar: `طريقة العرض: ${now.label.ar}` })} icon="theme" text={t(now.label)}>{(close) => shows.map((s) => <MenuItem key={s.id} data-show={s.id} aria-pressed={s.id === show} onClick={() => { close(); onShow(s.id); }}><span className="block">{t(s.label)}</span><span className="block text-[12px] text-(--dim)">{t(s.about)}</span></MenuItem>)}</Menu>;
}
/** Focal length on a full-frame camera, from the height of the view in degrees, and back. */
const SIDES: [ViewName, L][] = [["iso", { en: "From the corner", ar: "من الركن" }], ["isometric", { en: "Isometric", ar: "أيزومتري" }], ["top", { en: "From above", ar: "من أعلى" }], ["front", { en: "Front", ar: "أمامي" }], ["right", { en: "Right side", ar: "الجانب الأيمن" }], ["left", { en: "Left side", ar: "الجانب الأيسر" }], ["back", { en: "Back", ar: "خلفي" }]];
const Q: [Quality, L][] = [["auto", { en: "Automatic", ar: "تلقائي" }], ["performance", { en: "Fast Preview", ar: "معاينة سريعة" }], ["balanced", { en: "Balanced", ar: "متوازنة" }], ["studio", { en: "High Quality", ar: "جودة عالية" }], ["cinematic", { en: "Photorealistic", ar: "واقعية كالصور" }]];
export { Q as QUALITY };
type CameraProps = { stage: RefObject<Stage | null>; items: Item[]; room: Room | null; view: ViewSet; onFlip: (k: Flip) => void; onLens: (fov: number) => void; /** Clean: nothing but the furniture. Technical: with grid, measurements and view cube. */ onClean: (on: boolean) => void; onCut: (c: Cut_ | null) => void; onGuide: (x: { guide?: Guide; shape?: string }) => void; seen: Seen[]; onSeen: (s: Seen[]) => void; quality: Quality; onQuality: (q: Quality) => void; pace: { fps: number; mode: string } | null };
export function CameraMenu({ stage, items, room, view, onFlip, onLens, onClean, onCut, onGuide, seen, onSeen, quality, onQuality, pace }: CameraProps) {
  const t = useT(), flips: [Flip, L, IconName, string][] = [["dims", { en: "Measurements", ar: "المقاسات" }, "dims", "D"], ["snap", { en: "Snap into place", ar: "الالتقاط التلقائي" }, "snap", "S"], ["ortho", { en: "Flat drawing view", ar: "منظر مسطح" }, "persp", "P"], ["upright", { en: "Keep walls upright", ar: "حافظ على استقامة الحوائط" }, "door", "U"], ["alone", { en: "Show only the choice", ar: "عرض المختار وحده" }, "alone", "I"], ...(room ? [] : [["grid", { en: "Floor grid", ar: "شبكة الأرضية" }, "grid", "G"] as [Flip, L, IconName, string]])];
const named = Q.find(([q]) => q === pace?.mode)?.[1];
  return (
    <Menu up label={t({ en: "Camera and view", ar: "الكاميرا والعرض" })} icon="eye" text={t({ en: "View", ar: "المنظر" })}>{(close) => <>
      <div role="group" aria-label={t({ en: "How much to show", ar: "مقدار ما يظهر" })} className="grid grid-cols-2 gap-1.5 px-3 pb-2">{([[true, { en: "Clean", ar: "نظيف" }], [false, { en: "Technical", ar: "فني" }]] as [boolean, L][]).map(([v, l]) => <button key={l.en} type="button" data-clean={v} aria-pressed={!!view.clean === v} className="pro-b pro-line" onClick={() => onClean(v)}>{t(l)}</button>)}</div>
      {room && shots(items, room).map((s) => <MenuItem key={s.id} data-shot={s.id} onClick={() => { close(); stage.current?.look(s.at, s.to, s.fov, 1100); }}>{t(s.label)}</MenuItem>)}
      {room && <hr className="my-1.5 border-(--line)" />}
      <div className="grid grid-cols-2">{SIDES.map(([v, l]) => <MenuItem key={v} data-view={v} onClick={() => { close(); const go = () => stage.current?.view(v); if (v !== "isometric" || view.ortho) return go(); onFlip("ortho"); requestAnimationFrame(() => requestAnimationFrame(go)); }}>{t(l)}</MenuItem>)}</div>
      <hr className="my-1.5 border-(--line)" />
      {seen.map((s, i) => <div key={i} className="flex"><MenuItem onClick={() => { close(); stage.current?.look(s.at, s.to, s.fov, 1100); }}>{s.name}</MenuItem><IconButton icon="bin" label={t({ en: `Remove ${s.name}`, ar: `احذف ${s.name}` })} onClick={() => onSeen(seen.filter((_, j) => j !== i))} /></div>)}
      <MenuItem icon="plus" onClick={() => { const w = stage.current?.where(); if (w) onSeen([...seen, { ...w, name: t({ en: `My view ${seen.length + 1}`, ar: `منظري ${seen.length + 1}` }) }]); }}>{t({ en: "Keep this view", ar: "احفظ هذا المنظر" })}</MenuItem>
      <hr className="my-1.5 border-(--line)" />
      {flips.map(([k, l, icon, key]) => <MenuItem key={k} icon={icon} keys={key} aria-pressed={!!view[k]} onClick={() => onFlip(k)}>{t(l)}</MenuItem>)}
      <hr className="my-1.5 border-(--line)" />
      <label className="grid gap-0.5 px-3 py-1"><span className="flex justify-between"><span>{t({ en: "Lens", ar: "العدسة" })}</span><span className="tabular-nums text-(--dim)">{t({ en: `${mmOf(view.fov)} mm`, ar: `${mmOf(view.fov)} مم` })}</span></span><input type="range" min={18} max={100} step={1} value={mmOf(view.fov)} onChange={(e) => onLens(fovOf(+e.target.value))} className="w-full accent-(--go)" /></label>
      <div className="grid gap-1 px-3 py-1"><label className="flex items-center justify-between gap-3">{t({ en: "Cut open", ar: "قص للداخل" })}<select data-cut className="pro-in !w-auto" value={view.cut?.axis ?? ""} onChange={(e) => { if (e.target.value === "") return onCut(null); const axis = +e.target.value as 0 | 1 | 2; if (room) stage.current?.view(axis === 1 ? "top" : "iso", true); const w = stage.current?.where(); onCut({ axis, at: axis === 1 ? 0.45 : 0.5, flip: !!w && w.at[axis] < w.to[axis] }); /* the near half goes, so the inside shows */ }}>{([["", { en: "No", ar: "لا" }], ["0", { en: "From the side", ar: "من الجانب" }], ["1", { en: "From above", ar: "من أعلى" }], ["2", { en: "From the front", ar: "من الأمام" }]] as [string, L][]).map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}</select></label>
        {view.cut && <><input type="range" aria-label={t({ en: "Where to cut", ar: "مكان القص" })} min={0.01} max={0.99} step={0.01} value={view.cut.at} onChange={(e) => onCut({ ...view.cut!, at: +e.target.value })} className="w-full accent-(--go)" /><button type="button" className="pro-b pro-line" onClick={() => onCut({ ...view.cut!, flip: !view.cut!.flip })}>{t({ en: "Show the other half", ar: "اعرض النصف الآخر" })}</button></>}</div>
      <div className="grid gap-1 px-3 py-1"><GuidePick value={view.guide} onChange={(guide) => onGuide({ guide })} />{view.guide && <Choice label={t({ en: "Picture size", ar: "مقاس الصورة" })} value={view.shape} of={SIZES.map(([v, l]) => [v, t(l)])} onChange={(shape) => onGuide({ shape })} />}</div>
      <label className="flex items-center justify-between gap-3 px-3 py-1">{t({ en: "Picture quality", ar: "جودة الصورة" })}<select data-quality className="pro-in !w-auto" value={quality} onChange={(e) => onQuality(e.target.value as Quality)}>{Q.map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}</select></label>
      {pace && pace.fps > 0 && <p className="px-3 py-1 text-[12px] text-(--dim)">{t({ en: `${pace.fps} frames a second${named ? `, ${named.en.toLowerCase()} quality` : ""}`, ar: `${pace.fps} إطار في الثانية` })}</p>}
    </>}</Menu>
  );
}

/** On-screen help and a thumb pad for walking about. */
export function WalkBar({ stage, eye, onEye, onLeave }: { stage: RefObject<Stage | null>; eye: number; onEye: (n: number) => void; onLeave: () => void }) {
  const t = useT(), say = useSay(), [at, setAt] = useState<[number, number]>([0, 0]), pad = useRef<HTMLDivElement>(null);
  const go = (e: React.PointerEvent | null) => { let v: [number, number] = [0, 0]; if (e) { const r = pad.current!.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * 2 - 1, y = 1 - ((e.clientY - r.top) / r.height) * 2, l = Math.max(1, Math.hypot(x, y)); v = [x / l, y / l]; } setAt(v); stage.current?.pad(...v); };
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-4" role="region" aria-label={t({ en: "Walking through", ar: "التجول" })}>
      <div className="flex items-start justify-between gap-3"><p className="max-w-[46ch] bg-(--panel) px-3 py-2 leading-snug"><span className="max-[999px]:hidden">{t({ en: "Walk with the arrow keys or W A S D. Drag to look round. Click a door or drawer to open it.", ar: "تحرك بالأسهم أو W A S D، واسحب للنظر حولك، وانقر على باب أو درج لفتحه." })}</span><span className="min-[1000px]:hidden">{t({ en: "Push the pad to walk. Drag to look round. Tap a door to open it.", ar: "ادفع الدائرة للمشي، واسحب للنظر، والمس بابًا لفتحه." })}</span></p><button type="button" autoFocus className="pro-b pro-go pointer-events-auto !min-h-11 !px-4" onClick={onLeave}>{t({ en: "Stop walking", ar: "إنهاء التجول" })}</button></div>
      <div className="flex items-end justify-between">
        <div ref={pad} aria-hidden className="pointer-events-auto grid h-28 w-28 touch-none place-items-center rounded-full border border-(--line) bg-(--panel) opacity-90" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); go(e); }} onPointerMove={(e) => e.buttons && go(e)} onPointerUp={() => go(null)} onPointerCancel={() => go(null)}><span className="h-11 w-11 rounded-full bg-(--go)" style={{ transform: `translate(${at[0] * 30}px, ${-at[1] * 30}px)` }} /></div>
        <label className="pointer-events-auto grid gap-1 bg-(--panel) px-3 py-2">{t({ en: `A person ${say(eye)} tall`, ar: `شخص طوله ${say(eye)}` })}<input type="range" min={1500} max={1900} step={10} value={eye} onChange={(e) => onEye(+e.target.value)} className="w-44 accent-(--go)" /></label>
      </div>
    </div>
  );
}

/** The same piece in six woods, side by side, at its own sizes. */
const WOODS: [L, string, string][] = [[{ en: "European oak", ar: "بلوط أوروبي" }, "oak-euro", "oak-block"], [{ en: "Walnut", ar: "جوز" }, "walnut", "walnut-block"], [{ en: "Ash", ar: "دردار" }, "ash", "birch-ply"], [{ en: "Beech", ar: "زان" }, "beech", "beech-block"], [{ en: "Smoked oak", ar: "بلوط مدخن" }, "oak-euro", "oak-block"], [{ en: "Painted", ar: "مدهون" }, "beech", "mdf"]];
export function Compare({ it, picture, onUse, onClose }: { it: Piece; picture: (i: Item) => string; onUse: (i: Piece, name: string) => void; onClose: () => void }) {
  const t = useT(), [two, setTwo] = useState(false), title = t(two ? { en: `${it.name}, two materials`, ar: `${it.name} بخامتين` } : { en: `${it.name} in six woods`, ar: `${it.name} في ستة أخشاب` });
  const [all] = useState(() => WOODS.map(([l, solid, sheet], n) => { const f: Partial<Look> = n === 4 ? { f: "smoke" } : n === 5 ? { f: "paint", c: "#8b9384" } : { f: "oil" }, body = lookOf(it.looks, "body"), boardy = make(it).parts.some((p) => p.role === "body" && p.size.some((s) => s < 26)) || body.m.includes("block") || body.m.includes("mdf"), wood: Look = { m: boardy ? sheet : solid, f: "oil", ...f }, { top, front, ...rest } = it.looks, stay = (x?: Look) => (x && ["marble", "marble-dark", "travertine", "granite", "glass", "glass-smoke", "glass-frost"].includes(x.m) ? x : undefined); const next: Piece = { ...it, looks: { ...rest, body: wood, leg: { m: solid, f: "oil", ...f }, ...(stay(top) ? { top } : {}), ...(stay(front) ? { front } : {}) } }; return { l, next, pic: picture(next) }; }));
  return (
    <Modal label={title} onClose={onClose} className="!w-[min(1000px,calc(100vw-24px))]"><Head title={title} onClose={onClose} />
      <div role="group" aria-label={t({ en: "What to compare", ar: "ماذا تقارن" })} className="flex gap-2 px-5 pt-4">{([[false, { en: "Six woods", ar: "ستة أخشاب" }], [true, { en: "Any two materials", ar: "أي خامتين" }]] as [boolean, L][]).map(([v, l]) => <button key={l.en} type="button" aria-pressed={two === v} onClick={() => setTwo(v)} className="pro-b pro-line">{t(l)}</button>)}</div>
      {two ? <TwoLooks it={it} picture={picture} onUse={onUse} /> : <ul className="grid grid-cols-2 gap-4 p-5 min-[760px]:grid-cols-3">{all.map(({ l, next, pic }) => <li key={l.en}><button type="button" className="group w-full cursor-pointer text-start" onClick={() => onUse(next, t(l))}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {pic ? <img src={pic} alt="" className="aspect-[4/3] w-full bg-(--paper) object-cover" /> : <span className="block aspect-[4/3] bg-(--lift)" />}<span className="mt-1.5 flex items-center justify-between font-medium">{t(l)}<Icon name="check" className="opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" /></span></button></li>)}</ul>}
    </Modal>
  );
}

/** One part of the piece in two materials, side by side in the same light. */
function TwoLooks({ it, picture, onUse }: { it: Piece; picture: (i: Item) => string; onUse: (i: Piece, name: string) => void }) {
  const t = useT(), name = useLook(), used = [...new Set(make(it).parts.filter((x) => !x.fixed).map((x) => x.role))], [role, setRole] = useState<Role>(used[0] ?? "body"), only = ROLE_KINDS[role];
  const pair = (r: Role): [Look, Look] => { const now = lookOf(it.looks, r), kind = material(now.m).kind, other = allMaterials().find((m) => m.kind === kind && m.id !== now.m && (!ROLE_KINDS[r] || ROLE_KINDS[r]!.includes(m.kind)) && m.id !== "leaf") ?? material(now.m); return [now, { ...now, m: other.id }]; };
  const [looks, setLooks] = useState(() => pair(role)), [open, setOpen] = useState<0 | 1 | null>(1), wearing = (l: Look): Piece => ({ ...it, looks: { ...it.looks, [role]: l } }), key = JSON.stringify([role, looks]), [pics, setPics] = useState<string[]>([]);
  useEffect(() => { const id = setTimeout(() => setPics(looks.map((l) => picture(wearing(l)))), 120); return () => clearTimeout(id); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="grid gap-4 p-5" data-two>
      {used.length > 1 && <div className="max-w-[340px]"><Choice label={t({ en: "On the", ar: "على" })} value={role} of={used.map((r) => [r, t(roles[r])])} onChange={(r) => { setRole(r); setLooks(pair(r)); }} /></div>}
      <div className="grid gap-4 min-[620px]:grid-cols-2">{([0, 1] as const).map((n) => <section key={n} aria-label={t(n ? { en: "Second material", ar: "الخامة الثانية" } : { en: "First material", ar: "الخامة الأولى" })} className="grid content-start gap-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {pics[n] ? <img src={pics[n]} alt={name(looks[n])} className="aspect-[4/3] w-full bg-(--paper) object-cover" /> : <span className="block aspect-[4/3] bg-(--lift)" />}
        <p className="flex items-center gap-2 font-medium"><Swatch look={looks[n]} className="h-7 w-7" />{name(looks[n])}</p>
        <div className="flex gap-2"><button type="button" className="pro-b pro-go" onClick={() => onUse(wearing(looks[n]), name(looks[n]))}>{t({ en: "Use this one", ar: "استخدم هذه" })}</button><button type="button" className="pro-b pro-line" aria-expanded={open === n} onClick={() => setOpen(open === n ? null : n)}>{t({ en: "Choose another", ar: "اختر غيرها" })}</button></div>
        {open === n && <LookPicker look={looks[n]} only={only} onChange={(l) => setLooks(n ? [looks[0], l] : [l, looks[1]])} />}
      </section>)}</div>
    </div>
  );
}

export function Share({ link, onClose, onCopied }: { link: string; onClose: () => void; onCopied: (ok: boolean) => void }) {
  const t = useT(), title = t({ en: "Share this design", ar: "شارك هذا التصميم" }), copy = async () => { try { await navigator.clipboard.writeText(link); onCopied(true); } catch { onCopied(false); } };
  return (
    <Modal label={title} onClose={onClose} className="!w-[min(560px,calc(100vw-24px))]"><Head title={title} onClose={onClose} />
      <div className="grid gap-4 p-5"><p className="text-(--dim)">{t({ en: "The link holds the whole design. Anyone you send it to can open and change their own copy, never yours. It is not stored online or listed anywhere, and it does not update after you send it.", ar: "الرابط يحمل التصميم كاملًا. من ترسله إليه يفتح نسخته ويعدلها دون أن تتأثر نسختك. لا يُحفظ على الإنترنت ولا يظهر في أي مكان، ولا يتحدث بعد إرساله." })}</p>
        <input readOnly dir="ltr" className="pro-in" aria-label={t({ en: "Link to this design", ar: "رابط التصميم" })} value={link || t({ en: "Making the link", ar: "جارٍ إنشاء الرابط" })} onFocus={(e) => e.currentTarget.select()} />
        <div className="flex flex-wrap gap-2"><button type="button" className="pro-b pro-go !min-h-11 !px-5" disabled={!link} onClick={copy}>{t({ en: "Copy the link", ar: "انسخ الرابط" })}</button>{typeof navigator.share === "function" && <button type="button" className="pro-b pro-line !min-h-11 !px-5" disabled={!link} onClick={() => navigator.share({ url: link }).catch(() => {})}>{t({ en: "Send it", ar: "أرسله" })}</button>}</div></div>
    </Modal>
  );
}
