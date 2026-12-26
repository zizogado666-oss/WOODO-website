import type { L } from "@/lib/i18n";
import { material } from "./materials.ts";
import type { Template } from "./furniture.ts";

/* Where every product stands in the library: category, subcategory, style and the words people look for. One line a subcategory:
   category | key | English | Arabic | the older products that belong in it. Products of the library files carry their key themselves. */
export type CatId = "kitchen" | "bath" | "bedroom" | "living" | "seating" | "dining" | "office" | "hall" | "kids" | "doors" | "parts" | "hardware" | "lighting" | "bathware" | "kitchenware" | "decor" | "outdoor" | "shop" | "services" | "people";
export const cats: Record<CatId, L> = {
  kitchen: { en: "Kitchen furniture", ar: "أثاث المطبخ" }, bath: { en: "Bathroom furniture", ar: "أثاث الحمام" }, bedroom: { en: "Bedroom furniture", ar: "أثاث غرفة النوم" }, living: { en: "Living room furniture", ar: "أثاث غرفة المعيشة" }, seating: { en: "Sofas and chairs", ar: "كنب وكراسي" }, dining: { en: "Dining and bar", ar: "السفرة والبار" }, office: { en: "Office furniture", ar: "أثاث المكتب" }, hall: { en: "Entrance and storage", ar: "المدخل والتخزين" }, kids: { en: "Children’s room", ar: "غرفة الأطفال" },
  doors: { en: "Doors and architecture", ar: "الأبواب والعناصر المعمارية" }, parts: { en: "Woodworking components", ar: "مكونات النجارة" }, hardware: { en: "Hardware and accessories", ar: "الإكسسوارات والخردوات" }, lighting: { en: "Lighting", ar: "الإضاءة" }, bathware: { en: "Bathroom equipment", ar: "تجهيزات الحمام" }, kitchenware: { en: "Kitchen equipment", ar: "أجهزة المطبخ" }, decor: { en: "Decoration", ar: "الديكور" }, outdoor: { en: "Garden and terrace", ar: "الحديقة والتراس" }, shop: { en: "Shops, cafés and hotels", ar: "المحلات والمقاهي والفنادق" }, services: { en: "Electrical and services", ar: "الكهرباء والتوصيلات" }, people: { en: "People", ar: "أشخاص" },
};
const TEXT = `
kitchen|base-unit|Base units|وحدات سفلية|kbase kinset kframe kblind kfiller kpanel kroundend
kitchen|drawer-unit|Drawer units|وحدات أدراج|kdrawers kcutlery kspice ku-dr2 ku-dr5 ku-flute
kitchen|sink-unit|Sink and hob units|وحدات الحوض والبوتاجاز|ksink khob kvent
kitchen|pull-unit|Pull-out, bottle and spice units|وحدات سحب وزجاجات وتوابل|kwaste kbottle ktrays kbottles
kitchen|wall-unit|Wall units|وحدات علوية|kwall klift klift2 kglass kroundwall
kitchen|open-unit|Open shelves|أرفف مفتوحة|kopen kopenwall
kitchen|tall-unit|Tall units and pantries|دواليب طولية ومخزن|ktall klarder kinner ktallinner utility
kitchen|appliance-unit|Appliance housings|وحدات الأجهزة|koven kdish khood kmicro ktower kduo kfridge kwinecool kwash kcoffee ksteam kwarm kdouble
kitchen|corner-unit|Corner units|وحدات ركنية|kcorner kcarousel kwallcorner kwallangle ktallangle
kitchen|island|Islands and breakfast bars|جزر وبار إفطار|island kbar
kitchen|worktops|Worktops and wall panels|أسطح وألواح حائط|worktop
kitchen|kitchen-wall|Kitchen wall storage|تخزين على حائط المطبخ|
kitchen|utility|Utility and laundry cupboards|دواليب الغسيل والخدمة|
bath|vanity|Vanity units|وحدات حوض|vanity vanity2 vfloat vflute vlong vslim vguest vopen vshaker vraised vplinth vreed vaccess vmake
bath|vanity-double|Double and integrated vanities|وحدات حوض مزدوجة ومدمجة|vdouble vdoublebowl vinteg vthick
bath|bath-top|Bathroom tops|أسطح الحمام|vanitytop
bath|bath-mirrorcab|Mirror and medicine cabinets|دواليب مرآة وأدوية|bathmirror bmirtall bmirtriple
bath|bath-cabinet|Bathroom cabinets and towers|دواليب الحمام|bathtall btallopen btalldrawer bovertoilet bside blaundry bhamper
bath|bath-shelf|Bathroom shelves and benches|أرفف ومقاعد الحمام|bopen bbench bathshelf
bedroom|bed|Beds|أسرّة|bed single padbed storagebed liftbed canopybed flutedbed
bedroom|headboard|Headboards|ظهور أسرّة|headwall headwallfull headwallvee
bedroom|nightstand|Nightstands and bedside shelves|كومودينو وأرفف السرير|nightstand wallnight canenight roundnight
bedroom|wardrobe|Hinged wardrobes|دواليب بضلف مفصلية|wardrobe robefull robeglass robeloft robemirror robesmall linen laundryrobe
bedroom|sliding-wardrobe|Sliding wardrobes|دواليب جرارة|sliding
bedroom|walk-in|Walk-in closet|غرفة ملابس|closet shoewall bagwall jewelisland robecorner
bedroom|chest|Drawer chests|وحدات أدراج|dresser tallboy
bedroom|dressing-table|Dressing tables|تسريحات|dressing dresscounter
living|tv-unit|TV units|وحدات تلفزيون|tv floattv
living|tv-wall|TV walls|حوائط تلفزيون|tvwall tvwalldark tvwallplain
living|sideboard|Sideboards|بوفيهات وكونسولات تخزين|nil canebuffet reedbuffet louvrebuffet
living|display-cabinet|Display cabinets|دواليب عرض|display glasscab champagnecab
living|bookcase|Bookcases and shelving|مكتبات وأرفف|bookcase cubewall litshelf lowbook halfbook vinyl ladder ladderwide float
living|coffee-table|Coffee tables|طاولات وسط|coffee coffeeround coffeeoval coffeedrawer coffeestone
living|side-table|Side tables|طاولات جانبية|side endtable
living|fireplace|Fireplaces|مدافئ|fireplace
seating|sofa|Sofas|كنب|sofa3 sofa2 framesofa channelsofa rollsofa slimsofa
seating|sectional|Corner sofas and modules|كنب ركنة ووحدات|sectional
seating|armchair|Armchairs|كراسي بذراعين|club framechair tubchair wingchair lounge
seating|pouf|Poufs and daybeds|بوف وشيزلونج|pouf
seating|bench|Benches|مقاعد طويلة|windowseat
dining|dining-table|Dining tables|طاولات سفرة|dining round oval pedestal steel squaretable stonetable
dining|dining-chair|Dining chairs|كراسي سفرة|chair spindle armchair shellchair
dining|bar-stool|Bar stools and tables|كراسي وطاولات بار|barstool stool bartable
dining|dining-bench|Dining benches and booths|مقاعد سفرة|bench banquette
dining|bar-cabinet|Buffets and bar cabinets|بوفيهات ودواليب بار|buffet winewall glassbuffet barcab
office|desk|Desks|مكاتب|desk standing execdesk ldesk
office|station|Desks for teams|مكاتب للفرق|deskrow4 deskrow6 deskrow8 deskwall
office|meeting-table|Meeting tables|طاولات اجتماعات|meeting boardroom meetsix
office|office-chair|Office chairs|كراسي مكتب|taskchair bosschair visitchair
office|office-storage|Office storage and filing|تخزين وملفات|files shelving credenza execwall mediacab lockers divider
office|office-piece|Screens, boards and reception|حواجز ولوحات واستقبال|reception pinboard pegboard
hall|hall-storage|Shoe and coat storage|أحذية ومعاطف|shoes shoebench hallrobe slimshoes hookwall hookstrip coatstand
hall|console|Consoles|كونسول|console keyledge
kids|kids-bed|Children’s beds|أسرّة أطفال|bunk loftbed housebed crib
kids|kids-storage|Children’s storage and desks|تخزين ومكاتب أطفال|toycubes kidrobe changing kiddesk
kids|toy|Toys and play|ألعاب|
doors|interior-door|Interior doors|أبواب داخلية|door doorshaker doorflute doorpivot
doors|glass-door|Glass doors|أبواب زجاج|doorglass
doors|sliding-door|Sliding, folding and double doors|أبواب جرارة ومطوية ومزدوجة|doordouble doorbarn
doors|front-door|Cabinet and wardrobe doors|ضلف وحدات ودواليب|
doors|door-frame|Wooden frames|إطارات خشبية|
doors|skirting|Skirting|نعلات|skirting skirtingstep
doors|architrave|Architraves|براويز أبواب|
doors|cornice|Cornices|كرانيش|cornice
doors|dado|Dado rails and wall mouldings|بانوه ووزرات|dado
doors|wall-panel|Wall panels|ألواح حوائط|panels slat padwall veewall
doors|partition|Partitions|قواطع|partition glasswall
doors|column|Columns and arches|أعمدة وعقود|column roundcolumn
doors|ceiling-part|Beams, ceilings and corbels|كمرات وأسقف وكوابيل|beam
doors|stairs|Stairs and railings|سلالم ودرابزين|stairs
parts|board|Boards|ألواح خام|
parts|panel-shape|Shaped panels|ألواح مشكّلة|
parts|edge-profile|Edge profiles|بروفيلات حواف|
parts|leg-wood|Wooden legs|أرجل خشب|
parts|leg-metal|Metal legs and bases|أرجل وقواعد معدن|
hardware|handle-bar|Bar and profile handles|مقابض طولية وبروفيل|
hardware|handle-bow|Bow handles|مقابض مقوسة|
hardware|handle-cup|Cup and recessed handles|مقابض نصف دائرة وغاطسة|
hardware|handle-drop|Drop handles and rings|مقابض متدلية|
hardware|handle-door|Door handles|مقابض أبواب|
hardware|knob|Knobs|أزرار|
hardware|hinge|Hinges|مفصلات|
hardware|runner|Drawer runners|مجاري أدراج|
hardware|lift|Lift-up fittings|رافعات ضلف|
hardware|sliding|Sliding systems|أنظمة جرارة|
hardware|corner-gear|Corner mechanisms|آليات ركن|
hardware|pullout|Pull-out systems|أنظمة سحب|
hardware|organiser|Drawer organisers|منظمات أدراج|
hardware|rail|Wardrobe rails|مواسير دواليب|
hardware|shelf-pin|Shelf supports|حوامل أرفف|
hardware|bracket|Brackets|كوابيل|
hardware|connector|Connectors and joints|وصلات|
hardware|fastener|Screws and fasteners|مسامير ومثبتات|
hardware|foot|Feet and castors|أقدام وعجل|
hardware|lock|Locks and catches|أقفال وماسكات|
lighting|pendant|Pendants|معلقات|pendant globe
lighting|chandelier|Chandeliers|نجف|
lighting|ceiling-lamp|Ceiling lights and spots|إضاءة سقف وسبوت|ceiling downlight track magnet linear ledpanel bathlamp bathorb puck
lighting|wall-lamp|Wall and mirror lights|إضاءة حائط ومرآة|walllamp mirrorlight picturelight
lighting|table-lamp|Table lamps|أباجورات|tablelamp
lighting|floor-lamp|Floor lamps|لمبادير أرضي|floorlamp
lighting|strip-light|LED strips and bars|شرائط ليد|ledbar
lighting|led-profile|LED profiles|بروفيلات ليد|
bathware|toilet|Toilets and cisterns|قواعد وسيفونات|toilet wchung wchungo wchungs wcshort wcback wcbacks wcone wctwo wcsmart wctall bidet bidethung wcwall wcframe wcplate
bathware|basin|Basins|أحواض|bowlround bowloval bowlrect bowld vessel basinwall basinhand basinped basincorner trough basincol
bathware|bath-tap|Bathroom taps|خلاطات الحمام|taplow taptall taparc tapcross tapsquare tapwall tapfloor
bathware|bathtub|Bathtubs|بانيوهات|bath tubfree tubslip tubclaw tubround tubblock tubbuilt tubshort tubcorner tubsoak
bathware|shower|Showers and enclosures|شاور وكبائن|shower shwalk shwalk2 shhinge shslide shcorner shcornerslide shquad shgrid shframed shscreen shtray
bathware|shower-head|Shower sets and heads|رؤوس وأطقم شاور|shcolumn shhidden shhand shrain shjets bathmixer shattaf
bathware|bath-glass|Bathroom mirrors|مرايات الحمام|mround mroundlit mrectlit mrim mbands mpill mpilllit march mwood mtop
bathware|heated-rail|Heated towel rails|مناشف مدفأة|adryer
bathware|bath-accessory|Bathroom accessories|إكسسوارات الحمام|towel abar adouble aring ashelfbar apaper apapercover ahook ahooks aglass abasket acorner acaddy asqueegee asoapwall amagnify arail arailcurve agrab agrabl agrabfold aseat apaperstand abrush abin alaundry ascale amat ateak asoap adish atumbler amagstand arolled afolded ajars abottles atray acandles areeds abathtray
kitchenware|fridge|Fridges and freezers|ثلاجات|fridge fridge2 fridge4 fridgebar fridgeglass app-fridge app-wine60 icemaker
kitchenware|cooker|Ovens, cookers and microwaves|أفران وبوتاجازات وميكروويف|cooker60 cooker90 microtop app-oven60 app-compact app-oven90 app-micro app-steam45 app-double88 app-warm14
kitchenware|hob|Hobs|مسطحات|app-hob60 app-gas60 app-gas90 app-hob30 app-vent80
kitchenware|hood|Extractor hoods|شفاطات|hoodwall hoodisle app-hood60
kitchenware|kitchen-sink|Kitchen sinks|أحواض مطبخ|sink app-sink50 app-sink80
kitchenware|kitchen-tap|Kitchen taps|خلاطات مطبخ|
kitchenware|laundry|Dishwashers and washing machines|غسالات أطباق وملابس|washer dryer app-dish60 app-dish45 app-wash60
kitchenware|small-appliance|Small appliances|أجهزة صغيرة|dispenser espresso kettle toaster mixer blender fryer ricecooker juicer chopper purifier dishrack app-coffee45
decor|plant|Plants|نباتات|fig olive snake
decor|cactus|Cacti and succulents|صبار|
decor|hanging-plant|Hanging plants|نباتات معلقة|
decor|flower|Flowers and branches|زهور وأغصان|
decor|planter|Planters|أصص|
decor|vase|Vases|فازات|vase
decor|bowl|Bowls|أطباق ديكور|bowl
decor|tray|Trays|صواني|tray
decor|candle|Candles|شموع|
decor|sculpture|Sculptures|منحوتات|stack
decor|clock|Clocks|ساعات|
decor|mirror|Decorative mirrors|مرايات ديكور|mirror
decor|art|Artwork and wall decoration|لوحات وزينة حائط|art
decor|rug|Rugs|سجاد|rug roundrug
decor|curtain|Curtains and blinds|ستائر|curtain
decor|cushion|Cushions and throws|خداديات|
decor|basket|Baskets|سلال|
decor|screen|Folding screens|بارافانات|
decor|tableware|Tableware|أدوات المائدة|settings
decor|cookware|Cookware|أواني الطبخ|
decor|books|Books|كتب|books
decor|brought|3D models you brought in|نماذج أضفتها أنت|model
decor|desk-item|Screens and desk things|شاشات وأغراض مكتب|tvset monitor monitorarm laptop clothes
outdoor|garden|Garden and terrace|الحديقة والتراس|
shop|shop-piece|Shop fittings|تجهيزات محلات|gondola cash hostdesk jewelcase plinths clothesrail shopwall luggage
shop|cafe|Cafés and hotels|مقاهي وفنادق|backbar boothsingle boothlong cafetable hotelwall
services|power|Sockets, switches and sensors|برايز ومفاتيح وحساسات|outlet e-socket e-usb e-switch e-dimmer e-data e-cooker e-thermo e-floorbox e-tower e-pad e-gromm e-motion
services|supply|Wiring, water and gas points|نقاط الأسلاك والمياه والغاز|e-driver e-joint e-board e-duct e-water e-drain e-gas e-vent
services|heating|Heating and cooling|تدفئة وتبريد|radiator ac
people|person|People|أشخاص|person`;
/** Keys of the library files that go to a finer or another subcategory of the tree. */
const ALSO: Record<string, string> = { arch: "column", corbel: "ceiling-part" };
export type Sub = { key: string; cat: CatId; label: L };
export const subs: Sub[] = [], homes = new Map<string, string>();
for (const row of TEXT.trim().split("\n")) { const [cat, key, en, ar, ids] = row.split("|"); subs.push({ key, cat: cat as CatId, label: { en, ar } }); for (const id of (ids ?? "").split(" ")) if (id) homes.set(id, key); }
// Products of earlier versions are not offered any more, but a design or a saved product can still use them
for (const [id, key] of Object.entries({ base: "base-unit", upper: "wall-unit", pantry: "tall-unit", drawersbase: "drawer-unit", hob: "cooker", oven: "cooker" })) homes.set(id, key);
const byKey = new Map(subs.map((s) => [s.key, s]));
/** Finer places for whole lists, read from the product itself. */
function finer(t: Template): string {
  const s = t.sub ?? "", set = t.set as Record<string, unknown>;
  if (s === "base-unit" || s === "wall-unit" || s === "tall-unit") { const k = String(set.kind ?? ""); if (["oven", "tower", "duo", "dish", "fridge", "hood", "micro", "wine"].includes(k)) return "appliance-unit"; if (["waste", "bottle", "trays", "bottles"].includes(k)) return "pull-unit"; if (k === "drawers") return "drawer-unit"; if (k === "open" || k === "round") return "open-unit"; if (set.on && set.on !== "none") return "sink-unit"; }
  if (s === "interior-door") { const form = String(set.leaf ?? ""); if (/^dk-/.test(t.id)) return "sliding-door"; if (/(^|\|)g/.test(form)) return "glass-door"; }
  if (s === "sofa") { if (/^(md|fp-module)|corner|chaise|module/i.test(`${t.id} ${t.label.en}`)) return "sectional"; if (/pouf|ottoman|daybed|day bed|swing/i.test(t.label.en)) return "pouf"; }
  if (s === "desk" && /dressing|vanity/i.test(t.label.en)) return "dressing-table";
  if (s === "bath-cabinet") { if (/double/i.test(t.label.en)) return "vanity-double"; if (/medicine|mirror/i.test(t.label.en)) return "bath-mirrorcab"; if (/vanity|basin|washbasin/i.test(t.label.en)) return "vanity"; if (/open|shel/i.test(t.label.en)) return "bath-shelf"; }
  if (s === "cooker") { if (/fridge|freezer|wine/i.test(t.label.en)) return "fridge"; if (/dish|wash|dryer/i.test(t.label.en)) return "laundry"; }
  return ALSO[s] ?? s;
}
export function subOf(t: Template): Sub { const k = homes.get(t.id) ?? finer(t); const s = byKey.get(k); if (!s) throw new Error(`${t.id} has no place in the library (${k || "none"})`); return s; }

/* ---------- Style ---------- */
export type Style = "modern" | "classic" | "natural" | "industrial" | "luxury" | "oriental";
export const styles: Record<Style, L> = { modern: { en: "Modern", ar: "مودرن" }, classic: { en: "Classic", ar: "كلاسيك" }, natural: { en: "Natural and light", ar: "طبيعي وهادئ" }, industrial: { en: "Industrial", ar: "صناعي" }, luxury: { en: "Luxury", ar: "فاخر" }, oriental: { en: "Oriental", ar: "شرقي" } };
const METAL = ["steel", "gunmetal", "alu-black"];
/** Read from the form and the materials it comes in; changing the materials does not move a product. */
export function styleOf(t: Template): Style {
  const w = t.label.en.toLowerCase(), set = t.set as Record<string, unknown>, ms = Object.values(t.looks).map((l) => l?.m ?? ""), has = (...x: string[]) => ms.some((m) => x.includes(m));
  if (/star|lattice|mashrab|arabes|moorish|horseshoe|lantern|ottoman lamp|crescent/.test(w)) return "oriental";
  if (/classic|ogee|scroll|turned|cabriole|claw|raised|louis|roll|wing|buttoned|tufted|shaker|panelled|swan|colonial|victorian|french|georgian|fluted column|acanthus|rosette|carved|baluster|egg and dart|cornice|crown/.test(w) || ["shaker", "raised"].includes(String(set.frame))) return "classic";
  if (/steel|pipe|industrial|cage|trestle|scaffold|barn/.test(w) || (["body", "leg", "top", "front"] as const).some((r) => METAL.includes(t.looks[r]?.m ?? "")) || (Object.keys(t.looks).length < 3 && has(...METAL) && !["handle-bar", "handle-bow"].includes(t.sub ?? ""))) return "industrial";
  if (/marble|velvet|crystal|gold/.test(w) || has("marble", "marble-dark", "marble-green", "velvet", "brass-bright") || (has("brass", "champagne", "bronze") && has("walnut", "ebony", "wenge", "rosewood", "leather", "leather-dark", "quartz-vein"))) return "luxury";
  if (/cane|rattan|wicker|bamboo|cork|jute|linen|live edge|woven|rush/.test(w) || has("cane", "bamboo", "cork", "linen", "oak-white", "oak-euro", "ash", "birch", "pine", "beech", "maple")) return "natural";
  return "modern";
}
/** What a product is made of, in the words of the material list, without repeats. */
export const stuffOf = (t: Template): string[] => [...new Set(Object.values(t.looks).flatMap((l) => (l?.m ? [material(l.m).kind] : [])))];
/** Words to find it by, beyond its name. */
export const tagsOf = (t: Template): string[] => { const s = subOf(t), set = t.set as Record<string, unknown>, on = t.on === "wall" ? ["wall-mounted"] : t.on === "ceiling" ? ["ceiling"] : t.on === "top" ? ["for a surface"] : t.on === "flat" ? ["floor covering"] : [], extra = [set.sliding ? "sliding" : "", Number(set.drawers) > 0 ? "drawers" : "", Number(set.doors) > 0 ? "doors" : "", set.frame && set.frame !== "flat" ? `${set.frame} front` : "", set.fill && set.fill !== "panel" ? `${set.fill} panel` : "", set.flute ? "fluted" : ""].filter(Boolean) as string[]; return [...new Set([s.label.en.toLowerCase(), styles[styleOf(t)].en.toLowerCase(), t.prop ? "bought" : "made to measure", ...on, ...extra, ...Object.values(t.looks).flatMap((l) => (l?.m ? [material(l.m).label.en.toLowerCase()] : []))])]; };
