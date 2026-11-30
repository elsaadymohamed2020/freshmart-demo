import type { L } from '@/config/brand';

/* ==================== Catalogue ====================
   52 everyday Egyptian groceries across 8 aisles. Prices are realistic Cairo shelf prices
   (EGP, late 2026). Each variant is its own SKU with stock, a minimum level that raises a
   low-stock alert, and a unit cost used for margins and purchase orders. */

export type CatId = 'fruits' | 'vegetables' | 'dairy' | 'bakery' | 'meat' | 'pantry' | 'dates' | 'drinks';
export type Tag = 'seasonal' | 'organic' | 'new' | 'local';

export type Variant = {
  id: string;
  label: L;
  sku: string;
  price: number;
  /** regular compare-at price (a standing discount set in Products) */
  was?: number;
  cost: number;
  stock: number;
  min: number;
};

export type Product = {
  id: string;
  cat: CatId;
  name: L;
  desc: L;
  origin?: L;
  img: string;
  variants: Variant[];
  tag?: Tag;
  rating: number;
  reviews: number;
  supplier: string;
  active: boolean;
  /** sold per weight (shows "approx." note and per-kg price) */
  weighed?: boolean;
};

export type Category = { id: CatId; name: L; img: string; blurb: L; storage: L };

export const CATEGORIES: Category[] = [
  { id: 'fruits', name: { ar: 'فاكهة', en: 'Fruit' }, img: '/images/products/orange-baladi.jpg', blurb: { ar: 'موسم البرتقال واليوسفي', en: 'Citrus season is here' }, storage: { ar: 'تتحفظ في مكان بارد وجاف، والفراولة في التلاجة ومتتغسلش غير قبل الأكل.', en: 'Keep somewhere cool and dry; berries go in the fridge, unwashed until eating.' } },
  { id: 'vegetables', name: { ar: 'خضار وورقيات', en: 'Vegetables & greens' }, img: '/images/products/tomato.jpg', blurb: { ar: 'متقطفة الصبح', en: 'Picked this morning' }, storage: { ar: 'الورقيات في كيس ورق جوه التلاجة، والبطاطس والبصل بره في مكان ضلمة.', en: 'Greens in a paper bag in the fridge; potatoes and onions somewhere dark, outside it.' } },
  { id: 'dairy', name: { ar: 'ألبان وبيض', en: 'Dairy & eggs' }, img: '/images/products/milk.jpg', blurb: { ar: 'من مزارع الدلتا', en: 'From Delta farms' }, storage: { ar: 'في التلاجة من ٢ لـ٤ درجات. اللبن الطازة يتشرب خلال ٣ أيام من الفتح.', en: 'Refrigerate at 2–4°C. Fresh milk is best within 3 days of opening.' } },
  { id: 'bakery', name: { ar: 'مخبوزات', en: 'Bakery' }, img: '/images/products/baladi-bread.jpg', blurb: { ar: 'طالعة من الفرن النهاردة', en: 'Out of the oven today' }, storage: { ar: 'في كيس قماش يوم أو اتنين، أو في الفريزر وتسخنه وقت الأكل.', en: 'In a cloth bag for a day or two, or freeze and warm through before eating.' } },
  { id: 'meat', name: { ar: 'لحوم وفراخ وسمك', en: 'Meat, poultry & fish' }, img: '/images/products/chicken-breast.jpg', blurb: { ar: 'دبح وتجهيز يومي', en: 'Prepared fresh daily' }, storage: { ar: 'في أبرد رف في التلاجة، تتطبخ خلال يومين أو تتجمد على طول.', en: 'Coldest shelf of the fridge; cook within two days or freeze straight away.' } },
  { id: 'pantry', name: { ar: 'بقالة', en: 'Pantry' }, img: '/images/products/rice.jpg', blurb: { ar: 'أساسيات كل بيت', en: 'The everyday staples' }, storage: { ar: 'في برطمان مقفول بعيد عن الرطوبة والشمس.', en: 'In a sealed jar, away from damp and sunlight.' } },
  { id: 'dates', name: { ar: 'تمور ومكسرات', en: 'Dates & nuts' }, img: '/images/products/siwa-dates.jpg', blurb: { ar: 'من واحة سيوة', en: 'From Siwa Oasis' }, storage: { ar: 'في علبة مقفولة، والتمر الطري في التلاجة.', en: 'In a closed tin; soft dates keep longer in the fridge.' } },
  { id: 'drinks', name: { ar: 'عصاير ومشروبات', en: 'Juices & drinks' }, img: '/images/products/orange-juice.jpg', blurb: { ar: 'معصورة النهاردة', en: 'Pressed today' }, storage: { ar: 'العصير الفريش في التلاجة ويتشرب خلال يومين.', en: 'Fresh juice stays in the fridge and is best within two days.' } },
];

type V = [id: string, ar: string, en: string, price: number, stock: number, min: number, was?: number];
const CODE: Record<CatId, string> = { fruits: 'FR', vegetables: 'VG', dairy: 'DY', bakery: 'BK', meat: 'MT', pantry: 'PN', dates: 'DT', drinks: 'DR' };

let n = 0;
function P(
  id: string,
  cat: CatId,
  name: [string, string],
  desc: [string, string],
  variants: V[],
  extra: { origin?: [string, string]; tag?: Tag; supplier: string; rating?: number; reviews?: number; weighed?: boolean },
): Product {
  n += 1;
  const base = `${CODE[cat]}-${String(100 + n)}`;
  return {
    id,
    cat,
    name: { ar: name[0], en: name[1] },
    desc: { ar: desc[0], en: desc[1] },
    origin: extra.origin ? { ar: extra.origin[0], en: extra.origin[1] } : undefined,
    img: `/images/products/${id}.jpg`,
    tag: extra.tag,
    supplier: extra.supplier,
    rating: extra.rating ?? 4.6,
    reviews: extra.reviews ?? 120,
    weighed: extra.weighed,
    active: true,
    variants: variants.map(([vid, ar, en, price, stock, min, was]) => ({
      id: vid,
      label: { ar, en },
      sku: `${base}-${vid.toUpperCase()}`,
      price,
      was,
      cost: Math.round(price * 0.71),
      stock,
      min,
    })),
  };
}

export const SEED_PRODUCTS: Product[] = [
  /* ---------- Fruit ---------- */
  P('orange-baladi', 'fruits', ['برتقال بلدي', 'Baladi oranges'], ['برتقال أبو سُرّة من النوبارية، عصيره كتير وقشره رفيع. أحلى وقت ليه من نوفمبر لمارس.', 'Navel oranges from Nubaria: thin-skinned and very juicy. At their best from November to March.'], [['1kg', '١ كيلو', '1 kg', 28, 140, 30], ['3kg', '٣ كيلو', '3 kg', 78, 46, 12]], { origin: ['النوبارية', 'Nubaria'], tag: 'seasonal', supplier: 'sup-nubaria', rating: 4.8, reviews: 412, weighed: true }),
  P('mandarin', 'fruits', ['يوسفي', 'Mandarins'], ['يوسفي سهل التقشير ومن غير بذر تقريباً، مثالي لشنطة المدرسة.', 'Easy-peel, nearly seedless mandarins. Made for lunchboxes.'], [['1kg', '١ كيلو', '1 kg', 30, 96, 25], ['3kg', '٣ كيلو', '3 kg', 84, 30, 10]], { origin: ['البحيرة', 'Beheira'], tag: 'seasonal', supplier: 'sup-nubaria', rating: 4.7, reviews: 268, weighed: true }),
  P('banana', 'fruits', ['موز بلدي', 'Baladi bananas'], ['موز بلدي صغير وطعمه مسكّر، بيستوي على مهله في البيت.', 'Small, sweet Egyptian bananas that keep ripening gently at home.'], [['1kg', '١ كيلو', '1 kg', 38, 120, 30]], { origin: ['أسوان', 'Aswan'], supplier: 'sup-nubaria', rating: 4.6, reviews: 351, weighed: true }),
  P('guava', 'fruits', ['جوافة', 'Guava'], ['جوافة بيضا ريحتها مالية المطبخ، تتاكل كده أو تتعمل عصير.', 'Fragrant white guava. Eat as is or blend into juice.'], [['1kg', '١ كيلو', '1 kg', 35, 64, 18]], { origin: ['البحيرة', 'Beheira'], tag: 'seasonal', supplier: 'sup-nubaria', rating: 4.5, reviews: 140, weighed: true }),
  P('pomegranate', 'fruits', ['رمان', 'Pomegranates'], ['رمان منفلوطي حباته حمرا غامقة وطعمه بين المسكّر والمِزّ.', 'Manfalouti pomegranates with deep-red, sweet-tart seeds.'], [['1kg', '١ كيلو', '1 kg', 40, 58, 15]], { origin: ['أسيوط', 'Assiut'], tag: 'seasonal', supplier: 'sup-nubaria', rating: 4.7, reviews: 188, weighed: true }),
  P('strawberry', 'fruits', ['فراولة', 'Strawberries'], ['أول فراولة الموسم من الإسماعيلية، متقطفة امبارح ومتعبية في علب.', 'First strawberries of the season from Ismailia, picked yesterday and packed in punnets.'], [['250g', '٢٥٠ جرام', '250 g', 35, 40, 10], ['500g', '٥٠٠ جرام', '500 g', 65, 9, 8]], { origin: ['الإسماعيلية', 'Ismailia'], tag: 'new', supplier: 'sup-nubaria', rating: 4.8, reviews: 96 }),
  P('avocado', 'fruits', ['أفوكادو', 'Avocados'], ['أفوكادو هاس مصري، بيتباع شبه مستوي ويبقى جاهز في يوم أو اتنين.', 'Egyptian Hass avocados, sold nearly ripe and ready in a day or two.'], [['2pc', '٢ حبة', '2 pcs', 75, 22, 8], ['4pc', '٤ حبات', '4 pcs', 140, 4, 6]], { origin: ['النوبارية', 'Nubaria'], supplier: 'sup-nubaria', rating: 4.4, reviews: 77 }),
  P('persimmon', 'fruits', ['كاكا', 'Persimmons'], ['كاكا طرية وحلوة زي العسل، موسمها قصير فاستغلّه.', 'Soft, honey-sweet persimmons. The season is short.'], [['1kg', '١ كيلو', '1 kg', 55, 34, 10]], { origin: ['المنوفية', 'Menoufia'], tag: 'seasonal', supplier: 'sup-nubaria', rating: 4.5, reviews: 63, weighed: true }),

  /* ---------- Vegetables & greens ---------- */
  P('tomato', 'vegetables', ['طماطم', 'Tomatoes'], ['طماطم بلدي حمرا ومتماسكة، للسلطة والصلصة والطبيخ.', 'Firm, red baladi tomatoes for salad, sauce and stews.'], [['1kg', '١ كيلو', '1 kg', 25, 210, 40], ['3kg', '٣ كيلو', '3 kg', 70, 54, 15, 75]], { origin: ['الفيوم', 'Fayoum'], supplier: 'sup-fayoum', rating: 4.6, reviews: 620, weighed: true }),
  P('potato', 'vegetables', ['بطاطس', 'Potatoes'], ['بطاطس صفرا تنفع للقلي والفرن، مختارة حجم متوسط.', 'All-purpose yellow potatoes for frying or roasting, medium size.'], [['1kg', '١ كيلو', '1 kg', 22, 260, 50], ['3kg', '٣ كيلو', '3 kg', 60, 70, 15]], { origin: ['المنوفية', 'Menoufia'], supplier: 'sup-fayoum', rating: 4.6, reviews: 540, weighed: true }),
  P('onion', 'vegetables', ['بصل أحمر', 'Red onions'], ['بصل أحمر ناشف، طعمه أخف للسلطة وقوي في التشويح.', 'Dry red onions: mild in salads, deep in a sauté.'], [['1kg', '١ كيلو', '1 kg', 20, 180, 40]], { origin: ['سوهاج', 'Sohag'], supplier: 'sup-fayoum', rating: 4.5, reviews: 302, weighed: true }),
  P('cucumber', 'vegetables', ['خيار', 'Cucumbers'], ['خيار بلدي صغير مقرمش، من الصوب لبيتك.', 'Small, crunchy baladi cucumbers from the greenhouse to your door.'], [['1kg', '١ كيلو', '1 kg', 26, 120, 30]], { origin: ['الفيوم', 'Fayoum'], supplier: 'sup-fayoum', rating: 4.7, reviews: 333, weighed: true }),
  P('bell-pepper', 'vegetables', ['فلفل ألوان', 'Mixed bell peppers'], ['فلفل أحمر وأصفر وأخضر، حلو ومقرمش للسلطات والمحشي.', 'Red, yellow and green peppers: sweet and crisp for salads or stuffing.'], [['500g', '٥٠٠ جرام', '500 g', 40, 60, 15], ['1kg', '١ كيلو', '1 kg', 75, 28, 10]], { origin: ['النوبارية', 'Nubaria'], supplier: 'sup-fayoum', rating: 4.5, reviews: 151 }),
  P('zucchini', 'vegetables', ['كوسة', 'Zucchini'], ['كوسة صغيرة طرية، تنفع للمحشي وللطاجن.', 'Small, tender zucchini for stuffing or a tagine.'], [['1kg', '١ كيلو', '1 kg', 30, 72, 20]], { origin: ['الفيوم', 'Fayoum'], supplier: 'sup-fayoum', rating: 4.4, reviews: 119, weighed: true }),
  P('carrot', 'vegetables', ['جزر', 'Carrots'], ['جزر مسكّر ولونه برتقاني غامق، للسلطة والشوربة والعصير.', 'Sweet, deep-orange carrots for salads, soups and juice.'], [['1kg', '١ كيلو', '1 kg', 20, 140, 30]], { origin: ['الدقهلية', 'Dakahlia'], supplier: 'sup-fayoum', rating: 4.6, reviews: 207, weighed: true }),
  P('sweet-potato', 'vegetables', ['بطاطا', 'Sweet potatoes'], ['بطاطا بلدي مسكّرة، اشويها في الفرن زي بتاعة الشارع.', 'Sweet baladi sweet potatoes. Roast them like the street carts do.'], [['1kg', '١ كيلو', '1 kg', 25, 88, 20]], { origin: ['الدقهلية', 'Dakahlia'], tag: 'seasonal', supplier: 'sup-fayoum', rating: 4.8, reviews: 174, weighed: true }),
  P('lemon', 'vegetables', ['ليمون بلدي', 'Baladi lemons'], ['ليمون بلدي صغير عصيره كتير وريحته قوية.', 'Small baladi lemons: very juicy and intensely fragrant.'], [['500g', '٥٠٠ جرام', '500 g', 30, 80, 20], ['1kg', '١ كيلو', '1 kg', 55, 36, 10]], { origin: ['القليوبية', 'Qalyubia'], supplier: 'sup-fayoum', rating: 4.7, reviews: 266 }),
  P('molokhia', 'vegetables', ['ملوخية خضرا', 'Fresh molokhia'], ['ورق ملوخية طازة متنقي ومغسول، جاهز للخرط.', 'Fresh jute-mallow leaves, picked over and washed, ready to chop.'], [['500g', '٥٠٠ جرام', '500 g', 20, 48, 12]], { origin: ['الفيوم', 'Fayoum'], tag: 'local', supplier: 'sup-fayoum', rating: 4.6, reviews: 158 }),
  P('herbs', 'vegetables', ['باقة خضرة', 'Herb bundle'], ['بقدونس وشبت وكسبرة خضرا في باقة واحدة، للسلطة والمحشي.', 'Parsley, dill and coriander in one bundle for salads and stuffing.'], [['1pc', 'باقة', '1 bundle', 15, 70, 20]], { origin: ['القليوبية', 'Qalyubia'], supplier: 'sup-fayoum', rating: 4.5, reviews: 98 }),
  P('garlic', 'vegetables', ['توم بلدي', 'Baladi garlic'], ['توم بلدي فصوصه صغيرة وطعمه حرّاق.', 'Baladi garlic with small, punchy cloves.'], [['250g', '٢٥٠ جرام', '250 g', 25, 90, 20], ['500g', '٥٠٠ جرام', '500 g', 45, 40, 10]], { origin: ['بني سويف', 'Beni Suef'], supplier: 'sup-fayoum', rating: 4.6, reviews: 132 }),

  /* ---------- Dairy & eggs ---------- */
  P('milk', 'dairy', ['لبن طازة كامل الدسم', 'Fresh full-cream milk'], ['لبن بقري مبستر بيتعبّى كل يوم، من غير أي إضافات.', 'Pasteurised cow’s milk, bottled daily with nothing added.'], [['1l', '١ لتر', '1 L', 48, 90, 25], ['2l', '٢ لتر', '2 L', 92, 40, 12]], { origin: ['المنوفية', 'Menoufia'], supplier: 'sup-dairy', rating: 4.7, reviews: 480 }),
  P('eggs', 'dairy', ['بيض بلدي', 'Baladi eggs'], ['بيض بلدي من فراخ متربية في الهوا، صفاره غامق.', 'Baladi eggs from free-roaming hens, with deep-yellow yolks.'], [['15pc', '١٥ بيضة', '15 eggs', 105, 60, 15], ['30pc', '٣٠ بيضة', '30 eggs', 200, 26, 10]], { origin: ['الشرقية', 'Sharqia'], supplier: 'sup-dairy', rating: 4.8, reviews: 512 }),
  P('domiati', 'dairy', ['جبنة دمياطي', 'Domiati cheese'], ['جبنة بيضا طرية على الطريقة الدمياطي، ملحها معتدل.', 'Soft white cheese made the Damietta way, gently salted.'], [['500g', '٥٠٠ جرام', '500 g', 85, 44, 12], ['1kg', '١ كيلو', '1 kg', 160, 20, 6]], { origin: ['دمياط', 'Damietta'], tag: 'local', supplier: 'sup-dairy', rating: 4.6, reviews: 231 }),
  P('roumy', 'dairy', ['جبنة رومي', 'Aged Roumy cheese'], ['رومي معتّق ٦ شهور، طعمه حاد ومناسب للسندوتشات والمكرونة.', 'Roumy aged six months: sharp, for sandwiches and baked pasta.'], [['250g', '٢٥٠ جرام', '250 g', 110, 38, 10], ['500g', '٥٠٠ جرام', '500 g', 210, 16, 6]], { origin: ['الدقهلية', 'Dakahlia'], supplier: 'sup-dairy', rating: 4.7, reviews: 174 }),
  P('yogurt', 'dairy', ['زبادي', 'Plain yogurt'], ['زبادي بلدي سميك في علب صغيرة.', 'Thick, set yogurt in single cups.'], [['4pc', '٤ علب', '4 cups', 40, 70, 20], ['8pc', '٨ علب', '8 cups', 76, 30, 10]], { origin: ['المنوفية', 'Menoufia'], supplier: 'sup-dairy', rating: 4.5, reviews: 205 }),
  P('butter', 'dairy', ['زبدة فلاحي', 'Farm butter'], ['زبدة طبيعي من قشطة اللبن البقري.', 'Natural butter churned from cow’s cream.'], [['250g', '٢٥٠ جرام', '250 g', 95, 34, 10]], { origin: ['المنوفية', 'Menoufia'], supplier: 'sup-dairy', rating: 4.6, reviews: 88 }),

  /* ---------- Bakery ---------- */
  P('baladi-bread', 'bakery', ['عيش بلدي', 'Baladi bread'], ['عيش بلدي بالردة طالع من الفرن الصبح، منفوخ وسخن.', 'Wholemeal baladi bread from this morning’s bake, puffed and warm.'], [['5pc', '٥ أرغفة', '5 loaves', 15, 120, 30], ['10pc', '١٠ أرغفة', '10 loaves', 28, 60, 15]], { supplier: 'sup-bakery', rating: 4.7, reviews: 390 }),
  P('fino', 'bakery', ['عيش فينو', 'Fino rolls'], ['فينو طري للسندوتشات والفطار.', 'Soft fino rolls for sandwiches and breakfast.'], [['6pc', '٦ أصابع', '6 rolls', 18, 80, 20]], { supplier: 'sup-bakery', rating: 4.5, reviews: 210 }),
  P('croissant', 'bakery', ['كرواسون زبدة', 'Butter croissants'], ['كرواسون بزبدة طبيعي، طبقاته مقرمشة.', 'All-butter croissants with crisp, flaky layers.'], [['4pc', '٤ قطع', '4 pcs', 80, 26, 8]], { supplier: 'sup-bakery', tag: 'new', rating: 4.6, reviews: 74 }),
  P('sourdough', 'bakery', ['عيش ساوردو', 'Sourdough loaf'], ['ساوردو بتخمير ٢٤ ساعة، قشرته مقرمشة وجواه طري.', 'Slow 24-hour sourdough with a crackly crust and soft crumb.'], [['1pc', 'رغيف', '1 loaf', 85, 18, 6]], { supplier: 'sup-bakery', rating: 4.8, reviews: 66 }),
  P('feteer', 'bakery', ['فطير مشلتت', 'Feteer meshaltet'], ['فطير مشلتت بالسمنة البلدي، يتاكل بالعسل أو الجبنة القديمة.', 'Flaky layered feteer made with baladi ghee. Eat with honey or aged cheese.'], [['m', 'وسط', 'Medium', 120, 20, 6], ['l', 'كبير', 'Large', 180, 12, 4]], { origin: ['المنوفية', 'Menoufia'], tag: 'local', supplier: 'sup-bakery', rating: 4.9, reviews: 143 }),

  /* ---------- Meat, poultry & fish ---------- */
  P('chicken-whole', 'meat', ['فرخة بلدي كاملة', 'Whole baladi chicken'], ['فرخة بلدي متنضفة وجاهزة للطبخ، الوزن تقريبي.', 'Cleaned, oven-ready baladi chicken. Weight is approximate.'], [['s', '١٫٢–١٫٤ كيلو', '1.2–1.4 kg', 210, 30, 8], ['l', '١٫٦–١٫٨ كيلو', '1.6–1.8 kg', 265, 18, 6]], { origin: ['الشرقية', 'Sharqia'], supplier: 'sup-meat', rating: 4.6, reviews: 220 }),
  P('chicken-breast', 'meat', ['صدور فراخ فيليه', 'Chicken breast fillet'], ['صدور فراخ متقطعة فيليه، من غير جلد ولا عضم.', 'Skinless, boneless chicken breast, cut into fillets.'], [['500g', '٥٠٠ جرام', '500 g', 135, 50, 12], ['1kg', '١ كيلو', '1 kg', 260, 22, 8]], { origin: ['الشرقية', 'Sharqia'], supplier: 'sup-meat', rating: 4.7, reviews: 306 }),
  P('beef-mince', 'meat', ['لحمة مفرومة', 'Minced beef'], ['لحمة بقري مفرومة طازة، نسبة دهن ١٥٪ تقريباً.', 'Freshly minced beef, around 15% fat.'], [['500g', '٥٠٠ جرام', '500 g', 245, 36, 10], ['1kg', '١ كيلو', '1 kg', 480, 14, 5]], { supplier: 'sup-meat', rating: 4.6, reviews: 188 }),
  P('beef-cubes', 'meat', ['لحمة كندوز مكعبات', 'Beef cubes'], ['كندوز متقطع مكعبات للطواجن والفتة.', 'Diced beef for slow-cooked stews and fatta.'], [['500g', '٥٠٠ جرام', '500 g', 240, 28, 8], ['1kg', '١ كيلو', '1 kg', 470, 12, 5]], { supplier: 'sup-meat', rating: 4.5, reviews: 129 }),
  P('tilapia', 'meat', ['سمك بلطي', 'Tilapia'], ['بلطي نيلي متنضف ومتقشر، جاهز للشوي أو القلي.', 'Nile tilapia, scaled and cleaned, ready to grill or fry.'], [['1kg', '١ كيلو', '1 kg', 95, 40, 10]], { origin: ['كفر الشيخ', 'Kafr El Sheikh'], supplier: 'sup-meat', rating: 4.4, reviews: 161, weighed: true }),

  /* ---------- Pantry ---------- */
  P('rice', 'pantry', ['رز مصري', 'Egyptian rice'], ['رز مصري حبة قصيرة، بيطلع مفلفل في المحشي والطبيخ.', 'Short-grain Egyptian rice that cooks up fluffy for stuffing and everyday meals.'], [['1kg', '١ كيلو', '1 kg', 38, 160, 40], ['5kg', '٥ كيلو', '5 kg', 180, 40, 10]], { origin: ['كفر الشيخ', 'Kafr El Sheikh'], supplier: 'sup-pantry', rating: 4.7, reviews: 455 }),
  P('lentils', 'pantry', ['عدس أصفر', 'Yellow lentils'], ['عدس أصفر مقشور لشوربة العدس في الشتا.', 'Split yellow lentils for a proper winter lentil soup.'], [['1kg', '١ كيلو', '1 kg', 72, 70, 20]], { supplier: 'sup-pantry', rating: 4.6, reviews: 198 }),
  P('fava', 'pantry', ['فول بلدي ناشف', 'Dried fava beans'], ['فول بلدي للتدميس في البيت، حباته صغيرة ومتساوية.', 'Small, even baladi fava beans for slow-cooked ful at home.'], [['1kg', '١ كيلو', '1 kg', 62, 66, 18]], { supplier: 'sup-pantry', rating: 4.5, reviews: 121 }),
  P('olive-oil', 'pantry', ['زيت زيتون سيوي بكر', 'Siwa extra-virgin olive oil'], ['عصرة أولى على البارد من زيتون سيوة، طعمه فاكهي وفيه لسعة خفيفة.', 'Cold first pressing from Siwa olives: fruity, with a gentle peppery finish.'], [['500ml', '٥٠٠ مل', '500 ml', 260, 30, 8], ['1l', '١ لتر', '1 L', 490, 14, 5, 540]], { origin: ['سيوة', 'Siwa'], tag: 'organic', supplier: 'sup-siwa', rating: 4.9, reviews: 167 }),
  P('honey', 'pantry', ['عسل نحل برسيم', 'Clover honey'], ['عسل برسيم مصري خام، من غير تسخين ولا تكرير.', 'Raw Egyptian clover honey, never heated or filtered fine.'], [['500g', '٥٠٠ جرام', '500 g', 220, 32, 8, 250], ['1kg', '١ كيلو', '1 kg', 420, 12, 4]], { origin: ['الفيوم', 'Fayoum'], supplier: 'sup-pantry', rating: 4.8, reviews: 233 }),
  P('tahini', 'pantry', ['طحينة', 'Tahini'], ['طحينة سمسم محمص ناعمة، للسلطة والحلويات.', 'Smooth roasted-sesame tahini for dressings and sweets.'], [['300g', '٣٠٠ جرام', '300 g', 85, 44, 12], ['600g', '٦٠٠ جرام', '600 g', 160, 20, 6]], { supplier: 'sup-pantry', rating: 4.6, reviews: 142 }),
  P('tea', 'pantry', ['شاي ناعم', 'Loose black tea'], ['شاي أسود ناعم، كوباية تقيلة على الصبح.', 'Fine loose black tea for a strong morning glass.'], [['250g', '٢٥٠ جرام', '250 g', 75, 58, 15]], { supplier: 'sup-pantry', rating: 4.5, reviews: 260 }),
  P('coffee', 'pantry', ['بن محوّج', 'Turkish coffee with cardamom'], ['بن تحميص وسط مطحون ناعم بالحبهان، للقهوة التركي.', 'Medium-roast coffee ground fine with cardamom, for Turkish coffee.'], [['250g', '٢٥٠ جرام', '250 g', 160, 26, 8]], { supplier: 'sup-pantry', tag: 'new', rating: 4.7, reviews: 91 }),

  /* ---------- Dates & nuts ---------- */
  P('siwa-dates', 'dates', ['تمر سيوي', 'Siwa dates'], ['تمر سيوي نص جاف من واحة سيوة، حلاوته هادية.', 'Semi-dry dates from Siwa Oasis with a gentle, caramel sweetness.'], [['500g', '٥٠٠ جرام', '500 g', 95, 48, 12], ['1kg', '١ كيلو', '1 kg', 180, 22, 6]], { origin: ['سيوة', 'Siwa'], tag: 'local', supplier: 'sup-siwa', rating: 4.8, reviews: 301 }),
  P('medjool', 'dates', ['تمر مجدول', 'Medjool dates'], ['مجدول كبير وطري من الوادي الجديد.', 'Large, soft Medjool dates from the New Valley.'], [['500g', '٥٠٠ جرام', '500 g', 220, 5, 5]], { origin: ['الوادي الجديد', 'New Valley'], supplier: 'sup-siwa', rating: 4.9, reviews: 118 }),
  P('almonds', 'dates', ['لوز محمص', 'Roasted almonds'], ['لوز محمص من غير ملح، سناك صحي.', 'Unsalted roasted almonds. An easy, healthy snack.'], [['250g', '٢٥٠ جرام', '250 g', 150, 30, 8]], { supplier: 'sup-pantry', rating: 4.6, reviews: 84 }),
  P('dried-figs', 'dates', ['تين مجفف', 'Dried figs'], ['تين مجفف طري، حلو مع الزبادي والفطار.', 'Soft dried figs, lovely with yogurt at breakfast.'], [['250g', '٢٥٠ جرام', '250 g', 110, 24, 8]], { origin: ['مطروح', 'Matrouh'], supplier: 'sup-siwa', rating: 4.5, reviews: 52 }),

  /* ---------- Juices & drinks ---------- */
  P('orange-juice', 'drinks', ['عصير برتقال فريش', 'Fresh orange juice'], ['برتقال بلدي معصور النهاردة، من غير سكر ولا مية.', 'Baladi oranges pressed today. No sugar, no water.'], [['1l', '١ لتر', '1 L', 60, 34, 10]], { supplier: 'sup-bakery', rating: 4.8, reviews: 156 }),
  P('sugarcane', 'drinks', ['عصير قصب', 'Sugarcane juice'], ['قصب صعيدي معصور ومتبرّد، زي محل العصير.', 'Upper-Egypt sugarcane, pressed and chilled like the juice shop makes it.'], [['1l', '١ لتر', '1 L', 35, 30, 10]], { origin: ['قنا', 'Qena'], tag: 'local', supplier: 'sup-bakery', rating: 4.7, reviews: 122 }),
  P('lemon-mint', 'drinks', ['ليمون بالنعناع', 'Lemon & mint'], ['ليمون بلدي ونعناع فريش، مسكّر خفيف.', 'Baladi lemon and fresh mint, lightly sweetened.'], [['1l', '١ لتر', '1 L', 45, 28, 10]], { supplier: 'sup-bakery', rating: 4.6, reviews: 87 }),
  P('hibiscus', 'drinks', ['كركديه ساقع', 'Iced hibiscus'], ['كركديه أسواني منقوع على البارد، لونه ياقوتي وطعمه مِزّ.', 'Aswan hibiscus cold-steeped into a ruby, tart drink.'], [['1l', '١ لتر', '1 L', 40, 26, 10]], { origin: ['أسوان', 'Aswan'], supplier: 'sup-bakery', rating: 4.7, reviews: 69 }),
];

export const SCENES = {
  hero: '/images/scenes/hero.jpg',
  farm: '/images/scenes/farm.jpg',
  delivery: '/images/scenes/delivery.jpg',
  dates: '/images/scenes/dates.jpg',
  bakery: '/images/scenes/bakery.jpg',
  basket: '/images/scenes/basket.jpg',
};
