export type ProductCategory = 'shelf' | 'forest' | 'sleep';

export type PlushSizeId = 'standard' | 'large';

export interface PlushProduct {
  id: string;
  editionNumber: string; // e.g. '01'
  firstWord: string;
  secondWord: string;
  fullName: string;
  priceEGP: number;
  largeExtraEGP: number;
  sizeCm: string;
  largeSizeCm: string;
  fur: string;
  filling: string;
  description: string;
  category: ProductCategory;
  categoryLabel: string;
  inStock: boolean;
  limitedRun?: boolean;
  /** Only for the 5 Signature Shelf products on the 1440x960 atelier plate */
  shelfIndex?: number;
  rect?: [number, number, number, number];
  /** Dedicated studio niche portrait for extended catalog items */
  imageUrl?: string;
}

export const GIFT_WRAP_PRICE_EGP = 95;
export const FREE_SHIPPING_THRESHOLD_EGP = 2500;
export const COD_FEE_EGP = 25;
export const FREE_COD_THRESHOLD_EGP = 3000;

export const PRODUCTS: PlushProduct[] = [
  // 5 Signature Shelf Editions (on the interactive dark stone wall)
  {
    id: 'cloud-bunny',
    editionNumber: '01',
    firstWord: 'أرنب',
    secondWord: 'السحاب',
    fullName: 'أرنب السحاب',
    priceEGP: 1450,
    largeExtraEGP: 340,
    sizeCm: '32 سم',
    largeSizeCm: '46 سم',
    fur: 'فرو الشوفان الناعم',
    filling: 'ألياف السحاب المعاد تدويرها',
    description:
      'أذنان طويلتان متدليتان ووجه ناعس هادئ، مخيط يدوياً لعناق ما قبل النوم وصباحات بطيئة دافئة.',
    category: 'shelf',
    categoryLabel: 'إصدارات الرف الأول',
    inStock: true,
    limitedRun: true,
    shelfIndex: 0,
    rect: [61, 155, 262, 582],
  },
  {
    id: 'mochi-seal',
    editionNumber: '02',
    firstWord: 'فقمة',
    secondWord: 'الموتشي',
    fullName: 'فقمة الموتشي',
    priceEGP: 1290,
    largeExtraEGP: 300,
    sizeCm: '24 سم',
    largeSizeCm: '36 سم',
    fur: 'فرو الخوخ المخملي',
    filling: 'ألياف السحاب المعاد تدويرها',
    description:
      'فقمة صغيرة مستديرة بفرو خوخي دافئ، طرية كحلوى الموتشي الدافئة ومريحة للضغط والعناق.',
    category: 'shelf',
    categoryLabel: 'إصدارات الرف الأول',
    inStock: true,
    shelfIndex: 1,
    rect: [347, 155, 553, 582],
  },
  {
    id: 'puff-axolotl',
    editionNumber: '03',
    firstWord: 'أكسولوتل',
    secondWord: 'القطن',
    fullName: 'أكسولوتل القطن',
    priceEGP: 1350,
    largeExtraEGP: 310,
    sizeCm: '26 سم',
    largeSizeCm: '38 سم',
    fur: 'فرو الكراميل الناعم',
    filling: 'ألياف السحاب المعاد تدويرها',
    description:
      'خياشيم وردية رقيقة وابتسامة دائمة مطرزة باليد، أهدأ صديق على رف الحضانة الليلية.',
    category: 'shelf',
    categoryLabel: 'إصدارات الرف الأول',
    inStock: true,
    limitedRun: true,
    shelfIndex: 2,
    rect: [625, 155, 818, 582],
  },
  {
    id: 'honey-bear',
    editionNumber: '04',
    firstWord: 'دب',
    secondWord: 'العسل',
    fullName: 'دب العسل',
    priceEGP: 1520,
    largeExtraEGP: 360,
    sizeCm: '30 سم',
    largeSizeCm: '44 سم',
    fur: 'فرو العسل الذهبي',
    filling: 'ألياف السحاب المعاد تدويرها',
    description:
      'دب كلاسيكي بربطة عنق من الساتان، مخالب مشغولة يدوياً ومستمع رائع لكل حكايات المساء.',
    category: 'shelf',
    categoryLabel: 'إصدارات الرف الأول',
    inStock: true,
    shelfIndex: 3,
    rect: [895, 155, 1095, 582],
  },
  {
    id: 'wool-sheep',
    editionNumber: '05',
    firstWord: 'خروف',
    secondWord: 'الصوف',
    fullName: 'خروف الصوف',
    priceEGP: 1390,
    largeExtraEGP: 320,
    sizeCm: '25 سم',
    largeSizeCm: '37 سم',
    fur: 'بوكلية كريمي مجعّد',
    filling: 'ألياف السحاب المعاد تدويرها',
    description:
      'صوف بوكلية كريمي مجعد وأنف صغير مطرز كالزر، يعدّ النجوم عنك لتنام بسلام عميق.',
    category: 'shelf',
    categoryLabel: 'إصدارات الرف الأول',
    inStock: true,
    shelfIndex: 4,
    rect: [1182, 155, 1383, 582],
  },

  // 6 Extended Atelier Collection Plushies (same handcrafted dark-niche family)
  {
    id: 'fennec-fox',
    editionNumber: '06',
    firstWord: 'ثعلب',
    secondWord: 'القمر',
    fullName: 'ثعلب القمر',
    priceEGP: 1580,
    largeExtraEGP: 350,
    sizeCm: '29 سم',
    largeSizeCm: '42 سم',
    fur: 'فرو الرمل الصحراوي وربطة كتان',
    filling: 'ألياف السحاب المعاد تدويرها',
    description:
      'ثعلب الفينك بأذنيه المخمليتين الكبيرتين وربطة الكتان الهادئة، مستوحى من ليالي الصحراء المصرية الصافية.',
    category: 'forest',
    categoryLabel: 'أصدقاء الغابة والصحراء',
    inStock: true,
    limitedRun: true,
    imageUrl: '/src/assets/images/plush_fennec_fox_1797156804799.jpg',
  },
  {
    id: 'red-panda',
    editionNumber: '07',
    firstWord: 'باندا',
    secondWord: 'الخيزران',
    fullName: 'باندا الخيزران',
    priceEGP: 1620,
    largeExtraEGP: 370,
    sizeCm: '31 سم',
    largeSizeCm: '45 سم',
    fur: 'فرو القرفة والكريم الفاخر',
    filling: 'ألياف السحاب المعاد تدويرها',
    description:
      'باندا أحمر دافئ بذيل مخطط كثيف يلتف حول قدميه وبطاقة أتيليه مطرزة على كفه الصغير.',
    category: 'forest',
    categoryLabel: 'أصدقاء الغابة والصحراء',
    inStock: true,
    imageUrl: '/src/assets/images/plush_red_panda_1797156797501.jpg',
  },
  {
    id: 'barn-owl',
    editionNumber: '08',
    firstWord: 'بومة',
    secondWord: 'السهر',
    fullName: 'بومة السهر',
    priceEGP: 1490,
    largeExtraEGP: 330,
    sizeCm: '27 سم',
    largeSizeCm: '39 سم',
    fur: 'بوكلية كريمي وأجنحة مخمل رمادي',
    filling: 'ألياف السحاب المعاد تدويرها',
    description:
      'وجه ناعم على هيئة قلب ومنقار عسلي مطرز بدقة، حارسة هادئة لرفوف الكتب وزوايا القراءة الليلية.',
    category: 'sleep',
    categoryLabel: 'رفاق النوم والسهر',
    inStock: true,
    imageUrl: '/src/assets/images/plush_barn_owl_1797156801576.jpg',
  },
  {
    id: 'boucle-hedgehog',
    editionNumber: '09',
    firstWord: 'قنفذ',
    secondWord: 'الكستناء',
    fullName: 'قنفذ الكستناء',
    priceEGP: 1240,
    largeExtraEGP: 280,
    sizeCm: '22 سم',
    largeSizeCm: '33 سم',
    fur: 'صوف بوكلية كستنائي وبطن شوفان',
    filling: 'ألياف السحاب المعاد تدويرها',
    description:
      'كرة دافئة من صوف البوكلية الكستنائي الناعم ببطن بلون الشوفان، يناسب راحة اليد ويهدئ الأعصاب.',
    category: 'forest',
    categoryLabel: 'أصدقاء الغابة والصحراء',
    inStock: true,
    imageUrl: '/src/assets/images/plush_boucle_hedgehog_1797156803199.jpg',
  },
  {
    id: 'velvet-kitten',
    editionNumber: '10',
    firstWord: 'قطة',
    secondWord: 'المخمل',
    fullName: 'قطة المخمل',
    priceEGP: 1420,
    largeExtraEGP: 320,
    sizeCm: '28 سم',
    largeSizeCm: '40 سم',
    fur: 'فرو عاجي كثيف وشريط ساتان خوخي',
    filling: 'ألياف السحاب المعاد تدويرها',
    description:
      'قطة شيرازية ناعسة الجفون بفرو عاجي شديد النعومة وفيونكة ساتان خوخية معقودة باليد.',
    category: 'sleep',
    categoryLabel: 'رفاق النوم والسهر',
    inStock: true,
    limitedRun: true,
    imageUrl: '/src/assets/images/plush_velvet_kitten_1797156808543.jpg',
  },
  {
    id: 'caramel-fawn',
    editionNumber: '11',
    firstWord: 'غزال',
    secondWord: 'السكون',
    fullName: 'غزال السكون',
    priceEGP: 1690,
    largeExtraEGP: 380,
    sizeCm: '33 سم',
    largeSizeCm: '47 سم',
    fur: 'فرو كراميل مرقط بكريمي ناعم',
    filling: 'ألياف السحاب المعاد تدويرها',
    description:
      'ظبي غابة مغمض العينين برموش مطرزة وبقع كريمية على ظهره، هدية فاخرة تدوم لسنوات طويلة.',
    category: 'sleep',
    categoryLabel: 'رفاق النوم والسهر',
    inStock: true,
    limitedRun: true,
    imageUrl: '/src/assets/images/plush_caramel_fawn_1797156804370.jpg',
  },
];

export const SHELF_PRODUCTS = PRODUCTS.filter((p) => p.shelfIndex !== undefined);

export interface GovernorateOption {
  id: string;
  name: string;
  shippingEGP: number;
  etaDays: string;
}

export const EGYPT_GOVERNORATES: GovernorateOption[] = [
  { id: 'cairo', name: 'القاهرة', shippingEGP: 75, etaDays: 'خلال ٢٤ – ٤٨ ساعة' },
  { id: 'giza', name: 'الجيزة والشيخ زايد وأكتوبر', shippingEGP: 75, etaDays: 'خلال ٢٤ – ٤٨ ساعة' },
  { id: 'alexandria', name: 'الإسكندرية', shippingEGP: 95, etaDays: 'خلال ٢ – ٣ أيام عمل' },
  { id: 'qalyubia', name: 'القليوبية', shippingEGP: 85, etaDays: 'خلال ٢ – ٣ أيام عمل' },
  { id: 'dakahlia', name: 'الدقهلية (المنصورة)', shippingEGP: 95, etaDays: 'خلال ٢ – ٤ أيام عمل' },
  { id: 'sharqia', name: 'الشرقية', shippingEGP: 95, etaDays: 'خلال ٢ – ٤ أيام عمل' },
  { id: 'gharbia', name: 'الغربية (طنطا)', shippingEGP: 95, etaDays: 'خلال ٢ – ٤ أيام عمل' },
  { id: 'monufia', name: 'المنوفية', shippingEGP: 95, etaDays: 'خلال ٢ – ٤ أيام عمل' },
  { id: 'canal', name: 'بورسعيد · الإسماعيلية · السويس', shippingEGP: 105, etaDays: 'خلال ٣ – ٤ أيام عمل' },
  { id: 'redsea', name: 'البحر الأحمر (الغردقة · الجونة)', shippingEGP: 125, etaDays: 'خلال ٣ – ٥ أيام عمل' },
  { id: 'upper', name: 'صعيد مصر (أسيوط · سوهاج · الأقصر · أسوان)', shippingEGP: 120, etaDays: 'خلال ٣ – ٥ أيام عمل' },
  { id: 'other', name: 'محافظات أخرى', shippingEGP: 115, etaDays: 'خلال ٣ – ٥ أيام عمل' },
];

export type PaymentMethodId =
  | 'instapay'
  | 'wallet'
  | 'card'
  | 'fawry'
  | 'cod'
  | 'installments';

export interface PaymentMethodInfo {
  id: PaymentMethodId;
  title: string;
  subtitle: string;
  badge?: string;
}

export const EGYPT_PAYMENT_METHODS: PaymentMethodInfo[] = [
  {
    id: 'instapay',
    title: 'إنستا باي (InstaPay)',
    subtitle: 'تحويل لحظي بدون عمولة عبر عنوان الدفع السريع',
    badge: 'الأسرع',
  },
  {
    id: 'wallet',
    title: 'المحافظ الإلكترونية',
    subtitle: 'فودافون كاش · اتصالات كاش · أورانج كاش · WE Pay',
  },
  {
    id: 'card',
    title: 'البطاقة البنكية',
    subtitle: 'بطاقة ميزة المصرية · فيزا · ماستركارد',
  },
  {
    id: 'fawry',
    title: 'فوري باي (Fawry)',
    subtitle: 'احصل على كود دفع فوري واسدد في أقرب منفذ خلال ٤٨ ساعة',
  },
  {
    id: 'cod',
    title: 'الدفع عند الاستلام',
    subtitle: 'ادفع نقداً عند باب المنزل (+25 ج.م · مجاني فوق 3,000 ج.م)',
  },
  {
    id: 'installments',
    title: 'التقسيط المحلي (valU / سهولة)',
    subtitle: 'قسّط طلبك على ٦ أو ١٢ شهراً بالجنيه المصري',
  },
];

export interface CartItem {
  key: string; // productId::size::giftWrap
  productId: string;
  size: PlushSizeId;
  giftWrap: boolean;
  quantity: number;
}

export interface CompletedOrder {
  orderNumber: string;
  createdAt: string;
  customerName: string;
  phone: string;
  governorateName: string;
  address: string;
  giftNote?: string;
  paymentMethod: PaymentMethodId;
  paymentMethodLabel: string;
  paymentReference?: string;
  installmentPlan?: string;
  items: Array<{
    productId: string;
    fullName: string;
    sizeLabel: string;
    giftWrap: boolean;
    quantity: number;
    unitPriceEGP: number;
  }>;
  subtotalEGP: number;
  discountEGP: number;
  shippingEGP: number;
  codFeeEGP: number;
  totalEGP: number;
  etaDays: string;
}

export function formatEGP(amount: number): string {
  return `${Math.round(amount).toLocaleString('en-US')} ج.م`;
}

export function getUnitPrice(product: PlushProduct, size: PlushSizeId, giftWrap: boolean): number {
  return (
    product.priceEGP +
    (size === 'large' ? product.largeExtraEGP : 0) +
    (giftWrap ? GIFT_WRAP_PRICE_EGP : 0)
  );
}

/** Computes exact CSS background-size & background-position for cropping a shelf niche from the 1440x960 plate */
export function getNicheCropStyle(
  rect: [number, number, number, number],
  plateUrl: string,
  padX = 16,
  padY = 16
): { backgroundImage: string; backgroundSize: string; backgroundPosition: string } {
  const [l, t, r, b] = rect;
  const x0 = Math.max(0, l - padX);
  const y0 = Math.max(0, t - padY);
  const x1 = Math.min(1440, r + padX);
  const y1 = Math.min(960, b + padY);
  const w = x1 - x0;
  const h = y1 - y0;
  const sizeX = (1440 / w) * 100;
  const sizeY = (960 / h) * 100;
  const posX = (x0 / (1440 - w)) * 100;
  const posY = (y0 / (960 - h)) * 100;

  return {
    backgroundImage: `url("${plateUrl}")`,
    backgroundSize: `${sizeX.toFixed(3)}% ${sizeY.toFixed(3)}%`,
    backgroundPosition: `${posX.toFixed(3)}% ${posY.toFixed(3)}%`,
  };
}
