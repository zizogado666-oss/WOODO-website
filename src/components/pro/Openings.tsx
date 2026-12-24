"use client";
import { Check, Choice, Icon, IconButton, Length, useSay, useT } from "./bits";
import { fitOpening, isDoor, newOpening, openKinds, wallsOf, type Opening, type OpenKind, type Room } from "./room";

export type SetRoom = (r: Room, tag?: string) => void;
/** Buttons that add a door or window to the wall with the most free space, or to the chosen one. */
export function AddOpening({ room, wall, onRoom, onAdded, onNote }: { room: Room; wall?: number; onRoom: SetRoom; onAdded: (id: string) => void; onNote: (s: string) => void }) {
  const t = useT();
  return <div className="grid grid-cols-2 gap-2">{(Object.keys(openKinds) as OpenKind[]).map((k) => <button key={k} type="button" className="pro-b pro-line !justify-start" onClick={() => { const o = newOpening(room, k, wall); if (!o) return onNote(t({ en: "No wall has enough free space for that.", ar: "لا يوجد حائط به مساحة كافية لذلك." })); onRoom({ ...room, open: [...room.open, o] }); onAdded(o.id); }}><Icon name="plus" />{t(openKinds[k].label)}</button>)}</div>;
}
export function OpeningFields({ room, o, onRoom, onGone, ajar, onSwing }: { room: Room; o: Opening; onRoom: SetRoom; onGone: () => void; ajar?: boolean; onSwing?: () => void }) {
  const t = useT(), say = useSay(), wall = wallsOf(room)[o.wall], set = (x: Partial<Opening>, tag: string) => { const f = fitOpening(room, { ...o, ...x }); if (f) onRoom({ ...room, open: room.open.map((y) => (y.id === o.id ? f : y)) }, `open${o.id}${tag}`); }, from = o.at - o.w / 2;
  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between"><h3 className="font-medium">{t(openKinds[o.kind].label)}</h3><IconButton icon="bin" label={t({ en: `Remove this ${openKinds[o.kind].label.en.toLowerCase()}`, ar: `احذف ${openKinds[o.kind].label.ar}` })} onClick={() => { onRoom({ ...room, open: room.open.filter((x) => x.id !== o.id) }); onGone(); }} /></div>
      <Length label={t({ en: "Width", ar: "العرض" })} value={o.w} min={300} max={wall.len - 120} onChange={(v) => set({ w: v as number }, "w")} />
      <Length label={t({ en: "Height", ar: "الارتفاع" })} value={o.h} min={300} max={room.h - 40} onChange={(v) => set({ h: v as number }, "h")} />
      {o.kind === "window" && <Length label={t({ en: "Sill above the floor", ar: "ارتفاع الجلسة عن الأرض" })} value={o.sill} min={0} max={room.h - 400} onChange={(v) => set({ sill: v as number }, "s")} />}
      <Length label={t({ en: "From the wall’s left end", ar: "من بداية الحائط يسارًا" })} value={from} min={60} max={wall.len - o.w - 60} onChange={(v) => set({ at: (v as number) + o.w / 2 }, "a")} />
      <Choice label={t({ en: "In wall", ar: "على حائط" })} value={`${o.wall}`} of={wallsOf(room).map((w) => [`${w.i}`, `${w.i + 1} (${say(w.len)})`])} onChange={(v) => set({ wall: +v, at: wallsOf(room)[+v].len / 2 }, "")} />
      {isDoor(o) && <>{o.kind === "door" && <Choice label={t({ en: "Hinges on the", ar: "المفصلات على" })} value={o.hinge} of={[["left", t({ en: "Left", ar: "اليسار" })], ["right", t({ en: "Right", ar: "اليمين" })]]} onChange={(hinge) => set({ hinge }, "")} />}<Choice label={t({ en: "Opens", ar: "يفتح" })} value={o.swing} of={[["in", t({ en: "Into the room", ar: "للداخل" })], ["out", t({ en: "Outwards", ar: "للخارج" })]]} onChange={(swing) => set({ swing }, "")} />{onSwing && <Check label={t({ en: "Show it open", ar: "اعرضه مفتوحًا" })} value={!!ajar} onChange={onSwing} />}</>}
    </div>
  );
}
