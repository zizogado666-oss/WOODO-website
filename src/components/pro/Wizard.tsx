"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { L } from "@/lib/i18n";
import { design } from "./auto";
import { Choice, Icon, IconButton, Length, unitName, useSay, useSize, useT } from "./bits";
import Draw, { type Under } from "./Draw";
import { findPlace } from "./fit";
import { template } from "./furniture";
import { Shot, type Choice_ } from "./Gallery";
import { AddOpening, OpeningFields } from "./Openings";
import Plan, { type Held } from "./Plan";
import { restyleRoom } from "./planner";
import Preview3D from "./Preview3D";
import { isProp, newPiece, type Item } from "./project";
import { area, bounds, centreOf, outline, refit, SHAPES, sizeTo, wallsOf, type P2, type Room, type Shape } from "./room";
import { examine } from "./roomcheck";
import { FloorFields, RoofFields, RoomCheck, WallList } from "./RoomParts";
import { groups, kindById, kindOf, roomKinds, roomOf, seedOf, stylesOf, type Group } from "./rooms";
import Sketch from "./Sketch";
import { styleOf } from "./styles";
import { units, type Unit } from "./units";

const FIXED = ["column", "roundcolumn", "beam", "radiator", "ac", "outlet"];
const STEPS = [
  ["kind", { en: "Room", ar: "الغرفة" }], ["style", { en: "Style", ar: "الطراز" }], ["layout", { en: "Layout", ar: "الشكل" }], ["size", { en: "Sizes", ar: "المقاسات" }],
  ["open", { en: "Walls and openings", ar: "الحوائط والفتحات" }], ["check", { en: "Check the plan", ar: "مراجعة المسقط" }], ["see", { en: "See it in 3D", ar: "شاهدها ثلاثية الأبعاد" }], ["make", { en: "Create", ar: "إنشاء" }],
] as const satisfies readonly (readonly [string, L])[];
export type Step = (typeof STEPS)[number][0];
type Fill = "me" | "empty" | "mine";
/** A room to be set up: a new one, one more for the open project, or changes to the room that is open. */
export type Setup = { mode: "new" | "more" | "edit" | "around"; at?: Step; room?: Room; first?: Choice_; /** Start on the drawing board. */ draw?: boolean; /** A floor plan to begin from. */ file?: File; fill?: Fill };
type Props = { setup: Setup; /** The owner’s usual ceiling, or 0 for what suits the room. */ tall: number; items: Item[]; unit: Unit; onUnit: (u: Unit) => void; onClose: () => void; onDone: (r: Room, items: Item[], name: string) => void };

/** Things designed without a room, each put where it fits in one. Building parts stay where they were put. */
function moveIn(items: Item[], r: Room) { const c = centreOf(r), out: Item[] = []; for (const it of items) { if (it.kind === "piece" && template(it.tpl)!.group === "build") { out.push(it); continue; } const x = { ...it, pos: [c[0], it.pos[1], c[2]] as Item["pos"] }; out.push(findPlace(x, out, r) ?? x); } return out; }

/** Sets a room up step by step. Every step has a sensible answer already, and going back loses nothing. */
export default function Wizard({ setup, tall, items: had, unit, onUnit, onClose, onDone }: Props) {
  const t = useT(), say = useSay(), both = useSize(), edit = setup.mode === "edit", steps = edit ? STEPS.slice(2, 6) : STEPS, own = setup.mode === "around";
  const high = (r: Room) => (tall ? refit({ ...r, h: tall }) : r); // the owner’s own usual ceiling
  const [at, setAt] = useState<Step>(setup.at ?? (setup.draw ? "layout" : edit ? "size" : setup.first ? "size" : "kind")), i = steps.findIndex((s) => s[0] === at);
  const [room, setRoom_] = useState<Room>(() => { const kind = setup.first?.kind ?? "living", style = setup.first?.style ?? kindById(kind).styles[0]; return setup.room ?? high(restyleRoom(roomOf(kind, { style }), styleOf(style))); });
  const [shape, setShape] = useState<Shape | "usual" | "own">(edit ? "own" : "usual"), [mine, setMine] = useState(false), [drawing, setDrawing] = useState(!!setup.draw), [under, setUnder] = useState<Under | null>(null), [file, setFile] = useState<File | null>(setup.file ?? null), pickFile = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>(edit ? had : []), [held, setHeld] = useState<Held>(null), [note, setNote] = useState(""), [group, setGroup] = useState<Group | "all">("all"), [leave, setLeave] = useState(false);
  const [fill, setFill] = useState<Fill>(setup.fill ?? (own ? "mine" : "me")), [turn, setTurn] = useState(0), [name, setName] = useState<string | null>(null), [made, setMade] = useState<{ key: object; room: Room; items: Item[] } | null>(null);
  const k = kindOf(room), b = bounds(room.pts), w = b.x1 - b.x0, d = b.z1 - b.z0, open = held?.kind === "open" ? room.open.find((o) => o.id === held.id) : null, wall = held?.kind === "wall" ? (held.id as number) : null;
  const flaws = useMemo(() => examine(room), [room]), stops = flaws.filter((f) => f.level === "stop").length;
  /** Any change to its walls makes them the person's own: choosing another kind of room then keeps them. */
  const setRoom = (r: Room) => { if (r.pts !== room.pts || r.open !== room.open || r.h !== room.h) setMine(true); setRoom_(r); };
  const size = (nw: number, nd: number) => setRoom(refit({ ...room, pts: sizeTo(room.pts, nw, shape === "square" ? nw : nd) }));
  const usual = (kind: string, style: string) => high(restyleRoom(roomOf(kind, { style }), styleOf(style)));
  const setKind = (id: string) => { const next = kindById(id), style = next.styles.includes(room.style) ? room.style : next.styles[0]; setTurn(0); if (mine) setRoom_({ ...room, type: next.type, kind: id }); else { setRoom_(usual(id, style)); setShape("usual"); } };
  const setStyle = (id: string) => { setTurn(0); setRoom_(restyleRoom({ ...room, style: id }, styleOf(id))); };
  const setForm = (v: Shape | "usual") => { setHeld(null); setShape(v); setItems(edit ? items : []); if (v === "usual") { setRoom_({ ...room, ...(({ pts, open: o, h }) => ({ pts, open: o, h }))(roomOf(k.id, { style: room.style })), each: undefined, zones: undefined }); setMine(false); } else { setRoom_({ ...room, ...(edit ? refit({ ...room, pts: outline(v, w, d) }) : (({ pts, open: o }) => ({ pts, open: o }))(roomOf(k.id, { shape: v, w: mine ? w : undefined, d: mine ? d : undefined }))), each: undefined, zones: undefined }); setMine(true); } };
  const drawn = (pts: P2[]) => { const q = bounds(pts), c: P2 = [Math.round((q.x0 + q.x1) / 2), Math.round((q.z0 + q.z1) / 2)], at_ = pts.map(([x, z]): P2 => [x - c[0], z - c[1]]); setRoom_({ ...room, pts: at_, open: roomOf(k.id, { pts: at_ }).open, each: undefined, zones: undefined, accent: null }); setMine(true); setShape("own"); setDrawing(false); setItems([]); go("size"); };
  const go = (s: Step) => { setAt(s); setHeld(null); setNote(""); setLeave(false); document.querySelector("[data-steps-body]")?.scrollTo(0, 0); };
  const fixed = (tpl: string) => { const p = newPiece(items, tpl, t(template(tpl)!.label), tpl.includes("column") ? { h: room.h } : tpl === "beam" ? { w: Math.min(d, w) } : {}), it = { ...p, pos: [(b.x0 + b.x1) / 2, tpl === "beam" ? room.h - 250 : p.pos[1], (b.z0 + b.z1) / 2] as Item["pos"] }, x = tpl === "beam" ? it : findPlace(it, items, room); if (!x) return setNote(t({ en: "There is no free place for that yet.", ar: "لا يوجد مكان فارغ لذلك بعد." })); setNote(""); setItems([...items, x]); setHeld({ kind: "item", id: x.id }); };

  /* ---------- The room with what will stand in it ---------- */
  const wish = useMemo(() => ({ room, items, fill, turn }), [room, items, fill, turn]);
  const furnish = (): { room: Room; items: Item[] } => { if (fill === "empty") return { room, items }; if (fill === "mine") return { room, items: [...items, ...moveIn(had, room)] }; const s = design(room, room.style, items, t, seedOf(k, room.style) + turn); return { room: { ...s.room, floor: room.floor, walls: room.walls, ceiling: room.ceiling }, items: s.items }; };
  const latest = made?.key === wish ? made : null;
  useEffect(() => { if (edit || (at !== "see" && at !== "make") || latest) return; const id = setTimeout(() => setMade({ key: wish, ...furnish() }), 60); return () => clearTimeout(id); }, [at, wish, latest]); // eslint-disable-line react-hooks/exhaustive-deps
  const shut = (s: Step) => stops > 0 && (s === "see" || s === "make"), create = () => { if (stops) return go("check"); if (edit) return onDone(room, items, ""); const x = latest ?? furnish(); onDone(x.room, x.items, (name ?? t(k.label)).trim() || t(k.label)); };
  const close = () => { if (edit ? room === setup.room && items === had : !mine && i < 2) onClose(); else setLeave(true); };

  const card = "group cursor-pointer text-start outline-offset-2 aria-pressed:outline-2 aria-pressed:outline-(--mark)", cards = "mt-6 grid grid-cols-2 gap-x-4 gap-y-6 min-[700px]:grid-cols-3 min-[1100px]:grid-cols-4 min-[1500px]:grid-cols-5";
  const head = (a: L, say_: L) => <><h2 className="font-display text-[clamp(26px,3.2vw,38px)] leading-tight">{t(a)}</h2><p className="mt-1 max-w-[68ch] text-(--dim)">{t(say_)}</p></>;
  const area_ = `${(area(room.pts) / 1e6).toFixed(1)} ${t({ en: "m²", ar: "م²" })}`, row = (a: string, v: React.ReactNode) => <p key={a} className="flex justify-between gap-4 border-t border-(--line) pt-2"><span className="text-(--dim)">{a}</span><span className="text-end tabular-nums">{v}</span></p>;
  const verb = setup.mode === "more" ? t({ en: "Add this room to the project", ar: "أضف الغرفة إلى المشروع" }) : t({ en: "Create the room", ar: "أنشئ الغرفة" });
  const beside = (left: React.ReactNode, right: React.ReactNode) => <div className="grid min-[900px]:h-full min-[900px]:grid-cols-[1fr_400px] min-[900px]:grid-rows-[minmax(0,1fr)]">{left}<div className="bg-(--panel) p-5 min-[900px]:overflow-y-auto min-[900px]:border-s min-[900px]:border-(--line)">{right}</div></div>;
  const plan = (free: boolean) => <Plan room={room} items={items} held={held} onHold={setHeld} onRoom={setRoom} onItem={(it) => setItems((all) => all.map((x) => (x.id === it.id ? it : x)))} free={free} className="sticky top-0 z-[1] h-[44dvh] bg-(--bg) p-2 min-[900px]:static min-[900px]:h-full" />;
  const title = (a: L, b_: L) => <div><h2 className="font-display text-[24px] leading-tight">{t(a)}</h2><p className="mt-1 text-(--dim)">{t(b_)}</p></div>;

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-(--bg)" role="dialog" aria-modal="true" aria-label={edit ? t({ en: "Change the room", ar: "عدّل الغرفة" }) : t({ en: "Set up your room", ar: "جهّز غرفتك" })} data-step={at} onKeyDown={(e) => { if (e.key === "Escape" && !e.defaultPrevented && !drawing) { e.stopPropagation(); if (leave) setLeave(false); else close(); } }}>
      <header className="flex items-center gap-2 border-b border-(--line) bg-(--panel) px-3 min-[1000px]:px-6">
        <IconButton icon="close" label={t({ en: "Close", ar: "إغلاق" })} onClick={close} />
        <ol className="no-scrollbar flex flex-1 overflow-x-auto">{steps.map(([s, l], n) => <li key={s} className={s === at ? "" : "max-[700px]:hidden"}><button type="button" data-go={s} disabled={shut(s)} title={shut(s) ? t({ en: "Put the plan right first", ar: "صحّح المسقط أولًا" }) : undefined} aria-current={s === at ? "step" : undefined} onClick={() => go(s)} className={`pro-b !min-h-14 !px-3 ${s === at ? "font-medium shadow-[inset_0_-2px_0_var(--go)]" : "text-(--dim)"}`}><span className="tabular-nums">{n + 1}</span>{t(l)}{s === at && <span className="font-normal text-(--dim) min-[701px]:hidden">{t({ en: `of ${steps.length}`, ar: `من ${steps.length}` })}</span>}{s === "check" && flaws.length > 0 && <span className={`tabular-nums ${stops ? "text-(--alert)" : "text-(--mark)"}`}>({flaws.length})</span>}</button></li>)}</ol>
        {edit ? <button type="button" className="pro-b pro-go" data-save onClick={create}>{t({ en: "Save", ar: "احفظ" })}</button> : at !== "make" && <button type="button" className="pro-b max-[1200px]:!hidden" data-now onClick={create}>{setup.mode === "more" ? t({ en: "Add it as it is", ar: "أضفها كما هي" }) : t({ en: "Create it as it is", ar: "أنشئها كما هي" })}</button>}
      </header>
      {leave && <div role="alertdialog" aria-label={t({ en: "Leave without saving?", ar: "الخروج دون حفظ؟" })} className="flex flex-wrap items-center gap-2 border-b border-(--line) bg-(--panel) px-4 py-2 min-[1000px]:px-8"><p className="me-auto">{edit ? t({ en: "Your changes to the room are not saved.", ar: "تعديلاتك على الغرفة لم تُحفظ." }) : t({ en: "This room has not been created yet. Leaving loses what you set here.", ar: "لم تُنشأ هذه الغرفة بعد. الخروج يفقد ما حددته هنا." })}</p><button type="button" autoFocus className="pro-b pro-line" onClick={() => setLeave(false)}>{t({ en: "Stay here", ar: "ابقَ هنا" })}</button><button type="button" className="pro-b text-(--alert)" data-leave onClick={onClose}>{edit ? t({ en: "Leave the room as it was", ar: "اترك الغرفة كما كانت" }) : t({ en: "Leave", ar: "اخرج" })}</button></div>}

      <div className="min-h-0 flex-1 overflow-y-auto" data-steps-body>
        {at === "kind" && <div className="mx-auto max-w-[1560px] px-4 py-8 min-[1000px]:px-8">
          {head({ en: "Which room are you designing?", ar: "أي غرفة ستصمم؟" }, { en: "Each comes with a usual size, doors, windows and a layout. All of it can be changed in the next steps.", ar: "لكل غرفة مقاس معتاد وأبواب وشبابيك وتوزيع. يمكن تغيير كل ذلك في الخطوات التالية." })}
          <div role="group" aria-label={t({ en: "Kind of room", ar: "نوع الغرفة" })} className="no-scrollbar mt-5 flex overflow-x-auto">{([["all", { en: "All rooms", ar: "كل الغرف" }], ...groups] as [Group | "all", L][]).map(([g, l]) => <button key={g} type="button" data-group={g} aria-pressed={group === g} className="pro-b shrink-0" onClick={() => setGroup(g)}>{t(l)}</button>)}</div>
          {mine && <p className="mt-4 flex flex-wrap items-center gap-2 border-s-2 border-(--mark) ps-3">{t({ en: "Your own walls stay when you choose another room.", ar: "حوائطك تبقى كما هي عند اختيار غرفة أخرى." })}<button type="button" className="pro-b pro-line" onClick={() => { setMine(false); setShape("usual"); setRoom_(usual(k.id, room.style)); }}>{t({ en: "Use the usual size instead", ar: "استخدم المقاس المعتاد" })}</button></p>}
          <div className={cards}>{roomKinds.filter((r) => group === "all" || r.group === group).map((r) => <button key={r.id} type="button" data-room={r.id} aria-pressed={r.id === k.id} className={card} onClick={() => { setKind(r.id); go("style"); }}><span className="block aspect-[3/2] overflow-hidden bg-(--lift)"><Shot kind={r.id} style={r.styles[0]} className="h-full w-full" /></span><span className="mt-2 block text-[16px] leading-tight font-medium">{t(r.label)}</span><span className="block text-(--dim) tabular-nums">{both(r.w, r.d)}</span></button>)}</div>
        </div>}

        {at === "style" && <div className="mx-auto max-w-[1560px] px-4 py-8 min-[1000px]:px-8">
          {head({ en: "Which style suits it?", ar: "أي طراز يناسبها؟" }, { en: "It chooses the wood, colours, shapes, lamps and small objects. The first three show this very room. You can change any of it later.", ar: "يحدد الخشب والألوان والأشكال والإضاءة والأشياء الصغيرة. الثلاثة الأولى تعرض هذه الغرفة نفسها. يمكنك تغيير أي منها لاحقًا." })}
          <div className={cards}>{stylesOf(k).map((s) => <button key={s.id} type="button" data-style={s.id} aria-pressed={s.id === room.style} className={card} onClick={() => { setStyle(s.id); go("layout"); }}><span className="block aspect-[3/2] overflow-hidden bg-(--lift)">{k.styles.includes(s.id) ? <Shot kind={k.id} style={s.id} className="h-full w-full" /> :
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/images/studio/style-${s.id}.webp`} alt="" loading="lazy" width={480} height={320} className="h-full w-full object-cover" />}</span><span className="mt-2 block text-[16px] font-medium">{t(s.label)}</span><span className="block leading-snug text-(--dim)">{t(s.say)}</span></button>)}</div>
        </div>}

        {at === "layout" && (drawing ? <Draw file={file} under={under} onUnder={setUnder} onDone={drawn} className="h-full" /> : <div className="mx-auto max-w-[1280px] px-4 py-8 min-[1000px]:px-8">
          {head({ en: "What shape is the room?", ar: "ما شكل الغرفة؟" }, { en: "Take the usual one, start from a shape, or draw your own walls to the millimetre.", ar: "خذ الشكل المعتاد أو ابدأ من شكل جاهز أو ارسم حوائطك بالمليمتر." })}
          <input ref={pickFile} type="file" accept=".dxf,image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) { setFile(f); setDrawing(true); } }} />
          <div className="mt-6 grid gap-3 min-[760px]:grid-cols-2">
            <button type="button" data-draw className="pro-card flex cursor-pointer items-center gap-5 p-5 text-start" onClick={() => { setFile(null); setDrawing(true); }}><svg viewBox="0 0 64 48" className="h-14 w-20 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M6 40V8h30v12h22v20" /><path d="M58 40H20" strokeDasharray="4 4" /><circle cx="20" cy="40" r="3" fill="var(--mark)" stroke="none" /></svg><span><span className="block text-[17px] font-medium">{t({ en: "Draw the walls", ar: "ارسم الحوائط" })}</span><span className="block leading-snug text-(--dim)">{t({ en: "Click corner by corner or type each length and angle. Any shape with three walls or more.", ar: "انقر ركنًا بعد ركن أو اكتب كل طول وزاوية. أي شكل من ثلاثة حوائط فأكثر." })}</span></span></button>
            <button type="button" data-bring className="pro-card flex cursor-pointer items-center gap-5 p-5 text-start" onClick={() => pickFile.current!.click()}><svg viewBox="0 0 64 48" className="h-14 w-20 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><rect x="6" y="6" width="52" height="36" strokeDasharray="4 4" /><path d="M14 34V14h20v8h16v12z" /></svg><span><span className="block text-[17px] font-medium">{t({ en: "Bring in a floor plan", ar: "أدخل مسقطًا جاهزًا" })}</span><span className="block leading-snug text-(--dim)">{t({ en: "A DXF drawing gives the walls directly. A picture lies under the board so you can trace it.", ar: "رسم DXF يعطي الحوائط مباشرة. الصورة توضع تحت لوحة الرسم لتتبعها." })}</span></span></button>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 min-[560px]:grid-cols-3 min-[900px]:grid-cols-5">
            {(edit ? [] : [["usual", { en: "As usual for this room", ar: "المعتاد لهذه الغرفة" }] as [Shape | "usual", L]]).concat(SHAPES).map(([v, l]) => <button key={v} type="button" data-shape={v} aria-pressed={shape === v} onClick={() => { setForm(v); }} onDoubleClick={() => go("size")} className="pro-card cursor-pointer p-3 text-start aria-pressed:outline-2 aria-pressed:outline-(--mark)"><Sketch room={v === "usual" ? roomOf(k.id) : { ...roomOf("custom", { w: 5000, d: 4000, shape: v }), open: [] }} className="h-24 w-full" /><span className="mt-1 block leading-tight">{t(l)}</span></button>)}
            {shape === "own" && <button type="button" aria-pressed data-shape="own" className="pro-card cursor-pointer p-3 text-start outline-2 outline-(--mark)" onClick={() => go("size")}><Sketch room={room} className="h-24 w-full" /><span className="mt-1 block leading-tight">{edit ? t({ en: "As it is now", ar: "كما هي الآن" }) : t({ en: "Your own drawing", ar: "رسمك الخاص" })}</span></button>}
          </div>
        </div>)}

        {at === "size" && beside(plan(true), <div className="grid gap-5">
          {title({ en: "How big is it?", ar: "ما مقاسها؟" }, { en: "Drag walls and corners on the plan, or type the inside sizes. A sum such as 320+45 works too.", ar: "اسحب الحوائط والأركان على المسقط أو اكتب المقاسات الداخلية. يمكنك كتابة عملية مثل 320+45." })}
          <div className="grid gap-2">
            <Choice label={t({ en: "Units", ar: "الوحدة" })} value={unit} of={units.map((u) => [u, t(unitName[u])])} onChange={onUnit} />
            <Length label={t({ en: "Length", ar: "الطول" })} value={w} min={900} max={30000} onChange={(v) => size(v as number, d)} />
            <Length label={t({ en: "Width", ar: "العرض" })} value={d} min={900} max={30000} onChange={(v) => size(shape === "square" ? (v as number) : w, v as number)} />
            <Length label={t({ en: "Ceiling height", ar: "ارتفاع السقف" })} value={room.h} min={2000} max={8000} onChange={(v) => setRoom(refit({ ...room, h: v as number }))} />
            <Length label={t({ en: "Wall thickness", ar: "سُمك الحائط" })} value={room.wall} min={50} max={600} onChange={(v) => setRoom({ ...room, wall: v as number })} />
          </div>
          {row(t({ en: "Floor area", ar: "مساحة الأرضية" }), area_)}
          <section className="grid gap-1"><h3 className="font-medium">{t({ en: "Each wall", ar: "كل حائط" })}</h3><WallList room={room} wall={wall} onWall={(n) => setHeld(n === null ? null : { kind: "wall", id: n })} onRoom={setRoom} onNote={setNote} /></section>
          <p role="status" className="text-(--alert)">{note}</p>
        </div>)}

        {at === "open" && beside(plan(false), <div className="grid gap-5">
          {title({ en: "Doors, windows, ceiling and floor", ar: "الأبواب والشبابيك والسقف والأرضية" }, { en: "Drag each opening along the walls. Furniture will be kept clear of them.", ar: "اسحب كل فتحة على الحوائط. سيبقى الأثاث بعيدًا عنها." })}
          {open && <OpeningFields room={room} o={open} onRoom={setRoom} onGone={() => setHeld(null)} />}
          {held?.kind === "item" && items.some((x) => x.id === held.id && isProp(x)) && <button type="button" className="pro-b pro-line" onClick={() => { setItems(items.filter((x) => x.id !== held.id)); setHeld(null); }}><Icon name="bin" />{t({ en: `Remove ${items.find((x) => x.id === held.id)!.name}`, ar: `احذف ${items.find((x) => x.id === held.id)!.name}` })}</button>}
          <section className="grid gap-2"><h3 className="font-medium">{t({ en: "Add", ar: "أضف" })}</h3><AddOpening room={room} wall={wall ?? undefined} onRoom={setRoom} onAdded={(id) => { setNote(""); setHeld({ kind: "open", id }); }} onNote={setNote} /></section>
          <section className="grid gap-2"><h3 className="font-medium">{t({ en: "Fixed things in the room", ar: "أشياء ثابتة في الغرفة" })}</h3><div className="grid grid-cols-2 gap-2">{FIXED.map((x) => <button key={x} type="button" className="pro-b pro-line !justify-start" onClick={() => fixed(x)}><Icon name="plus" />{t(template(x)!.label)}</button>)}</div></section>
          <p role="status" className="text-(--alert)">{note}</p>
          <section className="grid gap-2 border-t border-(--line) pt-4"><h3 className="font-medium">{t({ en: "Ceiling", ar: "السقف" })}</h3><RoofFields room={room} onRoom={setRoom} /></section>
          <section className="grid gap-2 border-t border-(--line) pt-4"><h3 className="font-medium">{t({ en: "Floor", ar: "الأرضية" })}</h3><FloorFields room={room} onRoom={setRoom} /></section>
        </div>)}

        {at === "check" && beside(plan(false), <div className="grid gap-5">
          {title({ en: "Is the plan right?", ar: "هل المسقط صحيح؟" }, { en: "Walls, openings, heights and the floor are checked here before anything is built on them.", ar: "تُراجع هنا الحوائط والفتحات والارتفاعات والأرضية قبل البناء عليها." })}
          <RoomCheck room={room} onRoom={setRoom} onShow={(x) => setHeld(x.open ? { kind: "open", id: x.open } : { kind: "wall", id: x.wall! })} />
          <div className="grid gap-2">{row(t({ en: "Size inside", ar: "المقاس من الداخل" }), both(w, d))}{row(t({ en: "Ceiling height", ar: "ارتفاع السقف" }), say(room.h))}{row(t({ en: "Floor area", ar: "مساحة الأرضية" }), area_)}{row(t({ en: "Walls", ar: "الحوائط" }), room.pts.length)}{row(t({ en: "Length of all walls", ar: "طول كل الحوائط" }), say(wallsOf(room).reduce((n, x) => n + x.len, 0)))}{row(t({ en: "Doors and windows", ar: "الأبواب والشبابيك" }), room.open.length)}</div>
        </div>)}

        {at === "see" && beside(<Preview3D room={latest?.room ?? made?.room ?? room} items={latest?.items ?? made?.items ?? items} busy={!latest} className="h-[50dvh] min-[900px]:h-full" />, <div className="grid gap-5">
          {title({ en: "How should it start?", ar: "كيف تبدأ الغرفة؟" }, { en: "Look around before it is created. Everything can still be moved, changed or removed afterwards.", ar: "تجوّل فيها قبل إنشائها. يمكن تحريك أو تغيير أو حذف كل شيء لاحقًا." })}
          <div role="radiogroup" aria-label={t({ en: "What stands in it", ar: "ما بداخلها" })} className="grid gap-2">{([["me", { en: "Furnished for me", ar: "مفروشة لي" }, { en: "A complete layout in the style you chose.", ar: "توزيع كامل بالطراز الذي اخترته." }], ...(own ? [["mine", { en: "Only my own design", ar: "تصميمي فقط" }, { en: "What you had already designed, placed where it fits.", ar: "ما صممته بالفعل، في مكان يناسبه." }]] : []), ["empty", { en: "Empty", ar: "فارغة" }, { en: "Walls, doors, windows and finishes only.", ar: "الحوائط والأبواب والشبابيك والتشطيبات فقط." }]] as [Fill, L, L][]).map(([v, l, say_]) => <button key={v} type="button" role="radio" data-fill={v} aria-checked={fill === v} onClick={() => setFill(v)} className="pro-card cursor-pointer p-4 text-start aria-checked:outline-2 aria-checked:outline-(--mark)"><span className="block font-medium">{t(l)}</span><span className="block leading-snug text-(--dim)">{t(say_)}</span></button>)}</div>
          {fill === "me" && <button type="button" className="pro-b pro-line" data-another disabled={!latest} onClick={() => setTurn(turn + 1)}><Icon name="ideas" />{t({ en: "Show me another arrangement", ar: "اعرض توزيعًا آخر" })}</button>}
          {own && fill === "me" && <p className="border-s-2 border-(--mark) ps-3">{t({ en: "Your own design is not in this layout. Choose “Only my own design” to keep it.", ar: "تصميمك ليس ضمن هذا التوزيع. اختر «تصميمي فقط» للاحتفاظ به." })}</p>}
        </div>)}

        {at === "make" && beside(<div className="grid h-[44dvh] place-items-center p-6 min-[900px]:h-full"><Sketch room={latest?.room ?? room} items={latest?.items ?? items} className="h-full max-h-[720px] w-full" label={t({ en: "Floor plan of the room", ar: "المسقط الأفقي للغرفة" })} /></div>, <div className="grid gap-5">
          {title({ en: "Ready to create", ar: "جاهزة للإنشاء" }, { en: "This is what will be made. Any step above can still be opened again.", ar: "هذا ما سيُنشأ. يمكن فتح أي خطوة أعلاه مرة أخرى." })}
          <label className="grid gap-1"><span className="text-(--dim)">{setup.mode === "more" ? t({ en: "Room name", ar: "اسم الغرفة" }) : t({ en: "Project name", ar: "اسم المشروع" })}</span><input value={name ?? t(k.label)} maxLength={80} onChange={(e) => setName(e.target.value)} className="pro-in !min-h-10 !text-start" data-name /></label>
          <div className="grid gap-2">{row(t({ en: "Room", ar: "الغرفة" }), t(k.label))}{row(t({ en: "Style", ar: "الطراز" }), t(styleOf(room.style).label))}{row(t({ en: "Size inside", ar: "المقاس من الداخل" }), both(w, d))}{row(t({ en: "Ceiling height", ar: "ارتفاع السقف" }), say(room.h))}{row(t({ en: "Floor area", ar: "مساحة الأرضية" }), area_)}{row(t({ en: "Doors and windows", ar: "الأبواب والشبابيك" }), room.open.length)}{row(t({ en: "Starts", ar: "تبدأ" }), fill === "empty" ? t({ en: "Empty", ar: "فارغة" }) : latest ? t({ en: `Furnished, ${latest.items.length} in all`, ar: `بعدد ${latest.items.length} قطعة` }) : "…")}</div>
        </div>)}
      </div>

      <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-(--line) bg-(--panel) px-4 py-3 min-[1000px]:px-8">
        {(i > 0 || drawing) && <button type="button" className="pro-b me-auto" data-back onClick={() => (drawing ? setDrawing(false) : go(steps[i - 1][0]))}>{drawing ? t({ en: "Back to the shapes", ar: "رجوع للأشكال" }) : t({ en: "Back", ar: "رجوع" })}</button>}
        {at === "check" && stops > 0 && <p className="text-(--alert)">{t({ en: "Put the marked points right to go on.", ar: "صحّح النقاط المميزة للمتابعة." })}</p>}
        {at === "make" ? <button type="button" className="pro-b pro-go !min-h-11 !px-6" data-create disabled={!latest} onClick={create}>{verb}</button> : i < steps.length - 1 ? !drawing && <button type="button" className="pro-b pro-go !min-h-11 !px-6" data-next disabled={shut(steps[i + 1][0])} onClick={() => go(steps[i + 1][0])}>{t({ en: `Next: ${steps[i + 1][1].en.toLowerCase()}`, ar: `التالي: ${steps[i + 1][1].ar}` }).replace("3d", "3D")}</button> : <button type="button" className="pro-b pro-go !min-h-11 !px-6" onClick={create}>{t({ en: "Save and go to the room", ar: "احفظ واذهب للغرفة" })}</button>}
      </footer>
    </div>
  );
}
