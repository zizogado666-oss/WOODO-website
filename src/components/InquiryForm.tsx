"use client";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { categories, productBySlug } from "@/content/catalog";
import type { Lang } from "@/lib/i18n";
import { site, waLink } from "@/lib/site";
import { ActButton, ExtButton } from "./ui";
import { WaIcon } from "./WhatsAppFab";

const T = {
  name: { en: "Full name", ar: "الاسم بالكامل" },
  phone: { en: "Phone / WhatsApp", ar: "رقم الهاتف / واتساب" },
  email: { en: "Email (optional)", ar: "البريد الإلكتروني (اختياري)" },
  city: { en: "City", ar: "المدينة" },
  type: { en: "What would you like made?", ar: "ما الذي تريد صنعه؟" },
  other: { en: "Something else", ar: "شيء آخر" },
  based: { en: "Based on", ar: "بناءً على" },
  desc: { en: "Describe your project", ar: "صف مشروعك" },
  descHint: { en: "Where it will go, how you will use it, anything you have in mind.", ar: "أين ستوضع، وكيف ستستخدمها، وأي أفكار لديك." },
  message: { en: "Your message", ar: "رسالتك" },
  dims: { en: "Preferred dimensions (cm)", ar: "المقاسات المفضلة (سم)" },
  w: { en: "Width", ar: "العرض" }, d: { en: "Depth", ar: "العمق" }, h: { en: "Height", ar: "الارتفاع" },
  wood: { en: "Wood preference", ar: "نوع الخشب المفضل" },
  finish: { en: "Finish", ar: "التشطيب" },
  refs: { en: "Reference images", ar: "صور مرجعية" },
  refsHint: { en: "Choose photos here to check them, then attach them in WhatsApp after it opens.", ar: "اختر الصور هنا لمراجعتها، ثم أرفقها في واتساب بعد فتحه." },
  choose: { en: "Choose images", ar: "اختر الصور" },
  send: { en: "Send on WhatsApp", ar: "أرسل عبر واتساب" },
  orEmail: { en: "Prefer email? Send it by email", ar: "تفضّل البريد؟ أرسله بالبريد الإلكتروني" },
  required: { en: "Please fill in this field.", ar: "يرجى ملء هذا الحقل." },
  phoneBad: { en: "Please enter a valid phone number.", ar: "يرجى إدخال رقم هاتف صحيح." },
  doneT: { en: "WhatsApp is opening with your request.", ar: "يتم فتح واتساب مع طلبك." },
  doneD: { en: "Press send in WhatsApp to deliver it. If you chose reference images, attach them in the same chat.", ar: "اضغط إرسال في واتساب لتوصيل الطلب. إذا اخترت صورًا مرجعية، أرفقها في نفس المحادثة." },
  reopen: { en: "Open WhatsApp again", ar: "افتح واتساب مرة أخرى" },
  edit: { en: "Edit my request", ar: "عدّل طلبي" },
  who: { en: "I am a", ar: "أنا" }, date: { en: "Preferred day", ar: "اليوم المفضل" }, time: { en: "Time of day", ar: "الوقت" }, how: { en: "How shall we talk?", ar: "كيف نتحدث؟" },
  dateBad: { en: "Please choose today or a later day.", ar: "يرجى اختيار اليوم أو يوم لاحق." },
  about: { en: "What is it for?", ar: "ما الذي تحتاجه؟" }, aboutHint: { en: "A shelf, a room, a whole project. A sentence or two is enough.", ar: "رف أو غرفة أو مشروع كامل. جملة أو جملتان تكفيان." },
};
const woods = [{ en: "Walnut", ar: "جوز" }, { en: "Oak", ar: "بلوط" }, { en: "Plywood & veneer", ar: "أبلكاش وقشرة" }, { en: "Not sure, advise me", ar: "لست متأكدًا، انصحوني" }];
const finishes = [{ en: "Natural oil", ar: "زيت طبيعي" }, { en: "Painted", ar: "دهان" }, { en: "Not sure, advise me", ar: "لست متأكدًا، انصحوني" }];

const who = [{ en: "Homeowner", ar: "صاحب منزل" }, { en: "Architect or designer", ar: "معماري أو مصمم" }, { en: "Business", ar: "شركة" }];
const times = [{ en: "Morning", ar: "صباحًا" }, { en: "Afternoon", ar: "ظهرًا" }, { en: "Evening", ar: "مساءً" }];
const how = [{ en: "WhatsApp chat", ar: "محادثة واتساب" }, { en: "WhatsApp call", ar: "مكالمة واتساب" }, { en: "Phone call", ar: "مكالمة هاتفية" }];
const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in the visitor's own time zone

const input = "mt-2 block w-full rounded-none border-0 border-b border-ink/40 bg-transparent px-0 py-3 text-[18px] outline-none transition-colors placeholder:text-mute/60 focus:border-chalk focus:shadow-[0_1px_0_var(--color-chalk)] focus-visible:outline-none aria-[invalid=true]:border-red-700";
const lab = "text-[15px] text-mute";
const opt = "inline-flex min-h-11 items-center border border-ink/25 px-4 text-[16px] transition-colors peer-checked:border-chalk peer-checked:text-chalk peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-chalk";

export default function InquiryForm({ lang, kind }: { lang: Lang; kind: "custom" | "contact" | "consult" }) {
  const t = (k: keyof typeof T) => T[k][lang];
  const ar = lang === "ar";
  const base = productBySlug(useSearchParams().get("product") ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<{ name: string; url: string }[]>([]);
  const [min, setMin] = useState("");
  useEffect(() => setMin(today()), []);
  const [sent, setSent] = useState<{ wa: string; mail: string } | null>(null);

  function compose(fd: FormData) {
    const g = (k: string) => String(fd.get(k) ?? "").trim();
    const lines: [string, string][] = [
      [t("name"), g("name")], [t("phone"), g("phone")], [t("email"), g("email")], [t("city"), g("city")],
    ];
    if (kind === "custom") {
      const dims = ["w", "d", "h"].map((k) => g(k)).filter(Boolean);
      lines.push([t("type"), g("type")], [t("based"), base ? base.name[lang] : ""], [t("desc"), g("desc")],
        [t("dims"), dims.length ? ["w", "d", "h"].map((k) => `${t(k as "w")}: ${g(k) || "-"}`).join(" · ") : ""],
        [t("wood"), fd.getAll("wood").join(", ")], [t("finish"), g("finish")],
        [t("refs"), files.length ? `${files.length} ${ar ? "صور سأرفقها" : "images to attach"}` : ""]);
    } else if (kind === "consult") lines.push([t("who"), g("who")], [t("date"), g("date")], [t("time"), g("time")], [t("how"), g("how")], [t("about"), g("desc")]);
    else lines.push([t("message"), g("desc")]);
    const head = kind === "consult" ? (ar ? "طلب استشارة من موقع وودو" : "Consultation request from the WOODO website") : kind === "custom" ? (ar ? "طلب خاص من موقع وودو" : "Custom order request from the WOODO website") : (ar ? "رسالة من موقع وودو" : "Message from the WOODO website");
    return `${head}\n\n${lines.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n")}`;
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const err: Record<string, string> = {};
    for (const k of ["name", "phone", "desc", ...(kind === "custom" ? ["type"] : kind === "consult" ? ["date"] : [])]) if (!String(fd.get(k) ?? "").trim()) err[k] = t("required");
    const ph = String(fd.get("phone") ?? "").replace(/[^\d+]/g, "");
    if (!err.phone && !/^\+?\d{8,15}$/.test(ph)) err.phone = t("phoneBad");
    if (kind === "consult" && !err.date && String(fd.get("date")) < today()) err.date = t("dateBad");
    setErrors(err);
    if (Object.keys(err).length) { e.currentTarget.querySelector<HTMLElement>(`[name="${Object.keys(err)[0]}"]`)?.focus(); return; }
    const body = compose(fd);
    const wa = waLink(body);
    setSent({ wa, mail: `mailto:${site.email}?subject=${encodeURIComponent({ custom: "WOODO custom order", consult: "WOODO consultation", contact: "WOODO enquiry" }[kind])}&body=${encodeURIComponent(body)}` });
    window.open(wa, "_blank", "noopener");
  }

  const err = (k: string) => errors[k] && <p id={`${k}-e`} className="mt-2 text-[15px] text-red-800">{errors[k]}</p>;
  const aria = (k: string) => ({ "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `${k}-e` : undefined });

  const radios = (name: string, legend: string, of: { en: string; ar: string }[]) => (
    <fieldset>
      <legend className={lab}>{legend}</legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {of.map((o, i) => (
          <label key={o.en} className="relative cursor-pointer">
            <input type="radio" name={name} value={o[lang]} defaultChecked={i === 0} className="peer absolute inset-0 opacity-0" />
            <span className={opt}>{o[lang]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );

  if (sent) return (
    <div className="border-t border-ink pt-10" role="status">
      <h2 className="display text-[clamp(32px,4vw,56px)]">{t("doneT")}</h2>
      <p className="mt-4 max-w-lg text-[16px] leading-relaxed text-mute">{t("doneD")}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <ExtButton href={sent.wa}><WaIcon /> {t("reopen")}</ExtButton>
        <button type="button" onClick={() => setSent(null)} className="min-h-11 px-3 text-[16px]"><span className="ul-on">{t("edit")}</span></button>
      </div>
      <a href={sent.mail} className="mt-6 inline-block text-[15px] underline underline-offset-4">{t("orEmail")}</a>
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="grid gap-x-10 gap-y-10 md:grid-cols-2">
      <div><label className={lab} htmlFor="name">{t("name")} *</label><input id="name" name="name" autoComplete="name" className={input} {...aria("name")} />{err("name")}</div>
      <div><label className={lab} htmlFor="phone">{t("phone")} *</label><input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" className={`${input} rtl:text-right`} {...aria("phone")} />{err("phone")}</div>
      <div><label className={lab} htmlFor="email">{t("email")}</label><input id="email" name="email" type="email" autoComplete="email" dir="ltr" className={`${input} rtl:text-right`} /></div>
      <div><label className={lab} htmlFor="city">{t("city")}</label><input id="city" name="city" autoComplete="address-level2" className={input} /></div>

      {kind === "custom" && (
        <div className="md:col-span-2">
          <label className={lab} htmlFor="type">{t("type")} *</label>
          <select id="type" name="type" defaultValue={base ? base.category && categories.find((c) => c.id === base.category)!.label[lang] : ""} className={`${input} appearance-none`} {...aria("type")}>
            <option value="" disabled>{ar ? "اختر" : "Choose one"}</option>
            {categories.map((c) => <option key={c.id}>{c.label[lang]}</option>)}
            <option>{ar ? "مطابخ وخزائن مدمجة" : "Kitchen or built-in joinery"}</option>
            <option>{t("other")}</option>
          </select>
          {err("type")}
          {base && <p className="mt-3 text-[15px]">{t("based")}: <strong className="font-medium">{base.name[lang]}</strong></p>}
        </div>
      )}

      {kind === "consult" && <>
        <div className="md:col-span-2">{radios("who", t("who"), who)}</div>
        <div><label className={lab} htmlFor="date">{t("date")} *</label><input id="date" name="date" type="date" min={min} className={input} {...aria("date")} />{err("date")}</div>
        {radios("time", t("time"), times)}
        <div className="md:col-span-2">{radios("how", t("how"), how)}</div>
      </>}

      <div className="md:col-span-2">
        <label className={lab} htmlFor="desc">{t(kind === "custom" ? "desc" : kind === "consult" ? "about" : "message")} *</label>
        {kind !== "contact" && <p className="mt-1 text-[15px] text-mute">{t(kind === "custom" ? "descHint" : "aboutHint")}</p>}
        <textarea id="desc" name="desc" rows={4} className={`${input} resize-y`} {...aria("desc")} />{err("desc")}
      </div>

      {kind === "custom" && <>
        <fieldset className="md:col-span-2">
          <legend className={lab}>{t("dims")}</legend>
          <div className="grid grid-cols-3 gap-6">
            {(["w", "d", "h"] as const).map((k) => (
              <div key={k}><label className="sr-only" htmlFor={k}>{t(k)}</label><input id={k} name={k} inputMode="numeric" placeholder={t(k)} className={input} /></div>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className={lab}>{t("wood")}</legend>
          <div className="mt-4 flex flex-wrap gap-2">
            {woods.map((w) => (
              <label key={w.en} className="relative cursor-pointer">
                <input type="checkbox" name="wood" value={w[lang]} className="peer absolute inset-0 opacity-0" />
                <span className={opt}>{w[lang]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label className={lab} htmlFor="finish">{t("finish")}</label>
          <select id="finish" name="finish" defaultValue="" className={`${input} appearance-none`}>
            <option value="">{ar ? "اختر" : "Choose one"}</option>
            {finishes.map((f) => <option key={f.en}>{f[lang]}</option>)}
          </select>
        </div>
        <div className="md:col-span-2">
          <p className={lab}>{t("refs")}</p>
          <p className="mt-1 text-[15px] text-mute">{t("refsHint")}</p>
          <label className="mt-4 inline-flex min-h-11 cursor-pointer items-center border border-dashed border-ink/40 px-5 text-[16px] hover:border-ink focus-within:outline-2 focus-within:outline-chalk">
            {t("choose")}
            <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { files.forEach((f) => URL.revokeObjectURL(f.url)); setFiles([...(e.target.files ?? [])].slice(0, 8).map((f) => ({ name: f.name, url: URL.createObjectURL(f) }))); }} />
          </label>
          {!!files.length && (
            <ul className="mt-4 flex flex-wrap gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {files.map((f) => <li key={f.url}><img src={f.url} alt={f.name} className="h-20 w-20 object-cover" /></li>)}
            </ul>
          )}
        </div>
      </>}

      <div className="md:col-span-2 flex flex-col gap-4 sm:flex-row sm:items-center">
        <ActButton type="submit"><WaIcon /> {t("send")}</ActButton>
        <p className="text-[15px] text-mute">{ar ? "نستخدم بياناتك للرد عليك فقط." : "We only use your details to reply to you."}</p>
      </div>
    </form>
  );
}
