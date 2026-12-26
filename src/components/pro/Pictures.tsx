"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import type { L } from "@/lib/i18n";
import Modal from "../Modal";
import { Choice, useT } from "./bits";
import { Head } from "./Dialogs";
import { GuideLines, GuidePick, SIZES, type Guide } from "./Guides";
import { leftText, type Order, type useRender } from "./Render";
import { film, filmType, tour, turntable, type Frame } from "./film";
import type { Project } from "./project";
import type { Stage, ViewName } from "./stage";
import { shots } from "./views";

const GROUNDS: [string, L][] = [["#dedbd5", { en: "Lime plaster", ar: "جير فاتح" }], ["#ffffff", { en: "White", ar: "أبيض" }], ["#b9b2a4", { en: "Stone", ar: "حجري" }], ["#2a211a", { en: "Dark walnut", ar: "جوز داكن" }]];
/** What the numbers mean: exposures of the live drawing, or (r) how many times every ray of light is followed. */
export const CARE: [string, L, L][] = [["24", { en: "Fast Preview", ar: "معاينة سريعة" }, { en: "A few seconds. To judge the framing.", ar: "ثوانٍ قليلة، للحكم على التكوين." }], ["80", { en: "High Quality", ar: "جودة عالية" }, { en: "The live view with smoother shadows.", ar: "العرض المباشر بظلال أنعم." }], ["r100", { en: "Photorealistic", ar: "واقعية كالصور" }, { en: "Follows real rays of light: true reflections, glass and light strips.", ar: "تتبع أشعة ضوء حقيقية: انعكاسات وزجاج وشرائط إضاءة واقعية." }], ["r420", { en: "Presentation Render", ar: "تصوير للعرض" }, { en: "The finest there is, for print and catalogues. It keeps drawing while you go on designing.", ar: "أدق جودة، للطباعة والكتالوج. يستمر الرسم بينما تكمل التصميم." }]];
export const TYPES: [string, string][] = [["image/png", "PNG"], ["image/jpeg", "JPG"], ["image/webp", "WebP"]];
const ANGLES: [ViewName, L][] = [["iso", { en: "Corner", ar: "زاوية" }], ["front", { en: "Front", ar: "أمام" }], ["left", { en: "Side", ar: "جانب" }], ["back", { en: "Back", ar: "خلف" }]];
type Props = { project: Project; stage: RefObject<Stage | null>; guide: Guide; size: string; onGuide: (x: { guide?: Guide; shape?: string }) => void; onClose: () => void; studio: ReturnType<typeof useRender>; /** What the owner likes to start with. */ first: { care: string; type: string }; /** Opened from the camera: starts at the finest quality. */ best: boolean; /** Hands over a finished file: its address, its ending, and what it shows. */ onSave: (url: string | Blob, ext: string, what?: string) => void };
/** Still pictures and short films of the design, drawn in the browser. */
export default function Pictures({ project, stage, guide, size, onGuide, onClose, studio, best, first, onSave }: Props) {
  const t = useT(), { room, items } = project, [kind, setKind] = useState<"one" | "all" | "film">("one"), [bg, setBg] = useState("#dedbd5"), [care, setCare] = useState(first.care[0] === "r" ? (stage.current?.traces ? first.care : "80") : best && stage.current?.traces ? "r420" : first.care), [type, setType] = useState(first.type), [secs, setSecs] = useState("8"), [look, setLook] = useState(""), [done, setDone] = useState<number | null>(null), [note, setNote] = useState("");
  const [w, h] = size.split("x").map(Number), title = t({ en: "Pictures and film", ar: "صور وفيديو" }), stop = useRef<AbortController | null>(null), views = room ? shots(items, room).slice(0, 6) : [], canFilm = filmType() !== null;
  useEffect(() => setLook(stage.current?.shot(720, Math.round((720 * h) / w), bg, "image/jpeg", 0.9, 20, 2500) ?? ""), [stage, w, h, bg]);
  useEffect(() => () => stop.current?.abort(), []);
  const run = async (job: (s: Stage, stop: AbortSignal) => Promise<void>) => {
    const s = stage.current; if (!s || done !== null) return; const home = s.where(), c = (stop.current = new AbortController()); setNote(""); setDone(0);
    try { await job(s, c.signal); } catch { setNote(t({ en: "The browser could not finish this. A smaller size usually works.", ar: "لم يتمكن المتصفح من الإكمال. المقاس الأصغر يعمل غالبًا." })); } finally { s.rest(); s.look(home.at, home.to, home.fov, 0); setDone(null); }
  };
  const ext = TYPES.find(([k]) => k === type)![1].toLowerCase();
  const backdrop = room ? "#dedbd5" : bg, traced = care[0] === "r", most = stage.current?.most ?? 4096;
  const trace = () => { const base = { w, h, bg: backdrop, type, passes: +care.slice(1) }, s = stage.current; if (!s) return; if (kind === "one") return void studio.start([base]); const home = s.where(); const list: Order[] = room ? views.map((v) => ({ ...base, name: v.label, from: v })) : ANGLES.map(([v, name]) => { s.view(v, true); return { ...base, name, from: s.where() }; }); s.look(home.at, home.to, home.fov, 0); void studio.start(list); };
  const stills = () => run(async (s, sig) => {
    const list: { name?: L; go?: () => void }[] = kind === "one" ? [{}] : room ? views.map((v) => ({ name: v.label, go: () => s.look(v.at, v.to, v.fov, 0) })) : ANGLES.map(([v, name]) => ({ name, go: () => s.view(v, true) }));
    for (const [i, x] of list.entries()) { x.go?.(); const url = await s.still(w, h, bg, type, +care, (k) => setDone((i + k) / list.length), sig); if (!url) return; onSave(url, ext, x.name && t(x.name)); }
  });
  const movie = () => run(async (s, sig) => {
    const fps = 24, n = +secs * fps, W = Math.min(w, 1920) & ~1, H = Math.round((Math.min(w, 1920) * h) / w) & ~1, cam = s.where(), frames: Frame[] = room ? tour(views, n) : turntable(cam, n), each = room ? Math.floor(n / Math.max(1, views.length)) : n; let i = 0;
    const out = await film(frames, (f) => s.frame(f, W, H, bg, room ? 12 : 10, i++ % each > 0), W, H, fps, setDone, sig); if (out) onSave(out, out.type.includes("mp4") ? "mp4" : "webm");
  });
  const now = studio.now, busy = done !== null || !!now;
  return (
    <Modal label={title} onClose={onClose} className="">
      <Head title={title} onClose={onClose} />
      <div className="grid gap-5 p-5 min-[700px]:grid-cols-[1fr_290px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {(now?.look || look) && <div className="relative mx-auto w-fit self-start"><img src={now?.look || look} alt={t({ en: "Preview of the picture", ar: "معاينة الصورة" })} className="block max-h-[56vh] max-w-full" />{guide && <GuideLines guide={guide} />}</div>}
        <div className="grid content-start gap-3 [--choice:180px]">
          <div role="group" aria-label={t({ en: "What to make", ar: "ماذا تريد" })} className="grid gap-1.5">{([["one", { en: "This view", ar: "هذا المنظر" }], ["all", room ? { en: `Every view of the room (${views.length})`, ar: `كل مناظر الغرفة (${views.length})` } : { en: "Four catalogue angles", ar: "أربع زوايا كتالوج" }], ["film", room ? { en: "A film through the room", ar: "فيديو داخل الغرفة" } : { en: "A film once round it", ar: "فيديو يدور حولها" }]] as ["one" | "all" | "film", L][]).map(([k, l]) => <button key={k} type="button" data-make={k} aria-pressed={kind === k} disabled={busy || (k === "film" && !canFilm)} onClick={() => setKind(k)} className="pro-b pro-line !justify-start">{t(l)}</button>)}</div>
          {!canFilm && <p className="text-[13px] text-(--dim)">{t({ en: "This browser cannot record film. Chrome, Edge and Safari can.", ar: "هذا المتصفح لا يسجل الفيديو. كروم وإيدج وسفاري يمكنها ذلك." })}</p>}
          <Choice label={t({ en: "Size", ar: "المقاس" })} value={size} of={SIZES.filter(([v]) => (kind !== "film" || !["3840x2160", "2560x1440"].includes(v)) && Math.max(...v.split("x").map(Number)) <= most).map(([v, l]) => [v, t(l)])} onChange={(shape) => onGuide({ shape })} disabled={busy} />
          <GuidePick value={guide} onChange={(g) => onGuide({ guide: g })} disabled={busy} />
          {kind === "film" ? <Choice label={t({ en: "Length", ar: "المدة" })} value={secs} of={["6", "8", "12", "18"].map((s) => [s, t({ en: `${s} seconds`, ar: `${s} ${+s > 10 ? "ثانية" : "ثوانٍ"}` })])} onChange={setSecs} disabled={busy} /> : <><Choice label={t({ en: "Quality", ar: "الجودة" })} value={care} of={CARE.filter(([v]) => v[0] !== "r" || stage.current?.traces).map(([v, l]) => [v, t(l)])} onChange={setCare} disabled={busy} /><p data-care className="-mt-1 text-[13px] leading-snug text-(--dim)">{t(CARE.find(([v]) => v === care)![2])}</p><Choice label={t({ en: "File", ar: "الملف" })} value={type} of={TYPES} onChange={setType} disabled={busy} /></>}
          {!room && <Choice label={t({ en: "Background", ar: "الخلفية" })} value={bg} of={GROUNDS.map(([v, l]) => [v, t(l)])} onChange={setBg} disabled={busy} />}
          {now ? <div className="grid gap-2" data-render>
              <p role="status" className="flex justify-between gap-3"><span className="font-medium tabular-nums">{Math.floor(now.k * 100)}%{now.of > 1 && <span className="ms-2 font-normal text-(--dim)">{t({ en: `picture ${now.n + 1} of ${now.of}`, ar: `صورة ${now.n + 1} من ${now.of}` })}</span>}</span><span className="text-(--dim)">{t(leftText(now.left))}</span></p>
              <progress value={now.k} max={1} aria-label={t({ en: "Drawing", ar: "جارٍ الرسم" })} className="h-2 w-full accent-(--go)" />
              <button type="button" className="pro-b pro-go" onClick={onClose}>{t({ en: "Keep designing meanwhile", ar: "أكمل التصميم في الأثناء" })}</button>
              <div className="grid grid-cols-2 gap-1.5"><button type="button" className="pro-b pro-line !whitespace-normal leading-tight" onClick={studio.keep}>{t({ en: "Finish now, as it is", ar: "أنهِ الآن كما هي" })}</button><button type="button" className="pro-b pro-line" onClick={studio.cancel}>{t({ en: "Stop", ar: "أوقف" })}</button></div></div>
            : done !== null ? <div className="grid gap-2"><progress value={done} max={1} aria-label={t({ en: "Drawing", ar: "جارٍ الرسم" })} className="h-2 w-full accent-(--go)" /><button type="button" className="pro-b pro-line" onClick={() => stop.current?.abort()}>{t({ en: "Stop", ar: "أوقف" })}</button></div>
            : <button type="button" className="pro-b pro-go" onClick={kind === "film" ? movie : traced ? trace : stills}>{t(kind === "film" ? { en: "Make the film", ar: "اصنع الفيديو" } : kind === "all" ? { en: "Save the pictures", ar: "احفظ الصور" } : { en: "Save picture", ar: "احفظ الصورة" })}</button>}
          {note && <p role="alert" className="text-(--alert)">{note}</p>}
          <p className="text-[13px] text-(--dim)">{t({ en: "Drawn on this computer, so a slow one takes longer. This is a computer drawing: say so when you share it.", ar: "يُرسم على هذا الجهاز، فالأبطأ يأخذ وقتًا أطول. هذه رسمة بالكمبيوتر: وضّح ذلك عند نشرها." })}</p>
        </div>
      </div>
    </Modal>
  );
}
