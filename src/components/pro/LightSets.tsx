"use client";
import { Icon, useT } from "./bits";
import { backs, rigs, type LightSet, type Set_ } from "./modes";
import { lightAs, moodIds, moods, type MoodId } from "./moods";
import { Slide } from "./RoomPanel";
import type { Room } from "./room";

type Props = { room: Room | null; onRoom: (r: Room, tag?: string) => void; set: Set_; onSet: (s: Set_) => void };
/** Round a single piece the softboxes of a studio give the same mood; daylight kept its first name there, so that saved designs still open with it. */
const rigFor = (m: MoodId): LightSet => (m === "natural" ? "day" : m), LONE = (Object.keys(rigs) as LightSet[]).filter((k) => !moodIds.some((m) => rigFor(m) === k));
/** Twelve kinds of light. Round a single piece each one places its own softboxes and paper; in a room it sets the sky and the exposure and lays out real lights that can then be moved. */
export default function LightSets({ room, onRoom, set, onSet }: Props) {
  const t = useT(), pick = (m: MoodId) => (room ? onRoom(lightAs(room, m)) : onSet({ ...set, light: rigFor(m), back: rigs[rigFor(m)].back }));
  return (
    <div className="grid gap-3">
      <ul className="grid grid-cols-2 gap-1.5">{moodIds.map((m) => { const about = room ? moods[m].about : rigs[rigFor(m)].about!; return <li key={m} className="min-w-0"><button type="button" data-rig={rigFor(m)} title={t(about)} aria-pressed={room ? room.light.mood === m : set.light === rigFor(m)} onClick={() => pick(m)} className="pro-card grid h-full w-full content-start gap-1.5 p-1.5 text-start">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/images/studio/light-${rigFor(m)}${room ? "-room" : ""}.webp`} alt="" width={138} height={96} loading="lazy" className="aspect-[23/16] w-full object-cover" /><span className="px-0.5 leading-snug">{t(moods[m].label)}</span></button></li>; })}</ul>
      {room ? room.light.mood && room.light.mood in moods && <p className="text-[13px] text-(--dim)">{t(moods[room.light.mood as MoodId].about)}.</p> : <>
        <Slide label={t({ en: "Turn the lights round the piece", ar: "أدر الإضاءة حول القطعة" })} value={set.turn ?? 0} min={-180} max={180} step={5} onChange={(turn) => onSet({ ...set, turn })} ends={["-180°", "180°"]} />
        <Slide label={t({ en: "Strength", ar: "القوة" })} value={set.power ?? 0} min={-2} max={2} step={0.1} onChange={(power) => onSet({ ...set, power })} ends={[t({ en: "Dimmer", ar: "أخفت" }), t({ en: "Stronger", ar: "أقوى" })]} />
        <div><p className="mb-1.5 text-[13px] text-(--dim)">{t({ en: "One light only", ar: "ضوء واحد فقط" })}</p><div className="grid grid-cols-2 gap-1.5">{LONE.map((k) => <button key={k} type="button" data-rig={k} className="pro-b pro-line !whitespace-normal leading-tight" aria-pressed={set.light === k} onClick={() => onSet({ ...set, light: k })}>{t(rigs[k].label)}</button>)}</div></div>
        <div><p className="mb-1.5 text-[13px] text-(--dim)">{t({ en: "Paper behind it", ar: "الورق خلفها" })}</p>
          <div className="flex flex-wrap gap-1.5">{backs.map(([c, name]) => <button key={c || "none"} type="button" title={t(name)} aria-label={t(name)} aria-pressed={set.back === c} data-back={c || "none"} onClick={() => onSet({ ...set, back: c })} className="grid h-9 w-9 cursor-pointer place-items-center border border-black/25 aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-(--mark)" style={{ background: c || undefined }}>{!c && <Icon name="close" />}</button>)}</div></div>
      </>}
    </div>
  );
}
