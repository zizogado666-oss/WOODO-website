"use client";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { categories, productBySlug } from "@/content/catalog";
import type { Lang } from "@/lib/i18n";
import { site, waLink } from "@/lib/site";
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
};
const woods = [{ en: "Walnut", ar: "جوز" }, { en: "Oak", ar: "بلوط" }, { en: "Plywood & veneer", ar: "أبلكاش وقشرة" }, { en: "Not sure, advise me", ar: "لست متأكدًا، انصحوني" }];
const finishes = [{ en: "Natural oil", ar: "زيت طبيعي" }, { en: "Painted", ar: "دهان" }, { en: "Not sure, advise me", ar: "لست متأكدًا، انصحوني" }];

const input = "mt-2 block w-full rounded-none border-0 border-b border-ink/20 bg-transparent px-0 py-4 text-[18px] font-light outline-none transition-colors placeholder:text-mute/60 focus:border-ink focus-visible:outline-none aria-[invalid=true]:border-red-700";
const lab = "text-[14px] text-mute";

export default function InquiryForm({ lang, kind }: { lang: Lang; kind: "custom" | "contact" }) {
  const t = (k: keyof typeof T) => T[k][lang];
  const ar = lang === "ar";
  const base = productBySlug(useSearchParams().get("product") ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<{ name: string; url: string }[]>([]);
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
    } else lines.push([t("message"), g("desc")]);
    const head = kind === "custom" ? (ar ? "طلب خاص من موقع وودو" : "Custom order request from the WOODO website") : (ar ? "رسالة من موقع وودو" : "Message from the WOODO website");
    return `${head}\n\n${lines.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n")}`;
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const err: Record<string, string> = {};
    for (const k of ["name", "phone", "desc", ...(kind === "custom" ? ["type"] : [])]) if (!String(fd.get(k) ?? "").trim()) err[k] = t("required");
    const ph = String(fd.get("phone") ?? "").replace(/[^\d+]/g, "");
    if (!err.phone && !/^\+?\d{8,15}$/.test(ph)) err.phone = t("phoneBad");
    setErrors(err);
    if (Object.keys(err).length) { e.currentTarget.querySelector<HTMLElement>(`[name="${Object.keys(err)[0]}"]`)?.focus(); return; }
    const body = compose(fd);
    const wa = waLink(body);
    setSent({ wa, mail: `mailto:${site.email}?subject=${encodeURIComponent(kind === "custom" ? "WOODO custom order" : "WOODO enquiry")}&body=${encodeURIComponent(body)}` });
    window.open(wa, "_blank", "noopener");
  }

  const err = (k: string) => errors[k] && <p id={`${k}-e`} className="mt-2 text-[13px] text-red-700">{errors[k]}</p>;
  const aria = (k: string) => ({ "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `${k}-e` : undefined });

  if (sent) return (
    <div className="border-t border-ink pt-10" role="status">
      <h2 className="display text-[clamp(32px,4vw,56px)]">{t("doneT")}</h2>
      <p className="mt-4 max-w-lg text-[16px] leading-relaxed text-mute">{t("doneD")}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <a href={sent.wa} target="_blank" rel="noopener" className="btn inline-flex min-h-[52px] items-center gap-2.5 rounded-full bg-ink px-7 text-[15px] font-medium text-paper [--fill:var(--color-walnut)]"><WaIcon /> {t("reopen")}</a>
        <button type="button" onClick={() => setSent(null)} className="min-h-[52px] rounded-full border border-ink/25 px-7 text-[15px] hover:border-ink">{t("edit")}</button>
      </div>
      <a href={sent.mail} className="mt-6 inline-block text-[14px] underline underline-offset-4">{t("orEmail")}</a>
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
          {base && <p className="mt-3 text-[14px]">{t("based")}: <strong className="font-medium">{base.name[lang]}</strong></p>}
        </div>
      )}

      <div className="md:col-span-2">
        <label className={lab} htmlFor="desc">{kind === "custom" ? t("desc") : t("message")} *</label>
        {kind === "custom" && <p className="mt-1 text-[13px] text-mute">{t("descHint")}</p>}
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
                <span className="inline-flex min-h-11 items-center rounded-full border border-ink/15 px-4 text-[14px] transition-colors peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline-2 peer-focus-visible:outline-oak">{w[lang]}</span>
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
          <p className="mt-1 text-[13px] text-mute">{t("refsHint")}</p>
          <label className="mt-4 inline-flex min-h-11 cursor-pointer items-center rounded-full border border-dashed border-ink/30 px-5 text-[14px] hover:border-ink focus-within:outline-2 focus-within:outline-oak">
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
        <button type="submit" className="btn inline-flex min-h-[58px] items-center justify-center gap-2.5 rounded-full bg-ink px-9 text-[15px] font-medium text-paper [--fill:var(--color-walnut)]"><WaIcon /> {t("send")}</button>
        <p className="text-[13px] text-mute">{ar ? "نستخدم بياناتك للرد عليك فقط." : "We only use your details to reply to you."}</p>
      </div>
    </form>
  );
}
