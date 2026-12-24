export const locales = ["en", "ar"] as const;
export type Lang = (typeof locales)[number];
export type L = { en: string; ar: string };

export const isLang = (s: string): s is Lang => (locales as readonly string[]).includes(s);
export const tr = (l: L, lang: Lang) => l[lang];
export const dir = (lang: Lang) => (lang === "ar" ? "rtl" : "ltr");
export const other = (lang: Lang): Lang => (lang === "en" ? "ar" : "en");

export const nav: { href: string; label: L }[] = [
  { href: "/collection", label: { en: "Collection", ar: "المجموعة" } },
  { href: "/studio", label: { en: "Design studio", ar: "استوديو التصميم" } },
  { href: "/projects", label: { en: "Projects", ar: "المشاريع" } },
  { href: "/custom", label: { en: "Custom orders", ar: "طلبات خاصة" } },
  { href: "/about", label: { en: "About", ar: "عن وودو" } },
];
/** Reached from the header button, the footer and search rather than the main menu. */
export const nav2: { href: string; label: L }[] = [
  { href: "/consultation", label: { en: "Book a consultation", ar: "احجز استشارة" } },
  { href: "/contact", label: { en: "Contact", ar: "تواصل معنا" } },
];

// Shared UI strings
export const ui = {
  orderWa: { en: "Order on WhatsApp", ar: "اطلب عبر واتساب" },
  askWa: { en: "Ask on WhatsApp", ar: "اسأل عبر واتساب" },
  explore: { en: "Explore the collection", ar: "اكتشف المجموعة" },
  view: { en: "View piece", ar: "عرض القطعة" },
  viewAll: { en: "View all pieces", ar: "عرض كل القطع" },
  viewProject: { en: "View project", ar: "عرض المشروع" },
  priceSoon: { en: "Price on request", ar: "السعر عند الطلب" },
  all: { en: "All", ar: "الكل" },
  menu: { en: "Menu", ar: "القائمة" },
  close: { en: "Close", ar: "إغلاق" },
  sample: {
    en: "Dimensions, price and delivery date are confirmed with you before you order.",
    ar: "نؤكد معك المقاسات والسعر وموعد التسليم قبل الطلب.",
  },
  photoNote: {
    en: "Pictures are AI-generated illustrations of our designs, not photographs of finished pieces.",
    ar: "الصور توضيحية لتصميماتنا مُولَّدة بالذكاء الاصطناعي، وليست صورًا لقطع منفذة.",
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
