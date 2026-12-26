"use client";
import { useEffect, useMemo, useState, type ReactNode, type RefObject } from "react";
import type { L } from "@/lib/i18n";
import { Check, Choice, Icon, IconButton, Section, useSay, useT } from "./bits";
import { angles, fovOf, mmOf, moved, plainCam, standing, STOPS, type Angle, type Cam } from "./camera";
import { GuidePick, SIZES, type Guide } from "./Guides";
import LightSets from "./LightSets";
import type { Set_ } from "./modes";
import type { Item } from "./project";
import type { Room } from "./room";
import type { Stage } from "./stage";

const LENSES = [18, 24, 28, 35, 50, 70, 85, 100, 135];
/** A slider with its number beside its name. */
const Dial = ({ label, value, shown, min, max, step, onChange }: { label: string; value: number; shown: string; min: number; max: number; step: number; onChange: (v: number) => void }) => (
  <label className="grid gap-0.5"><span className="flex justify-between gap-3"><span className="text-(--dim)">{label}</span><span className="tabular-nums">{shown}</span></span><input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} className="h-6 w-full accent-(--go)" /></label>
);
type Props = {
  stage: RefObject<Stage | null>; items: Item[]; about: string[]; room: Room | null; cam: Cam; onCam: (c: Cam) => void; fov: number; onLens: (fov: number) => void; flat: boolean; onFlat: () => void; upright: boolean; onUpright: (on: boolean) => void;
  aiming: boolean; onAim: (on: boolean) => void; guide: Guide; size: string; onGuide: (x: { guide?: Guide; shape?: string }) => void; /** Goes to one of the nine places, with its lens, its opening and its doors. */ onAngle: (a: Angle) => void;
  onKeep: () => void; onRender: () => void; onClose: () => void; set: Set_; onSet: (s: Set_) => void; onRoom: (r: Room, tag?: string) => void; children?: ReactNode;
};
/** The product photographer's camera: where it stands, its lens, what is sharp, how the picture is developed and how it is framed. */
export default function Camera({ stage, items, about, room, cam, onCam, fov, onLens, flat, onFlat, upright, onUpright, aiming, onAim, guide, size, onGuide, onAngle, onKeep, onRender, onClose, set, onSet, onRoom }: Props) {
  const t = useT(), say = useSay(), [w, h] = size.split("x").map(Number), all = useMemo(() => angles(items, about, room, w / h), [items, about, room, w, h]), [at, setAt] = useState<ReturnType<typeof standing> | null>(null), [chosen, setChosen] = useState("");
  // The camera also moves by hand in the view, so its numbers are read from there
  useEffect(() => { const read = () => { const c = stage.current?.where(); if (c) setAt((o) => { const n = standing(c.at, c.to); return o && Math.abs(o.round - n.round) < 0.2 && Math.abs(o.up - n.up) < 2 && Math.abs(o.far - n.far) < 2 ? o : n; }); }; read(); const id = setInterval(read, 250); return () => clearInterval(id); }, [stage]);
  const step = (n: Partial<ReturnType<typeof standing>>) => { const s = stage.current, c = s?.where(); if (!s || !c) return; const p = moved(c.at, c.to, n); s.look(p, c.to, c.fov, 0); setAt(standing(p, c.to)); setChosen(""); };
  const degrees = (n: number) => `${n > 0 ? "+" : ""}${Math.round(n)}°`, signed = (n: number, d = 1) => `${n > 0 ? "+" : ""}${n.toFixed(d)}`, mm = mmOf(fov);
  return (
    <div className="flex h-full min-h-0 flex-col" data-photo>
      <div className="flex items-center justify-between border-b border-(--line) ps-4 pe-1"><h2 className="font-medium">{t({ en: "Camera", ar: "الكاميرا" })}</h2><IconButton icon="close" label={t({ en: "Put the camera away", ar: "أغلق الكاميرا" })} onClick={onClose} /></div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <Section title={t({ en: "Take it from", ar: "صوّرها من" })}>
          {all.length ? <div className="grid grid-cols-2 gap-1.5">{all.map((a) => <button key={a.id} type="button" data-angle={a.id} aria-pressed={chosen === a.id} className="pro-b pro-line !justify-start !whitespace-normal py-1.5 text-start leading-tight" onClick={() => { setChosen(a.id); onAngle(a); }}>{t(a.label)}</button>)}</div> : <p className="text-(--dim)">{t({ en: "Add a piece first, and nine places to photograph it from appear here.", ar: "أضف قطعة أولًا لتظهر هنا تسع زوايا لتصويرها." })}</p>}
          {at && <div className="mt-1 grid gap-2">
            <Dial label={t({ en: "Round it", ar: "الدوران حولها" })} value={Math.round(at.round)} shown={degrees(at.round)} min={-180} max={180} step={1} onChange={(round) => step({ round })} />
            <Dial label={t({ en: "Camera height", ar: "ارتفاع الكاميرا" })} value={Math.round(at.up)} shown={say(Math.round(at.up))} min={30} max={Math.max(2600, Math.ceil(at.up))} step={10} onChange={(up) => step({ up })} />
            <Dial label={t({ en: "Distance", ar: "المسافة" })} value={Math.round(at.far)} shown={say(Math.round(at.far))} min={250} max={Math.max(9000, Math.ceil(at.far))} step={10} onChange={(far) => step({ far })} />
          </div>}
          <Check label={t({ en: "Keep upright lines upright", ar: "حافظ على استقامة الخطوط الرأسية" })} value={upright} onChange={onUpright} />
          <Check label={t({ en: "Flat view, without perspective", ar: "منظر مسطح بلا منظور" })} value={flat} onChange={onFlat} />
          <button type="button" className="pro-b pro-line" onClick={onKeep}><Icon name="plus" />{t({ en: "Keep this view", ar: "احفظ هذا المنظر" })}</button>
        </Section>
        <Section title={t({ en: "Lens", ar: "العدسة" })}>
          <Dial label={t({ en: "Focal length", ar: "البعد البؤري" })} value={mm} shown={t({ en: `${mm} mm`, ar: `${mm} مم` })} min={18} max={135} step={1} onChange={(v) => onLens(fovOf(v))} />
          <div className="flex justify-between" role="group" aria-label={t({ en: "Usual lenses", ar: "العدسات المعتادة" })}>{LENSES.map((v) => <button key={v} type="button" aria-pressed={mm === v} className="pro-b !min-w-0 flex-1 !px-0 text-[13px] tabular-nums" onClick={() => onLens(fovOf(v))}>{v}</button>)}</div>
          <Choice label={t({ en: "Aperture", ar: "فتحة العدسة" })} value={String(cam.f)} of={STOPS.map((v): [string, string] => [String(v), v ? `f/${v}` : t({ en: "All sharp", ar: "كل شيء واضح" })])} onChange={(v) => onCam({ ...cam, f: +v })} disabled={flat} />
          {cam.f > 0 && !flat && <div className="grid gap-1.5"><button type="button" data-aim aria-pressed={aiming} className="pro-b pro-line" onClick={() => onAim(!aiming)}><Icon name="fit" />{t(aiming ? { en: "Now click what should be sharp", ar: "انقر الآن على ما تريده واضحًا" } : { en: "Choose what is sharp", ar: "اختر ما يكون واضحًا" })}</button>
            {cam.focus && <button type="button" className="cursor-pointer justify-self-start text-[13px] underline underline-offset-4" onClick={() => onCam({ ...cam, focus: null })}>{t({ en: "Back to the middle of the picture", ar: "ارجع إلى منتصف الصورة" })}</button>}</div>}
        </Section>
        <Section title={t({ en: "Exposure and colour", ar: "التعريض واللون" })} aside={(cam.ev || cam.warm || cam.punch) ? <button type="button" className="cursor-pointer text-[13px] underline underline-offset-4" onClick={() => onCam({ ...cam, ev: plainCam.ev, warm: plainCam.warm, punch: plainCam.punch })}>{t({ en: "Reset", ar: "إعادة الضبط" })}</button> : undefined}>
          <Dial label={t({ en: "Exposure", ar: "التعريض" })} value={cam.ev} shown={signed(cam.ev)} min={-2} max={2} step={0.1} onChange={(ev) => onCam({ ...cam, ev })} />
          <Dial label={t({ en: "White balance", ar: "توازن الأبيض" })} value={cam.warm} shown={t(cam.warm > 0.02 ? { en: "warmer", ar: "أدفأ" } : cam.warm < -0.02 ? { en: "cooler", ar: "أبرد" } : { en: "neutral", ar: "محايد" })} min={-1} max={1} step={0.05} onChange={(warm) => onCam({ ...cam, warm })} />
          <Dial label={t({ en: "Contrast", ar: "التباين" })} value={cam.punch} shown={signed(cam.punch)} min={-1} max={1} step={0.05} onChange={(punch) => onCam({ ...cam, punch })} />
        </Section>
        <Section title={t({ en: "Frame", ar: "الإطار" })}>
          <div className="grid gap-2 [--choice:178px]"><Choice label={t({ en: "Size", ar: "المقاس" })} value={size} of={SIZES.map(([v, l]): [string, string] => [v, t(l)])} onChange={(shape) => onGuide({ shape })} />
            <GuidePick value={guide} onChange={(g) => onGuide({ guide: g })} /></div>
        </Section>
        <Section title={t({ en: "Light", ar: "الإضاءة" })}><LightSets room={room} onRoom={onRoom} set={set} onSet={onSet} /></Section>
      </div>
      <div className="border-t border-(--line) p-3"><button type="button" className="pro-b pro-go w-full !min-h-11" onClick={onRender}><Icon name="photo" />{t({ en: "Presentation Render", ar: "تصوير للعرض" } as L)}</button></div>
    </div>
  );
}
