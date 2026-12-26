"use client";
import { Check, Choice, Icon, Num, Section, useT } from "./bits";
import { allLights, controls, hasLight, lit, place, places, TINTS, WHITES } from "./glow";
import { circuits, tapes } from "./lights";
import LightSets from "./LightSets";
import RoomLights from "./RoomLights";
import type { Set_ } from "./modes";
import { isProp, make, type Item, type Scene } from "./project";
import { Slide } from "./RoomPanel";
import type { Room } from "./room";

type Props = { items: Item[]; ids: string[]; room: Room | null; onTry: (s: Scene, label: string) => void; onRoom: (r: Room, tag?: string) => void; onNote: (s: string) => void; spare: number; onSpare: (n: number) => void; open: boolean; onDoors: () => void; set: Set_; onSet: (s: Set_) => void; /** The light of the room being edited. */ lamp: string | null; onLamp: (id: string | null) => void };
/** Fitted lighting for the whole design: where it goes, how it is switched, and what it needs behind the scenes. */
export default function Lights({ items, ids, room, onTry, onRoom, onNote, spare, onSpare, open, onDoors, set, onSet, lamp, onLamp }: Props) {
  const t = useT(), l = room?.light, shown = items.filter((i) => !i.hidden && !isProp(i)), rings = circuits(shown.map((i) => ({ id: i.id, parts: make(i).parts })), spare), some = shown.some(hasLight), only = ids.length ? ids : undefined;
  const all = (set: Parameters<typeof allLights>[1], label: string) => onTry({ items: allLights(items, set, only), room }, label);
  const flip = (n: number) => room && onRoom({ ...room, light: { ...room.light, off: l!.off?.includes(n) ? l!.off.filter((x) => x !== n) : [...(l!.off ?? []), n] } });
  const of = places.map((q) => ({ q, its: shown.filter((i) => (!only || only.includes(i.id)) && q.of(i)) })).filter((x) => x.its.length);
  return (
    <div className="h-full overflow-y-auto">
      <Section title={t({ en: "Kind of light", ar: "نوع الإضاءة" })}><LightSets room={room} onRoom={onRoom} set={set} onSet={onSet} /></Section>
      {room && <RoomLights room={room} onRoom={onRoom} chosen={lamp} onChosen={onLamp} onNote={onNote} />}
      <Section title={t({ en: "Lights inside the furniture", ar: "إضاءة داخل الأثاث" })}>
        <p className="text-(--dim)">{only ? t({ en: "Only for the pieces you have chosen.", ar: "للقطع المختارة فقط." }) : t({ en: "For the whole design. Choose pieces first to light only those.", ar: "للتصميم كله. اختر قطعًا أولًا لإضاءتها وحدها." })}</p>
        {!of.length && <p>{t({ en: "Add a cabinet, a wardrobe, shelves, a mirror or a bed, and the places it can carry light appear here.", ar: "أضف وحدة أو دولابًا أو أرففًا أو مرآة أو سريرًا لتظهر هنا أماكن الإضاءة الممكنة." })}</p>}
        <ul className="grid gap-1.5">{of.map(({ q, its }) => { const on = its.every((i) => lit(i, q)); return (
          <li key={q.id}><button type="button" data-light={q.id} aria-pressed={on} className="flex w-full cursor-pointer items-center gap-3 border border-(--line) px-3 py-2 text-start hover:bg-(--lift) aria-pressed:border-(--go) aria-pressed:bg-(--lift)" onClick={() => { const r = place(items, q, only); if (r.n) onTry({ items: r.items, room }, r.on ? t({ en: `${q.label.en}: light added`, ar: `${q.label.ar}: أُضيفت الإضاءة` }) : t({ en: `${q.label.en}: light removed`, ar: `${q.label.ar}: أُزيلت الإضاءة` })); else onNote(t({ en: "Those pieces are locked.", ar: "هذه القطع مقفلة." })); }}>
            <span className="min-w-0 flex-1 leading-tight"><span className="block">{t(q.label)}</span><span className="block text-[13px] text-(--dim)">{t(q.about)}</span></span><span className="text-[13px] tabular-nums text-(--dim)">{its.length}</span>{on && <Icon name="check" />}
          </button></li>); })}</ul>
      </Section>
      {some && <Section title={t({ en: "All fitted lights", ar: "كل الإضاءة المدمجة" })}>
        <Choice label={t({ en: "Colour of light", ar: "لون الضوء" })} value="" of={[["", t({ en: "Change to", ar: "غيّر إلى" })], ...WHITES.filter(([v]) => v !== "pick" && v !== "own").map(([v, en, ar]): [string, string] => [v, t({ en, ar })]), ...TINTS.map(([v, en, ar]): [string, string] => [v, t({ en, ar })])]} onChange={(v) => { if (v) all(v[0] === "#" ? { tone: "pick", tint: v, tape: "rgbw" } : { tone: v }, t({ en: "New colour of light", ar: "لون ضوء جديد" })); }} />
        <Choice label={t({ en: "Strip", ar: "الشريط" })} value="" of={[["", t({ en: "Change to", ar: "غيّر إلى" })], ...tapes.filter((x) => x.id !== "own").map((x): [string, string] => [x.id, t(x.label)])]} onChange={(v) => { if (v) all({ tape: v }, t({ en: "New strip everywhere", ar: "شريط جديد في كل مكان" })); }} />
        <Check label={t({ en: "Doors and drawers open", ar: "الأبواب والأدراج مفتوحة" })} value={open} onChange={onDoors} />
        {room && l && <Slide label={t({ en: "Dimmer", ar: "شدة الإضاءة" })} value={l.leds ?? 1} min={0} max={1} step={0.05} onChange={(leds) => onRoom({ ...room, light: { ...l, leds } }, "leds")} ends={[t({ en: "Off", ar: "مطفأة" }), t({ en: "Full", ar: "كاملة" })]} />}
        {room && l && <div className="grid grid-cols-2 gap-1.5"><button type="button" className="pro-b pro-line" aria-pressed={l.preset !== "evening"} onClick={() => onRoom({ ...room, light: { ...l, preset: "morning", lamps: false } })}>{t({ en: "See it by day", ar: "شاهدها نهارًا" })}</button><button type="button" className="pro-b pro-line" aria-pressed={l.preset === "evening"} onClick={() => onRoom({ ...room, light: { ...l, preset: "evening", lamps: true } })}>{t({ en: "See it at night", ar: "شاهدها ليلًا" })}</button></div>}
      </Section>}
      {rings.length > 0 && <Section title={t({ en: "Circuits and drivers", ar: "الدوائر والمحولات" })}>
        <ul className="grid gap-3">{rings.map((c) => <li key={c.ring} data-ring={c.ring} className="grid gap-0.5 border-s-2 border-(--line) ps-3">
          <div className="flex items-center justify-between"><strong className="font-medium">{t({ en: `Circuit ${c.ring}`, ar: `دائرة ${c.ring}` })}</strong>{room && <Check label={t({ en: "On", ar: "تعمل" })} value={!l?.off?.includes(c.ring)} onChange={() => flip(c.ring)} />}</div>
          <p className="text-(--dim)">{t({ en: `${c.runs} ${c.runs === 1 ? "light" : "lights"}${c.mm ? `, ${(c.mm / 1000).toFixed(1)} m of strip` : ""}, ${c.watts.toFixed(0)} W`, ar: `${c.runs} إضاءة${c.mm ? `، ${(c.mm / 1000).toFixed(1)} م شريط` : ""}، ${c.watts.toFixed(0)} وات` })}</p>
          <p className="text-(--dim)">{c.ctrl.map((x) => t(controls[x])).join(t({ en: ", ", ar: "، " }))}</p>
          {c.drivers.length > 0 && <p>{t({ en: `Driver: ${c.drivers.map((d) => `${d.qty > 1 ? `${d.qty} × ` : ""}${d.w} W, 24 V`).join(" and ")}`, ar: `المحول: ${c.drivers.map((d) => `${d.qty > 1 ? `${d.qty} × ` : ""}${d.w} وات، ٢٤ فولت`).join(" و")}` })}</p>}
          {c.mixed && <p className="text-(--alert)">{t({ en: "Lights on this circuit ask for different switches. Give them one switch, or separate circuits.", ar: "إضاءات هذه الدائرة تطلب مفاتيح مختلفة. اختر مفتاحًا واحدًا أو افصل الدوائر." })}</p>}
        </li>)}</ul>
        <Num label={t({ en: "Driver kept in reserve, %", ar: "نسبة الاحتياطي في المحول %" })} value={spare} min={0} max={60} onChange={onSpare} />
        <p className="text-[13px] text-(--dim)">{t({ en: "Strips, channels, covers, leads and drivers are counted in the hardware list, by the metre where they are sold that way. The figures plan the parts. A qualified electrician must check and connect the installation.", ar: "الشرائط والمجاري والأغطية والأسلاك والمحولات محسوبة في قائمة الإكسسوارات، وبالمتر لما يباع بالمتر. هذه الأرقام لتخطيط الكميات، ويجب أن يراجع التركيب ويوصله كهربائي مؤهل." })}</p>
      </Section>}
    </div>
  );
}
