"use client";
import { Icon, useT } from "./bits";
import { backs, rigs, type LightSet, type Set_ } from "./modes";
import type { Room } from "./room";

type Props = { room: Room | null; onRoom: (r: Room, tag?: string) => void; set: Set_; onSet: (s: Set_) => void };
const FULL = (Object.keys(rigs) as LightSet[]).filter((k) => rigs[k].room), LONE = (Object.keys(rigs) as LightSet[]).filter((k) => !rigs[k].room);
/** Five finished set-ups of light. Round a single piece each one places its own softboxes and paper; in a room it sets the daylight, the lamps and the exposure. */
export default function LightSets({ room, onRoom, set, onSet }: Props) {
  const t = useT(), l = room?.light, on = (k: LightSet) => { const r = rigs[k].room; return room ? !!r && l!.preset === r.preset && l!.lamps === r.lamps && l!.warmth === r.warmth && l!.bright === r.bright : set.light === k; };
  const pick = (k: LightSet) => (room && l ? onRoom({ ...room, light: { ...l, ...rigs[k].room! } }) : onSet({ light: k, back: rigs[k].back }));
  return (
    <div className="grid gap-3">
      <ul className="grid gap-1.5">{FULL.map((k) => <li key={k}><button type="button" data-rig={k} aria-pressed={on(k)} onClick={() => pick(k)} className="pro-card grid w-full grid-cols-[92px_1fr] items-center gap-3 p-1.5 pe-3 text-start">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/images/studio/light-${k}${room ? "-room" : ""}.webp`} alt="" width={92} height={64} loading="lazy" className="h-16 w-[92px] object-cover" /><span className="min-w-0 leading-snug"><span className="block font-medium">{t(rigs[k].label)}</span>{!room && rigs[k].about && <span className="block text-[12.5px] text-(--dim)">{t(rigs[k].about!)}</span>}</span></button></li>)}</ul>
      {!room && <>
        <div><p className="mb-1.5 text-[13px] text-(--dim)">{t({ en: "One light only", ar: "ضوء واحد فقط" })}</p><div className="grid grid-cols-2 gap-1.5">{LONE.map((k) => <button key={k} type="button" data-rig={k} className="pro-b pro-line !whitespace-normal leading-tight" aria-pressed={on(k)} onClick={() => onSet({ ...set, light: k })}>{t(rigs[k].label)}</button>)}</div></div>
        <div><p className="mb-1.5 text-[13px] text-(--dim)">{t({ en: "Paper behind it", ar: "الورق خلفها" })}</p>
          <div className="flex flex-wrap gap-1.5">{backs.map(([c, name]) => <button key={c || "none"} type="button" title={t(name)} aria-label={t(name)} aria-pressed={set.back === c} data-back={c || "none"} onClick={() => onSet({ ...set, back: c })} className="grid h-9 w-9 cursor-pointer place-items-center border border-black/25 aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-(--mark)" style={{ background: c || undefined }}>{!c && <Icon name="close" />}</button>)}</div></div>
      </>}
    </div>
  );
}
