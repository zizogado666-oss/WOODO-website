"use client";
import type { L } from "@/lib/i18n";
import { Check, Choice, Icon, IconButton, Length, useSay, useT } from "./bits";
import { changeOpening, dropOpening, isDoor, isGlass, openKinds, putOpening, wallsOf, type Opening, type OpenKind, type Pane, type Room } from "./room";
import { Look1 } from "./Properties";

export type SetRoom = (r: Room, tag?: string) => void;
const GROUPS: ["door" | "window" | "other", L][] = [["door", { en: "Doors", ar: "أبواب" }], ["window", { en: "Windows", ar: "شبابيك" }], ["other", { en: "Openings", ar: "فتحات" }]];
const GLASS: [Pane, L][] = [["clear", { en: "Clear", ar: "شفاف" }], ["frost", { en: "Frosted", ar: "مصنفر" }], ["reeded", { en: "Fluted", ar: "مضلع" }], ["bronze", { en: "Bronze", ar: "برونز" }], ["none", { en: "No glass", ar: "بدون زجاج" }]];
/** Buttons that add a door or window to the wall with the most free space, or to the chosen one. */
export function AddOpening({ room, wall, onRoom, onAdded, onNote }: { room: Room; wall?: number; onRoom: SetRoom; onAdded: (id: string) => void; onNote: (s: string) => void }) {
  const t = useT(), add = (k: OpenKind) => { const x = putOpening(room, k, wall); if (!x) return onNote(k === "corner" ? t({ en: "A corner window needs 1.3 m free on both sides of a corner.", ar: "شباك الزاوية يحتاج ١٫٣ م خالية على جانبي الركن." }) : t({ en: wall === undefined ? "No wall has enough free space for that." : `Wall ${wall + 1} has not enough free space for that.`, ar: wall === undefined ? "لا يوجد حائط به مساحة كافية لذلك." : `لا توجد مساحة كافية لذلك على حائط ${wall + 1}.` })); onRoom(x.room); onAdded(x.id); };
  return <div className="grid gap-3">{GROUPS.map(([g, l]) => <div key={g} role="group" aria-label={t(l)} className="grid gap-1.5"><span className="text-(--dim)">{t(l)}</span><div className="grid grid-cols-2 gap-1.5">{(Object.keys(openKinds) as OpenKind[]).filter((k) => openKinds[k].group === g).map((k) => <button key={k} type="button" data-open={k} className="pro-b pro-line !h-auto !justify-start !whitespace-normal !py-1.5 text-start !leading-tight" onClick={() => add(k)}><Icon name="plus" />{t(openKinds[k].label)}</button>)}</div></div>)}</div>;
}
/** Everything about one door, window or opening. Values that would not fit are held at the nearest that does. */
export function OpeningFields({ room, o, onRoom, onGone, ajar, onSwing }: { room: Room; o: Opening; onRoom: SetRoom; onGone: () => void; ajar?: boolean; onSwing?: () => void }) {
  const t = useT(), say = useSay(), k = openKinds[o.kind], wall = wallsOf(room)[o.wall], door = k.group === "door", glass = isGlass(o), from = o.at - o.w / 2, sideways = ["door", "slide", "pocket", "fold"].includes(o.kind);
  const set = (x: Partial<Opening>, tag: string) => { const next = changeOpening(room, o, x); if (next) onRoom(next, tag && `open${o.id}${tag}`); };
  return (
    <div className="grid gap-2" data-opening={o.kind}>
      <div className="flex items-center justify-between"><h3 className="font-medium">{t(k.label)}</h3><IconButton icon="bin" label={t({ en: `Remove this ${k.label.en.toLowerCase()}`, ar: `احذف ${k.label.ar}` })} onClick={() => { onRoom(dropOpening(room, o)); onGone(); }} /></div>
      <Length label={t({ en: "Width", ar: "العرض" })} value={o.w} min={o.kind === "niche" || o.kind === "hole" ? 100 : 300} max={wall.len - 120} onChange={(v) => set({ w: v as number }, "w")} />
      <Length label={t({ en: "Height", ar: "الارتفاع" })} value={o.h} min={100} max={room.h - 40} onChange={(v) => set({ h: v as number }, "h")} />
      {(!door || o.sill > 0) && <Length label={t({ en: "Sill above the floor", ar: "ارتفاع الجلسة عن الأرض" })} value={o.sill} min={0} max={room.h - 400} onChange={(v) => set({ sill: v as number }, "s")} />}
      {o.kind === "niche" && <><Length label={t({ en: "Depth", ar: "العمق" })} value={o.deep ?? 110} min={30} max={500} onChange={(v) => set({ deep: v as number }, "p")} /><Check label={t({ en: "Light in its top", ar: "إضاءة أعلاه" })} value={!!o.lit} onChange={(lit) => set({ lit: lit || undefined }, "")} /></>}
      {!o.join && <Length label={t({ en: "From the wall’s left end", ar: "من بداية الحائط يسارًا" })} value={from} min={60} max={wall.len - o.w - 60} onChange={(v) => set({ at: (v as number) + o.w / 2 }, "a")} />}
      <Choice label={o.join ? t({ en: "At the end of wall", ar: "في نهاية حائط" }) : t({ en: "In wall", ar: "على حائط" })} value={`${o.wall}`} of={wallsOf(room).map((w) => [`${w.i}`, `${w.i + 1} (${say(w.len)})`])} onChange={(v) => set({ wall: +v, at: o.join ? wallsOf(room)[+v].len : wallsOf(room)[+v].len / 2 }, "")} />
      {o.kind !== "niche" && o.kind !== "arch" && <Length label={t({ en: "Width of the frame", ar: "عرض الحلق" })} value={o.frame ?? (glass ? 52 : door ? 40 : 25)} min={15} max={200} onChange={(v) => set({ frame: v as number }, "f")} />}
      {(glass || o.kind === "fold") && <Choice label={o.kind === "fold" ? t({ en: "Leaves", ar: "عدد الدرف" }) : t({ en: "Panes", ar: "عدد الألواح" })} value={`${o.panes ?? 0}`} of={[["0", t({ en: "Usual for this width", ar: "المعتاد لهذا العرض" })], ...(o.kind === "fold" ? [2, 4, 6, 8] : [1, 2, 3, 4, 5, 6]).map((n): [string, string] => [`${n}`, `${n}`])]} onChange={(v) => set({ panes: +v || undefined }, "")} />}
      {(glass || door) && <Choice<Pane> label={t({ en: "Glass", ar: "الزجاج" })} value={o.glass ?? (glass ? "clear" : "none")} of={GLASS.map(([v, l]) => [v, t(l)])} onChange={(v) => set({ glass: v }, "")} />}
      {isDoor(o) && <Choice label={t({ en: "Opens", ar: "يفتح" })} value={o.swing} of={[["in", t({ en: "Into the room", ar: "للداخل" })], ["out", t({ en: "Outwards", ar: "للخارج" })]]} onChange={(swing) => set({ swing }, "")} />}
      {sideways && <Choice label={o.kind === "door" ? t({ en: "Hinges on the", ar: "المفصلات على" }) : t({ en: "Slides to the", ar: "ينزلق إلى" })} value={o.hinge} of={[["left", t({ en: "Left", ar: "اليسار" })], ["right", t({ en: "Right", ar: "اليمين" })]]} onChange={(hinge) => set({ hinge }, "")} />}
      <Look1 title={o.kind === "niche" ? t({ en: "Lining", ar: "التكسية" }) : t({ en: "Material of the frame", ar: "خامة الحلق" })} look={o.look ?? (o.kind === "niche" ? room.walls : { m: "mdf", f: "paint", c: "#f1ede5" })} only={["solid", "sheet", "metal", "stone", "other"]} onChange={(look, tag) => set({ look }, tag ? "l" : "")} />
      {door && !glass && onSwing && <Check label={t({ en: "Show it open", ar: "اعرضه مفتوحًا" })} value={!!ajar} onChange={onSwing} />}
    </div>
  );
}
