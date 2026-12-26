"use client";
import { useMemo } from "react";
import type { L } from "@/lib/i18n";
import { Check, Choice, Icon, IconButton, Length, Num, useSay, useT } from "./bits";
import { headroom } from "./ceiling";
import { Look1 } from "./Properties";
import type { SetRoom } from "./Openings";
import { addCorner, angleOf, badShape, bounds, cornerAngle, dropCorner, highOf, lookOfWall, ownWall, refit, roofStart, setAngle, setLength, thickOf, wallsOf, type P2, type Patch, type Roof, type RoofKind, type Room, type Zone } from "./room";
import { examine } from "./roomcheck";

/** Every wall with its length, height and thickness. The chosen one opens and takes exact numbers and a finish of its own. */
export function WallList({ room, wall, onWall, onRoom, onNote }: { room: Room; wall: number | null; onWall: (i: number | null) => void; onRoom: SetRoom; onNote: (s: string) => void }) {
  const t = useT(), say = useSay(), ws = wallsOf(room), reshape = (pts: P2[], tag: string) => { const bad = badShape(pts); if (bad) return onNote(t(bad)); onNote(""); onRoom(refit({ ...room, pts }), tag); };
  return (
    <ol data-walls className="grid">{ws.map((w) => { const on = w.i === wall, own = room.each?.[w.i]; return (
      <li key={w.i} className={on ? "my-1 border-s-2 border-(--mark) ps-3" : ""}>
        <button type="button" data-wall={w.i + 1} aria-expanded={on} onClick={() => onWall(on ? null : w.i)} className="grid min-h-9 w-full cursor-pointer grid-cols-[1fr_auto] items-center gap-3 text-start"><span className={on ? "font-medium" : ""}>{t({ en: `Wall ${w.i + 1}`, ar: `حائط ${w.i + 1}` })}{own && <span className="text-(--dim)"> {t({ en: "(own settings)", ar: "(إعدادات خاصة)" })}</span>}</span><span className="tabular-nums text-(--dim)">{say(Math.round(w.len))}</span></button>
        {on && <div className="grid gap-2 pb-3">
          <Length label={t({ en: "Length inside", ar: "الطول من الداخل" })} value={Math.round(w.len)} min={200} max={30000} onChange={(v) => reshape(setLength(room.pts, w.i, v as number), "wl")} />
          <Num label={t({ en: "Direction, degrees", ar: "الاتجاه بالدرجات" })} value={angleOf(w)} min={0} max={360} step={1} onChange={(v) => reshape(setAngle(room.pts, w.i, v), "wa")} />
          <p className="flex justify-between"><span className="text-(--dim)">{t({ en: "Corners at its ends", ar: "زاويتا الركنين" })}</span><span className="tabular-nums">{cornerAngle(room, w.i)}° / {cornerAngle(room, (w.i + 1) % ws.length)}°</span></p>
          <Length label={t({ en: "Height", ar: "الارتفاع" })} value={highOf(room, w.i)} min={300} max={room.h} onChange={(v) => onRoom(refit(ownWall(room, w.i, { h: (v as number) >= room.h ? undefined : (v as number) })), "wh")} />
          <Length label={t({ en: "Thickness", ar: "السُمك" })} value={thickOf(room, w.i)} min={50} max={600} onChange={(v) => onRoom(ownWall(room, w.i, { t: v === room.wall ? undefined : (v as number) }), "wt")} />
          <Look1 title={t({ en: "Finish of this wall", ar: "تشطيب هذا الحائط" })} look={lookOfWall(room, w.i)} only={["other", "stone", "sheet", "solid", "fabric"]} onChange={(look, tag) => onRoom(ownWall(room, w.i, { look }), tag && `wf${w.i}`)} onReset={own?.look ? () => onRoom(ownWall(room, w.i, { look: undefined }), "") : undefined} />
          <PatchFields room={room} wall={w} onRoom={onRoom} />
          <div className="flex flex-wrap gap-2"><button type="button" className="pro-b pro-line" onClick={() => { onRoom(addCorner(room, w.i), ""); }}>{t({ en: "Add a corner in it", ar: "أضف ركنًا فيه" })}</button><button type="button" className="pro-b pro-line" disabled={ws.length < 4} onClick={() => { const r = dropCorner(room, (w.i + 1) % ws.length); if (!r) return onNote(t({ en: "Without that corner the walls would cross.", ar: "بدون هذا الركن ستتقاطع الحوائط." })); onRoom(r, ""); onWall(null); }}>{t({ en: "Join it with the next", ar: "ادمجه مع التالي" })}</button></div>
        </div>}
      </li>); })}</ol>
  );
}

/** Parts of one wall with a surface of their own: tiles behind a worktop, a panel behind a bed. */
function PatchFields({ room, wall, onRoom }: { room: Room; wall: ReturnType<typeof wallsOf>[number]; onRoom: SetRoom }) {
  const t = useT(), all = room.patches ?? [], mine = all.filter((q) => q.wall === wall.i), high = highOf(room, wall.i), put = (q: Patch, x: Partial<Patch>, tag: string) => onRoom(refit({ ...room, patches: all.map((o) => (o.id === q.id ? { ...o, ...x } : o)) }), tag && `patch${q.id}${tag}`);
  const names: Partial<Record<NonNullable<Patch["use"]>, L>> = { wet: { en: "Tiles where water runs", ar: "بلاط حيث يجري الماء" }, half: { en: "Tiles at half height", ar: "بلاط بنصف الارتفاع" } };
  return <>
    {mine.map((q, i) => <div key={q.id} data-patch className="mt-1 grid gap-2 border-s-2 border-(--line) ps-3"><div className="flex items-center justify-between"><h4>{t((q.use && names[q.use]) || { en: `Part ${i + 1}`, ar: `جزء ${i + 1}` })}</h4><IconButton icon="bin" label={t({ en: "Remove this part", ar: "احذف هذا الجزء" })} onClick={() => onRoom({ ...room, patches: all.filter((o) => o.id !== q.id) }, "")} /></div>
      <Look1 title={t({ en: "Its surface", ar: "سطحه" })} look={q.look} only={["stone", "other", "glass", "metal", "sheet", "solid", "fabric"]} onChange={(look, tag) => put(q, { look }, tag ? "l" : "")} />
      <Length label={t({ en: "From the start of the wall", ar: "من بداية الحائط" })} value={Math.round(q.at - q.w / 2)} min={0} max={Math.round(wall.len) - 20} onChange={(v) => put(q, { at: Math.min((v as number) + q.w / 2, wall.len - q.w / 2) }, "a")} />
      <Length label={t({ en: "Width", ar: "العرض" })} value={q.w} min={20} max={Math.round(wall.len)} onChange={(v) => { const w = v as number, a = Math.min(q.at - q.w / 2, wall.len - w); put(q, { w, at: Math.max(0, a) + w / 2 }, "w"); }} />
      <Length label={t({ en: "Above the floor", ar: "الارتفاع عن الأرض" })} value={q.y} min={0} max={high - 20} onChange={(v) => put(q, { y: v as number, h: Math.min(q.h, high - (v as number)) }, "y")} />
      <Length label={t({ en: "Height", ar: "الارتفاع" })} value={Math.min(q.h, high - q.y)} min={20} max={high - q.y} onChange={(v) => put(q, { h: v as number }, "h")} /></div>)}
    <button type="button" className="pro-b pro-line justify-self-start" data-addpatch disabled={all.length > 59} onClick={() => { const w = Math.round(Math.min(1200, wall.len)); onRoom({ ...room, patches: [...all, { id: Math.random().toString(36).slice(2, 8), wall: wall.i, at: Math.round(wall.len / 2), w, y: 0, h: Math.min(1200, high), look: { m: "tile", f: "raw", c: "#d9d2c4" } }] }, ""); }}><Icon name="plus" />{t({ en: "Tile a part of it", ar: "بلّط جزءًا منه" })}</button>
  </>;
}

const OAK = { m: "oak-euro", f: "oil" } as const;
const ROOFS: [RoofKind, L, Partial<Roof>, string][] = [
  ["flat", { en: "Flat", ar: "مسطح" }, {}, "M3 7h18M3 7v11M21 7v11"], ["frame", { en: "Lowered border", ar: "إطار ساقط" }, { drop: 200, m: 600, cove: true }, "M3 5h18M3 5v13M21 5v13M3 9h5V5M21 9h-5V5"], ["island", { en: "Lowered panel", ar: "جزء أوسط ساقط" }, { drop: 160, m: 600, cove: true }, "M3 5h18M3 5v13M21 5v13M7 9h10M7 9V7M17 9V7"],
  ["full", { en: "False ceiling", ar: "سقف مستعار كامل" }, { drop: 200, cove: false }, "M3 5h18M3 5v13M21 5v13M3 9h18"], ["coffer", { en: "Coffered", ar: "مربعات غاطسة" }, { drop: 150, m: 140, n: 4, cove: false, look: OAK }, "M3 5h18M3 5v13M21 5v13M7 5v4h2V5M11 5v4h2V5M15 5v4h2V5"], ["beams", { en: "Beams", ar: "كمرات" }, { drop: 220, m: 140, n: 4, cove: false, look: OAK }, "M3 5h18M3 5v13M21 5v13M6 5v5h2V5M16 5v5h2V5"],
  ["slats", { en: "Wood slats", ar: "شرائح خشب" }, { drop: 80, m: 40, cove: false, look: OAK }, "M3 5h18M3 5v13M21 5v13M5 5v3M8 5v3M11 5v3M14 5v3M17 5v3M20 5v3"], ["slope", { en: "Sloping", ar: "مائل" }, { cove: false }, "M3 11L21 5M3 11v7M21 5v13"], ["gable", { en: "Pitched", ar: "جمالوني" }, { cove: false }, "M3 10l9-6 9 6M3 10v8M21 10v8"],
];
/** The shape of the ceiling, what it is made of and the light hidden in it. */
export function RoofFields({ room, onRoom }: { room: Room; onRoom: SetRoom }) {
  const t = useT(), say = useSay(), o = room.roof ?? roofStart, b = bounds(room.pts), small = Math.min(b.x1 - b.x0, b.z1 - b.z0), set = (x: Partial<Roof>, tag: string) => onRoom(refit({ ...room, roof: { ...o, ...x } }), tag && `roof${tag}`), hung = ["frame", "island", "full", "coffer", "beams", "slats"].includes(o.kind), pitched = o.kind === "slope" || o.kind === "gable", rows = ["coffer", "beams", "slats"].includes(o.kind);
  const pick = (k: RoofKind, x: Partial<Roof>) => { if (k === "flat") { const { roof: _, ...r } = room; return onRoom(r, ""); } const { look: _, ...base } = roofStart as Roof; onRoom(refit({ ...room, roof: { ...base, k: o.k, lm: o.lm, wall: o.wall, ...x, kind: k, ...(k === "slats" ? { n: Math.min(60, Math.round(small / 110)) } : {}), ...(k === "slope" ? { low: Math.max(1500, room.h - 700) } : {}), ...(k === "gable" ? { high: room.h + 1000 } : {}), ...(k === "frame" || k === "island" ? { m: Math.min(600, Math.round(small / 5)) } : {}) } }), ""); };
  return (
    <div className="grid gap-2" data-roof={o.kind}>
      <div role="group" aria-label={t({ en: "Shape of the ceiling", ar: "شكل السقف" })} className="grid grid-cols-3 gap-1.5">{ROOFS.map(([k, l, x, path]) => <button key={k} type="button" data-roofkind={k} aria-pressed={o.kind === k} onClick={() => pick(k, x)} className="pro-card grid justify-items-center gap-1 py-2 text-center text-[12px] leading-tight"><svg viewBox="0 0 24 22" width="28" height="24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><path d={path} /></svg>{t(l)}</button>)}</div>
      {hung && <Length label={t({ en: "Comes down by", ar: "ينزل بمقدار" })} value={o.drop} min={20} max={Math.min(1200, room.h - 1900)} onChange={(v) => set({ drop: v as number }, "d")} />}
      {(o.kind === "frame" || o.kind === "island") && <Length label={o.kind === "frame" ? t({ en: "Width of the border", ar: "عرض الإطار" }) : t({ en: "Distance from the walls", ar: "المسافة من الحوائط" })} value={o.m} min={100} max={Math.round(small / 2 - 100)} onChange={(v) => set({ m: v as number }, "m")} />}
      {rows && <><Num label={t({ en: "How many", ar: "العدد" })} value={o.n} min={1} max={60} onChange={(v) => set({ n: Math.round(v) }, "n")} /><Length label={t({ en: "Width of each", ar: "عرض كل واحدة" })} value={o.m} min={20} max={600} onChange={(v) => set({ m: v as number }, "m")} /></>}
      {o.kind === "slope" && <Length label={t({ en: "Height at the low wall", ar: "الارتفاع عند الحائط المنخفض" })} value={o.low} min={800} max={room.h} onChange={(v) => set({ low: v as number }, "l")} />}
      {o.kind === "gable" && <Length label={t({ en: "Height of the ridge", ar: "ارتفاع القمة" })} value={o.high} min={room.h} max={9000} onChange={(v) => set({ high: v as number }, "g")} />}
      {pitched && <Choice label={o.kind === "slope" ? t({ en: "Low at", ar: "منخفض عند" }) : t({ en: "Ridge runs along", ar: "القمة بمحاذاة" })} value={`${o.wall}`} of={wallsOf(room).map((w) => [`${w.i}`, t({ en: `Wall ${w.i + 1}`, ar: `حائط ${w.i + 1}` })])} onChange={(v) => set({ wall: +v }, "")} />}
      {hung && <Look1 title={rows ? t({ en: "Material of the beams", ar: "خامة الكمرات" }) : t({ en: "Material of the lowered part", ar: "خامة الجزء الساقط" })} look={o.look ?? room.ceiling} only={["other", "sheet", "solid", "metal"]} onChange={(look, tag) => set({ look }, tag ? "x" : "")} onReset={o.look ? () => set({ look: undefined }, "") : undefined} />}
      {["frame", "island", "full"].includes(o.kind) && <><Check label={t({ en: "Hidden light along its edge", ar: "إضاءة مخفية على حافته" })} value={o.cove} onChange={(cove) => set({ cove }, "")} />
        {o.cove && <><Num label={t({ en: "Its colour, kelvin", ar: "لونها بالكلفن" })} value={o.k ?? 3000} min={1800} max={8000} step={100} onChange={(k) => set({ k }, "k")} /><Num label={t({ en: "Lumens for each metre", ar: "لومن لكل متر" })} value={o.lm ?? 700} min={50} max={4000} step={50} onChange={(lm) => set({ lm }, "b")} /></>}</>}
      {hung && <p className="flex justify-between"><span className="text-(--dim)">{t({ en: "Height left under it", ar: "الارتفاع المتبقي تحته" })}</span><span className="tabular-nums">{say(headroom(room, room.pts))}</span></p>}
    </div>
  );
}

/** The build-up of the floor, and parts of it with a surface or a height of their own. */
export function FloorFields({ room, onRoom }: { room: Room; onRoom: SetRoom }) {
  const t = useT(), b = bounds(room.pts), zones = room.zones ?? [], put = (z: Zone, x: Partial<Zone>, tag: string) => onRoom({ ...room, zones: zones.map((q) => (q.id === z.id ? { ...q, ...x } : q)) }, tag && `zone${z.id}${tag}`), W = b.x1 - b.x0, D = b.z1 - b.z0;
  const add = (up: number) => onRoom({ ...room, zones: [...zones, { id: Math.random().toString(36).slice(2, 8), x: Math.round((b.x0 + b.x1) / 2), z: Math.round((b.z0 + b.z1) / 2), w: Math.round(W * 0.4), d: Math.round(D * 0.4), up, look: up ? room.floor : { m: "tile", f: "raw", c: "#cfc6b6" } }] }, "");
  return (
    <div className="grid gap-2" data-floorfields>
      <Length label={t({ en: "Thickness of the floor", ar: "سُمك الأرضية" })} value={room.slab ?? 60} min={10} max={1000} onChange={(v) => onRoom({ ...room, slab: v as number }, "slab")} />
      <Length label={t({ en: "Level above the project’s zero", ar: "المنسوب فوق صفر المشروع" })} value={room.level ?? 0} min={-5000} max={30000} onChange={(v) => onRoom({ ...room, level: v as number }, "level")} />
      {zones.map((z, i) => <div key={z.id} data-zone className="mt-1 grid gap-2 border-s-2 border-(--line) ps-3"><div className="flex items-center justify-between"><h4>{z.up > 5 ? t({ en: `Platform ${i + 1}`, ar: `منصة ${i + 1}` }) : t({ en: `Floor area ${i + 1}`, ar: `جزء أرضية ${i + 1}` })}</h4><IconButton icon="bin" label={t({ en: "Remove this area", ar: "احذف هذا الجزء" })} onClick={() => onRoom({ ...room, zones: zones.filter((q) => q.id !== z.id) }, "")} /></div>
        <Length label={t({ en: "Length", ar: "الطول" })} value={z.w} min={100} max={W} onChange={(v) => put(z, { w: v as number }, "w")} /><Length label={t({ en: "Width", ar: "العرض" })} value={z.d} min={100} max={D} onChange={(v) => put(z, { d: v as number }, "d")} />
        <Length label={t({ en: "From the left wall", ar: "من الحائط الأيسر" })} value={Math.round(z.x - z.w / 2 - b.x0)} min={0} max={W} onChange={(v) => put(z, { x: b.x0 + (v as number) + z.w / 2 }, "x")} /><Length label={t({ en: "From the back wall", ar: "من الحائط الخلفي" })} value={Math.round(z.z - z.d / 2 - b.z0)} min={0} max={D} onChange={(v) => put(z, { z: b.z0 + (v as number) + z.d / 2 }, "z")} />
        <Length label={t({ en: "Raised by", ar: "مرتفع بمقدار" })} value={z.up} min={0} max={1200} onChange={(v) => put(z, { up: v as number }, "u")} />
        <Look1 title={t({ en: "Surface", ar: "السطح" })} look={z.look} only={["solid", "stone", "fabric", "other"]} onChange={(look, tag) => put(z, { look }, tag ? "l" : "")} /></div>)}
      <div className="flex flex-wrap gap-2"><button type="button" className="pro-b pro-line" disabled={zones.length > 19} onClick={() => add(0)}><Icon name="plus" />{t({ en: "Area with another floor", ar: "جزء بأرضية أخرى" })}</button><button type="button" className="pro-b pro-line" disabled={zones.length > 19} onClick={() => add(150)}><Icon name="plus" />{t({ en: "Raised platform", ar: "منصة مرتفعة" })}</button></div>
    </div>
  );
}

/** What is wrong with the room, where, and what cures it. Says so when nothing is. */
export function RoomCheck({ room, onRoom, onShow }: { room: Room; onRoom: SetRoom; onShow?: (x: { wall?: number; open?: string }) => void }) {
  const t = useT(), list = useMemo(() => examine(room), [room]);
  if (!list.length) return <p data-roomcheck="0" className="flex items-center gap-2"><Icon name="check" />{t({ en: "The room is closed, and every door and window fits.", ar: "الغرفة مغلقة، وكل باب وشباك في مكانه." })}</p>;
  return (
    <ul data-roomcheck={list.length} className="grid gap-3">{list.map((f) => <li key={f.key} data-flaw={f.key} className={`grid gap-1.5 border-s-2 ps-3 leading-snug ${f.level === "stop" ? "border-(--alert)" : "border-(--line)"}`}><p><span className={f.level === "stop" ? "font-medium text-(--alert)" : "text-(--dim)"}>{f.level === "stop" ? t({ en: "Must be put right. ", ar: "يجب تصحيحه. " }) : t({ en: "Worth a look. ", ar: "راجعه. " })}</span>{t(f.text)}</p>
      <div className="flex flex-wrap gap-1.5">{f.fixes.map((x) => <button key={x.label.en} type="button" data-cure className="pro-b pro-line" onClick={() => onRoom(x.room, "")}>{t(x.label)}</button>)}{onShow && (f.wall !== undefined || f.open) && <button type="button" className="pro-b" onClick={() => onShow({ wall: f.wall, open: f.open })}>{t({ en: "Show it", ar: "أرني" })}</button>}</div></li>)}</ul>
  );
}
