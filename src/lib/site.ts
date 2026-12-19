// Single source of truth for business details. Placeholders are marked; change them here only.
export const site = {
  name: "WOODO",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://woodo-website.vercel.app",
  phone: "+20 100 995 6677", // placeholder from the brief, to be replaced
  whatsapp: "201009956677", // international format, no "+"
  email: "zizogado666@gmail.com", // placeholder from the brief, to be replaced
  city: { en: "Cairo, Egypt", ar: "القاهرة، مصر" },
  socials: [] as { label: string; href: string }[], // add Instagram, TikTok, Facebook when created
};

export const waLink = (text: string) =>
  `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;
