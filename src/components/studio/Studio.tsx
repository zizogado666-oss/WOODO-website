"use client";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { woods } from "@/content/catalog";
import { dims } from "@/lib/list";
import type { Lang } from "@/lib/i18n";
import { site, waLink } from "@/lib/site";
import Logo from "../Logo";
import SaveButton from "../SaveButton";
import { ExtButton } from "../ui";
import { WaIcon } from "../WhatsAppFab";
import type { Viewer } from "./engine";
import { bays, canArch, gap, kinds, parseSpec, specQuery, type Finish, type Kind, type Spec } from "./model";
import Stage from "./Stage";

const T = {
  piece: { en: "Piece", ar: "القطعة" }, w: { en: "Width", ar: "العرض" }, h: { en: "Height", ar: "الارتفاع" }, d: { en: "Depth", ar: "العمق" },
  top: { en: "Top", ar: "القمة" }, flat: { en: "Straight", ar: "مستقيمة" }, arch: { en: "Arched", ar: "مقوسة" },
  noArch: { en: "An arch needs a bookcase up to 130 cm wide, and tall enough to carry the curve.", ar: "القوس يحتاج مكتبة بعرض حتى ١٣٠ سم وارتفاع يكفي للانحناءة." },
  back: { en: "Back panel", ar: "ظهر مغلق" },
  finish: { en: "Wood and finish", ar: "الخشب والتشطيب" }, painted: { en: "Painted", ar: "مدهون" }, paintedNote: { en: "The colour shown is an example. We choose the real one with you.", ar: "اللون المعروض مثال فقط، ونختار اللون الفعلي معك." },
  angle: { en: "Angle", ar: "زاوية" }, front: { en: "Front", ar: "أمام" }, side: { en: "Side", ar: "جانب" }, open: { en: "Take apart", ar: "فكّكها" }, close: { en: "Put together", ar: "ركّبها" },
  hint: { en: "Drag to turn it", ar: "اسحب لتدويرها" },
  send: { en: "Send on WhatsApp", ar: "أرسل عبر واتساب" }, print: { en: "Print or save as PDF", ar: "اطبع أو احفظ PDF" },
  fine: { en: "This is a drawing to talk over, not a final quote. We check the design, then confirm price, joinery and delivery date with you.", ar: "هذا رسم نتناقش حوله وليس عرض سعر نهائيًا. نراجع التصميم ثم نؤكد معك السعر وطريقة التجميع وموعد التسليم." },
  gap: { en: "Clear height between shelves", ar: "الارتفاع الصافي بين الأرفف" }, bay: { en: "Uprights are added every 90 cm so long shelves do not sag.", ar: "نضيف قائمًا كل ٩٠ سم حتى لا تنحني الأرفف الطويلة." },
  fail: { en: "The 3D view needs WebGL, which this browser has turned off. The measurements below still work and can be sent to us.", ar: "العرض ثلاثي الأبعاد يحتاج WebGL وهو غير متاح في هذا المتصفح. ما زال بإمكانك ضبط المقاسات وإرسالها لنا." },
  sheet: { en: "Design sheet", ar: "ورقة التصميم" }, link: { en: "Open this design", ar: "افتح هذا التصميم" }, date: { en: "Date", ar: "التاريخ" },
};
const cm = { en: "cm", ar: "سم" };

const chip = (on: boolean) => `flex min-h-11 items-center gap-2.5 border px-4 text-[16px] transition-colors ${on ? "border-chalk text-chalk" : "border-ink/25 hover:border-ink"}`;
function Pick<V extends string>({ name, value, of, onPick, legend }: { name: string; value: V; of: [V, string, string?][]; onPick: (v: V) => void; legend: string }) {
  return (
  <fieldset>
    <legend className="mb-2.5 text-[15px] text-mute">{legend}</legend>
    <div className="flex flex-wrap gap-2">
      {of.map(([v, label, img]) => (
        <label key={v} className={`${chip(value === v)} cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-chalk`}>
          <input type="radio" name={name} value={v} checked={value === v} onChange={() => onPick(v)} className="sr-only" />
          {img && <span className="relative -ms-2 h-7 w-7 overflow-hidden"><Image src={img} alt="" fill sizes="28px" className="object-cover" /></span>}
          {label}
        </label>
      ))}
    </div>
  </fieldset>
);
}

export default function Studio({ lang }: { lang: Lang }) {
  const t = (k: keyof typeof T) => T[k][lang];
  const params = useSearchParams();
  const [spec, setSpec] = useState<Spec>(() => parseSpec(params));
  const [apart, setApart] = useState(false);
  const [failed, setFailed] = useState(false);
  const [shot, setShot] = useState("");
  const viewer = useRef<Viewer | null>(null);
  const k = kinds[spec.t], ar = lang === "ar", query = specQuery(spec);

  const set = (patch: Partial<Spec>) => {
    const next = { ...spec, ...patch };
    if (next.top === "arch" && !canArch(next)) next.top = "flat";
    setSpec(next);
    history.replaceState(null, "", `?${specQuery(next)}`); // the address always holds the design, so it can be shared
  };
  const kind = (v: Kind) => set(parseSpec(new URLSearchParams({ t: v, wood: spec.wood })));
  const pull = () => {
    const to = apart ? 0 : 1, from = 1 - to, t0 = performance.now();
    setApart(!apart);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return viewer.current?.setApart(to);
    const step = (now: number) => { const p = Math.min(1, (now - t0) / 1100); viewer.current?.setApart(from + (to - from) * p); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const print = () => {
    viewer.current?.setView("angle");
    setShot(viewer.current?.snapshot() ?? "");
    setTimeout(() => window.print(), 250); // lets the snapshot paint into the sheet first
  };

  const finish = spec.wood === "painted" ? t("painted") : woods.find((w) => w.id === spec.wood)!.label[lang];
  const facts: [string, string][] = [
    [t("piece"), k.label[lang]], [t("w"), `${spec.w} ${cm[lang]}`], [t("d"), `${spec.d} ${cm[lang]}`], [t("h"), `${spec.h} ${cm[lang]}`], [t("finish"), finish],
    ...(k.n ? [[k.nLabel![lang], `${spec.n}`] as [string, string]] : []),
    ...(spec.t === "shelf" ? [[t("top"), t(spec.top)], [t("back"), spec.back ? (ar ? "نعم" : "Yes") : (ar ? "لا" : "No")], [t("gap"), `${Math.round(gap(spec))} ${cm[lang]}`]] as [string, string][] : []),
  ];
  const url = `${site.url}/${lang}/studio?${query}`;
  const msg = `${ar ? "مرحبًا وودو، صممت هذه القطعة في الاستوديو وأود عرض سعر:" : "Hello WOODO, I designed this piece in the studio and would like a quote:"}\n${facts.map(([a, b]) => `${a}: ${b}`).join("\n")}\n${url}`;

  const slide = (key: "w" | "h" | "d" | "n", label: string, r: [number, number, number], unit: string) => (
    <div>
      <div className="flex items-baseline justify-between"><label htmlFor={`s-${key}`} className="text-[15px] text-mute">{label}</label><output htmlFor={`s-${key}`} className="font-display text-[22px] tabular-nums">{spec[key]} <span className="text-[15px] text-mute">{unit}</span></output></div>
      <input id={`s-${key}`} type="range" className="range mt-1" min={r[0]} max={r[1]} step={1} value={spec[key]} aria-valuetext={`${spec[key]} ${unit}`} onChange={(e) => set({ [key]: +e.target.value })} />
    </div>
  );

  return (
    <>
      <div className="no-print lg:grid lg:min-h-svh lg:grid-cols-[1fr_440px] xl:grid-cols-[1fr_500px]">
        {/* The drawing */}
        <div className="sticky top-0 z-10 bg-stone [--dim-bg:var(--color-stone)] lg:h-svh">
          {failed ? <p className="mx-auto grid h-[46svh] max-w-[40ch] place-items-center px-6 pt-20 text-center text-[17px] leading-relaxed lg:h-full">{t("fail")}</p>
            : <Stage spec={spec} viewer={viewer} interactive dims unit={cm[lang]} onFail={() => setFailed(true)} label={`${k.label[lang]}, ${dims(spec, lang)}, ${finish}. ${t("hint")}`} className="h-[50svh] min-h-[320px] pt-16 pb-11 md:pt-20 md:pb-16 lg:h-full" />}
          {!failed && (
            <div className="absolute inset-x-0 bottom-0 flex items-center gap-1 overflow-x-auto px-3 pb-2 text-[15px] md:px-8 md:pb-6">
              {(["angle", "front", "side"] as const).map((v) => <button key={v} type="button" onClick={() => viewer.current?.setView(v)} className="min-h-11 px-3"><span className="ul">{t(v)}</span></button>)}
              <button type="button" onClick={pull} aria-pressed={apart} className="min-h-11 px-3 whitespace-nowrap"><span className="ul-on">{t(apart ? "close" : "open")}</span></button>
              <span className="ms-auto hidden px-3 text-mute lg:block">{t("hint")}</span>
            </div>
          )}
        </div>

        {/* The controls */}
        <div className="px-5 py-10 md:px-10 lg:pt-28">
          <h1 className="display text-[clamp(36px,3.4vw,54px)]">{ar ? "صمّمها على مقاسك" : "Design it to your size"}</h1>
          <p className="mt-4 text-[17px] leading-relaxed text-mute">{ar ? "غيّر المقاسات وشاهد القطعة تُرسم أمامك بالمقياس، ثم أرسلها لنا كما هي." : "Change the measurements and watch the piece redraw to scale. Then send it to us exactly as you left it."}</p>
          <div className="mt-9 grid gap-8">
            <Pick name="kind" legend={t("piece")} value={spec.t} onPick={kind} of={(Object.keys(kinds) as Kind[]).map((v) => [v, kinds[v].label[lang]])} />
            <div className="grid gap-5">
              {slide("w", t("w"), k.w, cm[lang])}{slide("h", t("h"), k.h, cm[lang])}{slide("d", t("d"), k.d, cm[lang])}
              {k.n && slide("n", k.nLabel![lang], k.n, "")}
              {spec.t === "shelf" && <p className="text-[15px] leading-relaxed text-mute">{t("gap")}: <strong className={`font-medium ${gap(spec) < 18 ? "text-red-800" : "text-ink"}`}>{Math.round(gap(spec))} {cm[lang]}</strong>. {bays(spec) > 1 && t("bay")}</p>}
            </div>
            {spec.t === "shelf" && (
              <div>
                <div className="flex flex-wrap items-end gap-x-8 gap-y-5">
                  {canArch(spec) && <Pick name="top" legend={t("top")} value={spec.top} onPick={(top) => set({ top })} of={[["flat", t("flat")], ["arch", t("arch")]]} />}
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[16px]"><input type="checkbox" checked={spec.back} onChange={(e) => set({ back: e.target.checked })} className="h-5 w-5 accent-chalk" />{t("back")}</label>
                </div>
                {!canArch(spec) && <p className="mt-3 text-[15px] leading-relaxed text-mute">{t("noArch")}</p>}
              </div>
            )}
            <div>
              <Pick name="wood" legend={t("finish")} value={spec.wood} onPick={(wood: Finish) => set({ wood })} of={[...woods.map((w) => [w.id, w.label[lang], w.swatch] as [Finish, string, string]), ["painted", t("painted"), "/images/swatch-painted.jpg"]]} />
              {spec.wood === "painted" && <p className="mt-3 text-[15px] text-mute">{t("paintedNote")}</p>}
            </div>
          </div>
          <div className="mt-10 border-t border-ink/15 pt-7">
            <ExtButton href={waLink(msg)} className="w-full"><WaIcon /> {t("send")}</ExtButton>
            <div className="mt-3 flex flex-wrap gap-x-7">
              <SaveButton item={{ id: `d-${query}`, design: query }} name={k.label[lang]} lang={lang} />
              <button type="button" onClick={print} className="min-h-11 text-[16px]"><span className="ul-on">{t("print")}</span></button>
            </div>
            <p className="mt-5 text-[15px] leading-relaxed text-mute">{t("fine")}</p>
          </div>
        </div>
      </div>

      {/* Printed design sheet */}
      <section className="sheet" aria-hidden>
        <div className="flex items-end justify-between border-b border-black pb-4"><Logo className="h-7" /><p className="text-[14px]">{t("sheet")}</p></div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {shot && <img src={shot} alt="" className="mx-auto my-6 max-h-[120mm] w-auto" />}
        <dl className="grid grid-cols-2 gap-x-10 text-[14px]">
          {[...facts, [t("date"), new Date().toLocaleDateString(ar ? "ar-EG" : "en-GB")]].map(([a, b]) => <div key={a} className="flex justify-between border-b border-black/20 py-2"><dt>{a}</dt><dd className="font-medium">{b}</dd></div>)}
        </dl>
        <p className="mt-6 text-[12px] leading-relaxed">{t("fine")}</p>
        <p className="mt-3 text-[12px] break-all" dir="ltr">{t("link")}: {url}<br />WhatsApp {site.phone}</p>
      </section>
    </>
  );
}
