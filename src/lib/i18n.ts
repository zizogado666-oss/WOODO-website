export const locales = ["en", "ar"] as const;
export type Lang = (typeof locales)[number];
export type L = { en: string; ar: string };

export const isLang = (s: string): s is Lang => (locales as readonly string[]).includes(s);
export const tr = (l: L, lang: Lang) => l[lang];
export const dir = (lang: Lang) => (lang === "ar" ? "rtl" : "ltr");
export const other = (lang: Lang): Lang => (lang === "en" ? "ar" : "en");

export const nav: { href: string; label: L }[] = [
  { href: "/collection", label: { en: "Collection", ar: "المجموعة" } },
  { href: "/projects", label: { en: "Projects", ar: "المشاريع" } },
  { href: "/custom", label: { en: "Custom orders", ar: "طلبات خاصة" } },
  { href: "/about", label: { en: "About", ar: "عن وودو" } },
  { href: "/contact", label: { en: "Contact", ar: "تواصل معنا" } },
];

// Shared UI strings
export const ui = {
  orderWa: { en: "Order on WhatsApp", ar: "اطلب عبر واتساب" },
  askWa: { en: "Ask on WhatsApp", ar: "اسأل عبر واتساب" },
  explore: { en: "Explore the collection", ar: "اكتشف المجموعة" },
  view: { en: "View piece", ar: "عرض القطعة" },
  look: { en: "View", ar: "عرض" },
  drag: { en: "Drag", ar: "اسحب" },
  viewAll: { en: "View all pieces", ar: "عرض كل القطع" },
  viewProject: { en: "View project", ar: "عرض المشروع" },
  priceSoon: { en: "Price announced at launch", ar: "يُعلن السعر عند الإطلاق" },
  all: { en: "All", ar: "الكل" },
  menu: { en: "Menu", ar: "القائمة" },
  close: { en: "Close", ar: "إغلاق" },
  sample: {
    en: "Sample collection. Final pieces, dimensions and prices will be confirmed before launch.",
    ar: "مجموعة تجريبية. سيتم تأكيد القطع النهائية والمقاسات والأسعار قبل الإطلاق.",
  },
  photoNote: {
    en: "Imagery is AI-generated for illustration until our photoshoot.",
    ar: "الصور مُولَّدة بالذكاء الاصطناعي للتوضيح حتى جلسة التصوير الخاصة بنا.",
  },
  concept: { en: "Concept project", ar: "مشروع تصوري" },
  startCustom: { en: "Start a custom order", ar: "ابدأ طلبًا خاصًا" },
  materials: { en: "Materials", ar: "الخامات" },
  finish: { en: "Finish", ar: "التشطيب" },
  category: { en: "Category", ar: "الفئة" },
  delivery: { en: "Delivery", ar: "التوصيل" },
  deliveryText: {
    en: "Across Egypt. Your delivery date is confirmed with your order.",
    ar: "لجميع أنحاء مصر. يتم تأكيد موعد التسليم مع طلبك.",
  },
  rights: { en: "All rights reserved.", ar: "جميع الحقوق محفوظة." },
  lang: { en: "العربية", ar: "English" },
  skip: { en: "Skip to content", ar: "تخطَّ إلى المحتوى" },
};
