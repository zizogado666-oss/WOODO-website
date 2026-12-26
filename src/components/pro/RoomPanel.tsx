"use client";
import { Check, Choice, Icon, Length, Section, useSay, useT } from "./bits";
import { AddOpening, OpeningFields, type SetRoom } from "./Openings";
import { Look1 } from "./Properties";
import { area, bounds, openKinds, refit, sizeTo, skies, sunTurn, wallsOf, type Room, type Skirt } from "./room";
import { examine } from "./roomcheck";
import { FloorFields, RoofFields, RoomCheck, WallList } from "./RoomParts";
import { kindLabel } from "./rooms";
import type { Look } from "./materials";
import { styleOf, styles } from "./styles";
import { useEffect, useMemo, useRef, type ReactNode } from "react";

export const Slide = ({ label, value, min, max, step, onChange, ends }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; ends: [string, string] }) => (
  <label className="grid gap-0.5 text-(--dim)">{label}<input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} className="h-6 w-full accent-(--go)" /><span className="flex justify-between text-[12px]"><span>{ends[0]}</span><span>{ends[1]}</span></span></label>
);
type Props = { room: Room; onRoom: SetRoom; chosen: string | null; onChosen: (id: string | null) => void; ajar: string[]; onSwing: (id: string) => void; onPlan: () => void; /** The wall chosen on the plan or in the list. */ wall: number | null; onWall: (i: number | null) => void; onRestyle: (id: string) => void; onLeave: () => void; onNote: (s: string) => void; /** The bathroom tools, when this is a bathroom. */ bath?: ReactNode };
/** Everything about the room itself: light, surfaces, walls, doors and windows. */
export default function RoomPanel({ room, onRoom, chosen, onChosen, ajar, onSwing, onPlan, wall, onWall, onRestyle, onLeave, onNote, bath }: Props) {
  const t = useT(), say = useSay(), b = bounds(room.pts), w = b.x1 - b.x0, d = b.z1 - b.z0, l = room.light, open = room.open.find((o) => o.id === chosen), spot = useRef<HTMLDivElement>(null), flaws = useMemo(() => examine(room), [room]);
  const light = (x: Partial<Room["light"]>, tag = "") => onRoom({ ...room, light: { ...l, ...x } }, tag), size = (nw: number, nd: number) => onRoom(refit({ ...room, pts: sizeTo(room.pts, nw, nd) }), "size");
  useEffect(() => { if (chosen) spot.current?.scrollIntoView({ block: "nearest" }); }, [chosen]);
  const surface = (title: string, look: Look, on: (l: Look) => Partial<Room>, only: Parameters<typeof Look1>[0]["only"], tag: string) => <Look1 title={title} look={look} only={only} onChange={(x, k) => onRoom({ ...room, ...on(x) }, k && tag)} />;
  return (
    <div className="h-full overflow-y-auto">
      {open && <div ref={spot} className="border-b border-(--line) p-4 shadow-[inset_3px_0_0_var(--mark)]"><OpeningFields room={room} o={open} onRoom={onRoom} onGone={() => onChosen(null)} ajar={ajar.includes(open.id)} onSwing={() => onSwing(open.id)} /></div>}
      {bath}
      <Section title={t(kindLabel(room))} aside={<button type="button" className="pro-b pro-line" data-edit-plan onClick={onPlan}>{t({ en: "Edit the plan", ar: "عدّل المسقط" })}</button>}>
        <Length label={t({ en: "Length", ar: "الطول" })} value={w} min={900} max={30000} onChange={(v) => size(v as number, d)} />
        <Length label={t({ en: "Width", ar: "العرض" })} value={d} min={900} max={30000} onChange={(v) => size(w, v as number)} />
        <Length label={t({ en: "Ceiling height", ar: "ارتفاع السقف" })} value={room.h} min={2000} max={8000} onChange={(v) => onRoom(refit({ ...room, h: v as number }), "h")} />
        <p className="flex justify-between"><span className="text-(--dim)">{t({ en: "Floor area", ar: "مساحة الأرضية" })}</span><span className="tabular-nums">{(area(room.pts) / 1e6).toFixed(1)} {t({ en: "m²", ar: "م²" })}</span></p>
        <Choice label={t({ en: "Style", ar: "الطراز" })} value={room.style} of={styles.map((s) => [s.id, t(s.label)])} onChange={onRestyle} />
        <Length label={t({ en: "Wall thickness", ar: "سُمك الحائط" })} value={room.wall} min={50} max={600} onChange={(v) => onRoom({ ...room, wall: v as number }, "wallt")} />
        {flaws.length > 0 && <RoomCheck room={room} onRoom={onRoom} onShow={(x) => (x.open ? onChosen(x.open) : onWall(x.wall ?? null))} />}
        <button type="button" className="pro-b pro-line" onClick={onLeave}><Icon name="box" />{t({ en: "Take the room away", ar: "أزل الغرفة" })}</button>
      </Section>
      <Section title={t({ en: "Each wall", ar: "كل حائط" })}><WallList room={room} wall={wall} onWall={onWall} onRoom={onRoom} onNote={onNote} /></Section>
      <Section title={t({ en: "Doors and windows", ar: "الأبواب والشبابيك" })}>
        {room.open.length > 0 && <ul>{room.open.map((o) => <li key={o.id}><button type="button" aria-pressed={o.id === chosen} onClick={() => onChosen(o.id === chosen ? null : o.id)} className="flex min-h-9 w-full cursor-pointer items-center justify-between text-start aria-pressed:text-(--mark)"><span>{t(openKinds[o.kind].label)}</span><span className="text-(--dim) tabular-nums">{say(o.w)}</span></button></li>)}</ul>}
        <AddOpening room={room} onRoom={onRoom} onAdded={onChosen} onNote={onNote} />
      </Section>
      <Section title={t({ en: "Ceiling", ar: "السقف" })}><RoofFields room={room} onRoom={onRoom} /></Section>
      <Section title={t({ en: "Floor", ar: "الأرضية" })}><FloorFields room={room} onRoom={onRoom} /></Section>
      <Section title={t({ en: "Surfaces", ar: "الأسطح" })}>
        {!bath && surface(t({ en: "Floor", ar: "الأرضية" }), room.floor, (floor) => ({ floor }), ["solid", "stone"], "floor")}
        {!bath && surface(t({ en: "Walls", ar: "الحوائط" }), room.walls, (walls) => ({ walls }), ["other", "stone", "sheet"], "walls")}
        {!bath && room.accent && surface(t({ en: "Feature wall", ar: "الحائط المميز" }), room.accent.look, (look) => ({ accent: { ...room.accent!, look } }), ["other", "sheet", "stone", "fabric"], "accent")}
        {surface(t({ en: "Ceiling", ar: "السقف" }), room.ceiling, (ceiling) => ({ ceiling }), ["other", "sheet"], "ceiling")}
        {!bath && <Choice label={t({ en: "Feature wall", ar: "الحائط المميز" })} value={room.accent ? `${room.accent.wall}` : "none"} of={[["none", t({ en: "None", ar: "بدون" })], ...wallsOf(room).map((x): [string, string] => [`${x.i}`, `${t({ en: "Wall", ar: "حائط" })} ${x.i + 1}`])]} onChange={(v) => onRoom({ ...room, accent: v === "none" ? null : { wall: +v, look: room.accent?.look ?? styleOf(room.style).accent ?? { m: "plaster", f: "raw", c: "#b98564" } } })} />}
        <Choice<Skirt> label={t({ en: "Skirting", ar: "الوزرة" })} value={room.skirt} of={[["none", t({ en: "None", ar: "بدون" })], ["low", t({ en: "Low", ar: "منخفضة" })], ["tall", t({ en: "Tall", ar: "عالية" })]]} onChange={(skirt) => onRoom({ ...room, skirt })} />
      </Section>
      <Section title={t({ en: "Light", ar: "الإضاءة" })}>
        <div className="grid grid-cols-2 gap-1.5">{skies.map((s) => <button key={s.id} type="button" data-sky={s.id} aria-pressed={l.preset === s.id} onClick={() => light({ preset: s.id, lamps: s.lamps })} className="flex min-h-9 cursor-pointer items-center gap-2 pe-2 text-start leading-tight aria-pressed:bg-(--lift) aria-pressed:shadow-[inset_0_-2px_0_var(--go)]"><span aria-hidden className="h-9 w-7 shrink-0" style={{ background: `linear-gradient(${s.top}, ${s.low})` }} />{t(s.label)}</button>)}</div>
        <Check label={t({ en: "Lamps on", ar: "الإضاءة مشغلة" })} value={l.lamps} onChange={(lamps) => light({ lamps })} />
        <Slide label={t({ en: "Sun comes from", ar: "اتجاه الشمس" })} value={Math.round(sunTurn(room))} min={0} max={360} step={5} onChange={(turn) => light({ turn }, "sun")} ends={l.turn === null ? [t({ en: "Set to your largest window", ar: "مضبوط على أكبر شباك" }), ""] : ["0°", "360°"]} />
        {l.turn !== null && <button type="button" className="cursor-pointer justify-self-start underline underline-offset-4" onClick={() => light({ turn: null })}>{t({ en: "Point it at the largest window", ar: "وجّهها إلى أكبر شباك" })}</button>}
        <Slide label={t({ en: "Brightness", ar: "السطوع" })} value={l.bright} min={-1} max={1} step={0.05} onChange={(bright) => light({ bright }, "bright")} ends={[t({ en: "Darker", ar: "أغمق" }), t({ en: "Brighter", ar: "أفتح" })]} />
        <Slide label={t({ en: "Colour of the light", ar: "لون الإضاءة" })} value={l.warmth} min={-1} max={1} step={0.05} onChange={(warmth) => light({ warmth }, "warmth")} ends={[t({ en: "Cooler", ar: "أبرد" }), t({ en: "Warmer", ar: "أدفأ" })]} />
      </Section>
    </div>
  );
}
