import type { L } from "@/lib/i18n";

export type Category = "storage" | "office" | "decor" | "outdoor";

export const categories: { id: Category; label: L; blurb: L; image: string }[] = [
  { id: "storage", label: { en: "Storage & shelving", ar: "التخزين والأرفف" }, blurb: { en: "Bookcases, sideboards and shelves that bring order with warmth.", ar: "مكتبات وبوفيهات وأرفف تمنح المكان نظامًا ودفئًا." }, image: "/images/arch-bookcase.jpg" },
  { id: "office", label: { en: "Office", ar: "المكاتب" }, blurb: { en: "Desks and tables for focused, beautiful work.", ar: "مكاتب وطاولات لعمل مُركّز وجميل." }, image: "/images/studio-desk.jpg" },
  { id: "decor", label: { en: "Objects & décor", ar: "الديكور والقطع الصغيرة" }, blurb: { en: "Small pieces in solid wood for everyday rituals.", ar: "قطع صغيرة من الخشب الصلب لتفاصيل الحياة اليومية." }, image: "/images/walnut-tray-bowl.jpg" },
  { id: "outdoor", label: { en: "Outdoor", ar: "الأثاث الخارجي" }, blurb: { en: "Hardwood pieces for terraces, gardens and roofs.", ar: "قطع من الأخشاب الصلبة للتراسات والحدائق والأسطح." }, image: "/images/terrace-bench.jpg" },
];

export type Product = {
  slug: string;
  name: L;
  category: Category;
  short: L;
  description: L;
  materials: L;
  finish: L;
  images: { src: string; alt: L }[];
  price?: number; // EGP. Leave undefined until confirmed: the site shows "announced at launch".
  dimensions?: L; // e.g. "W 90 × D 35 × H 190 cm"
  featured?: boolean;
};

const oil: L = { en: "Hardwax oil, or painted in a WOODO colour on request", ar: "زيت شمعي صلب، أو دهان بأحد ألوان وودو حسب الطلب" };

// shortcut: content lives in code; move to Supabase or a CMS when the admin page arrives (phase two).
export const products: Product[] = [
  {
    slug: "arch-bookcase",
    name: { en: "Qantara Bookcase", ar: "مكتبة قنطرة" },
    category: "storage",
    short: { en: "Solid walnut, softly arched", ar: "جوز صلب بقوس ناعم" },
    description: {
      en: "A tall bookcase in solid walnut, crowned with a soft arch inspired by Cairo's old doorways. Four deep shelves hold books, ceramics and the things you keep for life.",
      ar: "مكتبة طويلة من خشب الجوز الصلب، يعلوها قوس ناعم مستوحى من أبواب القاهرة القديمة. أربعة أرفف عميقة للكتب والخزف والأشياء التي تحتفظ بها مدى الحياة.",
    },
    materials: { en: "Solid walnut", ar: "خشب جوز صلب" },
    finish: oil,
    images: [{ src: "/images/arch-bookcase.jpg", alt: { en: "Walnut bookcase with an arched top against a plaster wall", ar: "مكتبة من خشب الجوز بقمة مقوسة أمام حائط من الجص" } }],
    featured: true,
  },
  {
    slug: "fluted-sideboard",
    name: { en: "Nil Sideboard", ar: "بوفيه نيل" },
    category: "storage",
    short: { en: "Oak with fluted doors", ar: "بلوط بأبواب مضلعة" },
    description: {
      en: "A long, low sideboard in oak with finely fluted doors that catch the light like water. Generous storage for dining rooms, living rooms and hallways.",
      ar: "بوفيه طويل ومنخفض من خشب البلوط بأبواب مضلعة بدقة تلتقط الضوء كالماء. مساحة تخزين واسعة لغرف الطعام والمعيشة والممرات.",
    },
    materials: { en: "Solid oak and oak veneer", ar: "بلوط صلب وقشرة بلوط" },
    finish: oil,
    images: [{ src: "/images/fluted-sideboard.jpg", alt: { en: "Low oak sideboard with fluted doors and slim legs", ar: "بوفيه منخفض من البلوط بأبواب مضلعة وأرجل رفيعة" } }],
    featured: true,
  },
  {
    slug: "ledge-shelf",
    name: { en: "Raff Wall Shelf", ar: "رف رَف" },
    category: "storage",
    short: { en: "Floating oak shelf", ar: "رف بلوط معلّق" },
    description: {
      en: "A floating shelf in solid oak with a concealed bracket and a small lip that keeps things in place. Simple to hang, made to carry weight.",
      ar: "رف معلّق من البلوط الصلب بحامل مخفي وحافة صغيرة تحفظ الأشياء في مكانها. سهل التركيب ومصنوع ليحمل الأوزان.",
    },
    materials: { en: "Solid oak", ar: "بلوط صلب" },
    finish: oil,
    images: [{ src: "/images/ledge-shelf.jpg", alt: { en: "Floating oak wall shelf holding a cup, a plant and books", ar: "رف بلوط معلّق عليه كوب ونبتة وكتب" } }],
  },
  {
    slug: "studio-desk",
    name: { en: "Atelier Desk", ar: "مكتب أتيليه" },
    category: "office",
    short: { en: "Walnut writing desk", ar: "مكتب كتابة من الجوز" },
    description: {
      en: "A writing desk in solid walnut with a slim top, rounded edges and one quiet drawer. Built for home offices and studios that deserve better than flat-pack.",
      ar: "مكتب كتابة من الجوز الصلب بسطح رفيع وحواف مستديرة ودرج واحد هادئ. مصمم لمكاتب المنازل والاستوديوهات التي تستحق أفضل من الأثاث الجاهز.",
    },
    materials: { en: "Solid walnut", ar: "خشب جوز صلب" },
    finish: oil,
    images: [{ src: "/images/studio-desk.jpg", alt: { en: "Walnut writing desk with a brass lamp and matching chair", ar: "مكتب كتابة من الجوز مع مصباح نحاسي وكرسي مطابق" } }],
    featured: true,
  },
  {
    slug: "oak-meeting-table",
    name: { en: "Majlis Table", ar: "طاولة مجلس" },
    category: "office",
    short: { en: "Oak table for six", ar: "طاولة بلوط لستة أشخاص" },
    description: {
      en: "A meeting or dining table in solid oak with a thick top and legs set in from the corners, so everyone sits comfortably. Equally at home in a boardroom or a family kitchen.",
      ar: "طاولة اجتماعات أو طعام من البلوط الصلب بسطح سميك وأرجل بعيدة عن الأركان ليجلس الجميع براحة. تناسب قاعة الاجتماعات ومطبخ العائلة على حد سواء.",
    },
    materials: { en: "Solid oak", ar: "بلوط صلب" },
    finish: oil,
    images: [{ src: "/images/oak-meeting-table.jpg", alt: { en: "Solid oak table for six in a bright office", ar: "طاولة بلوط صلب لستة أشخاص في مكتب مضيء" } }],
  },
  {
    slug: "walnut-tray-bowl",
    name: { en: "Sufra Tray & Bowl", ar: "صينية وطبق سُفرة" },
    category: "decor",
    short: { en: "Turned walnut set", ar: "طقم جوز مخروط" },
    description: {
      en: "A serving tray and a shallow bowl, each turned from a single piece of walnut and finished by hand. For coffee in the morning and fruit on the table.",
      ar: "صينية تقديم وطبق قليل العمق، كل منهما مخروط من قطعة واحدة من خشب الجوز ومشطّب يدويًا. لقهوة الصباح والفاكهة على المائدة.",
    },
    materials: { en: "Solid walnut", ar: "خشب جوز صلب" },
    finish: { en: "Food-safe natural oil", ar: "زيت طبيعي آمن للطعام" },
    images: [{ src: "/images/walnut-tray-bowl.jpg", alt: { en: "Round walnut tray and bowl on linen", ar: "صينية وطبق مستديران من الجوز على قماش كتان" } }],
    featured: true,
  },
  {
    slug: "arch-mirror",
    name: { en: "Mashrabiya Mirror", ar: "مرآة مشربية" },
    category: "decor",
    short: { en: "Arched walnut floor mirror", ar: "مرآة أرضية مقوسة من الجوز" },
    description: {
      en: "A tall floor mirror framed in solid walnut with a rounded top. It leans, brightens a room and makes a small space feel twice its size.",
      ar: "مرآة أرضية طويلة بإطار من الجوز الصلب وقمة مستديرة. تُسند على الحائط وتضيء الغرفة وتجعل المساحة الصغيرة تبدو ضعف حجمها.",
    },
    materials: { en: "Solid walnut, glass mirror", ar: "جوز صلب ومرآة زجاجية" },
    finish: oil,
    images: [{ src: "/images/arch-mirror.jpg", alt: { en: "Tall arched walnut mirror leaning on a wall beside an olive tree", ar: "مرآة جوز طويلة مقوسة مسنودة على الحائط بجانب شجرة زيتون" } }],
  },
  {
    slug: "terrace-bench",
    name: { en: "Sahel Bench", ar: "دكة الساحل" },
    category: "outdoor",
    short: { en: "Slatted hardwood bench", ar: "دكة من شرائح الخشب الصلب" },
    description: {
      en: "A slatted bench for terraces and gardens, with clean lines and gaps that let rain run off and air move through.",
      ar: "دكة من الشرائح للتراسات والحدائق، بخطوط نظيفة وفراغات تسمح بتصريف المطر ومرور الهواء.",
    },
    materials: { en: "Outdoor-grade hardwood (to be confirmed)", ar: "خشب صلب مخصص للخارج (يُحدد لاحقًا)" },
    finish: { en: "UV-resistant exterior oil", ar: "زيت خارجي مقاوم للأشعة فوق البنفسجية" },
    images: [{ src: "/images/terrace-bench.jpg", alt: { en: "Slatted hardwood bench on a sunlit limestone terrace", ar: "دكة خشبية على تراس من الحجر الجيري تحت الشمس" } }],
    featured: true,
  },
];

export type Project = {
  slug: string;
  title: L;
  type: L;
  summary: L;
  body: L;
  materials: L;
  image: string;
  alt: L;
};

// Concept projects for illustration only. Replace with real completed work as it happens.
export const projects: Project[] = [
  {
    slug: "home-study",
    title: { en: "A study lined in oak", ar: "مكتب منزلي مكسو بالبلوط" },
    type: { en: "Residential · built-in joinery", ar: "سكني · نجارة مدمجة" },
    summary: { en: "Floor-to-ceiling shelving with an integrated walnut desk.", ar: "أرفف من الأرض للسقف مع مكتب جوز مدمج." },
    body: {
      en: "A wall of oak shelving wraps the room and frames an integrated walnut desk, giving a busy household one quiet, ordered corner. Every shelf is sized to what it holds.",
      ar: "جدار من أرفف البلوط يحيط بالغرفة ويؤطر مكتبًا مدمجًا من الجوز، ليمنح البيت المزدحم ركنًا هادئًا ومنظمًا. كل رف مُصمم على مقاس ما يحمله.",
    },
    materials: { en: "Oak, walnut", ar: "بلوط، جوز" },
    image: "/images/project-study.jpg",
    alt: { en: "Home office with built-in oak shelving and a walnut desk", ar: "مكتب منزلي بأرفف بلوط مدمجة ومكتب من الجوز" },
  },
  {
    slug: "hotel-lobby",
    title: { en: "A boutique hotel reception", ar: "استقبال فندق بوتيك" },
    type: { en: "Hospitality · reception and panelling", ar: "ضيافة · استقبال وتجاليد" },
    summary: { en: "A slatted oak desk and matching wall panels.", ar: "مكتب استقبال من شرائح البلوط وتجاليد حائط مطابقة." },
    body: {
      en: "A reception desk clad in vertical oak slats with a walnut top sets a calm first impression, continued in oak panelling across the lobby wall.",
      ar: "مكتب استقبال مكسو بشرائح بلوط رأسية بسطح من الجوز يمنح انطباعًا أول هادئًا، يمتد في تجاليد البلوط على جدار البهو.",
    },
    materials: { en: "Oak slats, walnut, oak veneer panels", ar: "شرائح بلوط، جوز، ألواح قشرة بلوط" },
    image: "/images/project-hotel.jpg",
    alt: { en: "Hotel lobby with a slatted oak reception desk", ar: "بهو فندق بمكتب استقبال من شرائح البلوط" },
  },
  {
    slug: "living-room",
    title: { en: "A living room in warm light", ar: "غرفة معيشة في ضوء دافئ" },
    type: { en: "Residential · storage and shelving", ar: "سكني · تخزين وأرفف" },
    summary: { en: "A walnut media console under slim oak shelves.", ar: "وحدة تلفزيون من الجوز تحت أرفف بلوط رفيعة." },
    body: {
      en: "A low walnut console keeps cables and clutter out of sight, while a run of slim oak shelves turns the wall above into a place for books and ceramics.",
      ar: "وحدة منخفضة من الجوز تخفي الأسلاك والفوضى، بينما تحوّل مجموعة من أرفف البلوط الرفيعة الحائط فوقها إلى مكان للكتب والخزف.",
    },
    materials: { en: "Walnut, oak", ar: "جوز، بلوط" },
    image: "/images/project-living.jpg",
    alt: { en: "Living room with a walnut console and oak wall shelves", ar: "غرفة معيشة بوحدة من الجوز وأرفف بلوط على الحائط" },
  },
  {
    slug: "cafe",
    title: { en: "A neighbourhood café", ar: "مقهى الحي" },
    type: { en: "Hospitality · seating and shelving", ar: "ضيافة · جلسات وأرفف" },
    summary: { en: "Built-in oak benches and walnut tables.", ar: "مقاعد بلوط مدمجة وطاولات من الجوز." },
    body: {
      en: "Built-in oak bench seating runs the length of the room, paired with small walnut tables and open shelving behind the counter for cups and beans.",
      ar: "مقاعد بلوط مدمجة تمتد بطول المكان، مع طاولات صغيرة من الجوز وأرفف مفتوحة خلف الكاونتر للأكواب والبن.",
    },
    materials: { en: "Oak, walnut", ar: "بلوط، جوز" },
    image: "/images/project-cafe.jpg",
    alt: { en: "Café with built-in oak benches and walnut tables", ar: "مقهى بمقاعد بلوط مدمجة وطاولات من الجوز" },
  },
];

export const productBySlug = (s: string) => products.find((p) => p.slug === s);
export const projectBySlug = (s: string) => projects.find((p) => p.slug === s);
