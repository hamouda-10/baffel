import React, { useMemo, useState } from 'react';
import { Check, Eye, Search, ShoppingBag, SlidersHorizontal } from 'lucide-react';
import {
  formatEGP,
  FREE_SHIPPING_THRESHOLD_EGP,
  getNicheCropStyle,
  PlushProduct,
  ProductCategory,
  PRODUCTS,
} from '../data/products';

interface StoreCatalogProps {
  plateUrl: string;
  onQuickAdd: (product: PlushProduct) => void;
  onSelectProduct: (product: PlushProduct) => void;
}

type FilterValue = 'all' | ProductCategory;
type SortValue = 'featured' | 'price-asc' | 'price-desc';

const CATEGORY_TABS: Array<{ id: FilterValue; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'shelf', label: 'إصدارات الرف الأول' },
  { id: 'forest', label: 'أصدقاء الغابة والصحراء' },
  { id: 'sleep', label: 'رفاق النوم والسهر' },
];

export const StoreCatalog: React.FC<StoreCatalogProps> = ({
  plateUrl,
  onQuickAdd,
  onSelectProduct,
}) => {
  const [category, setCategory] = useState<FilterValue>('all');
  const [sortBy, setSortBy] = useState<SortValue>('featured');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = PRODUCTS.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (!q) return true;
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.fur.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.priceEGP - b.priceEGP);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.priceEGP - a.priceEGP);
    }
    return list;
  }, [category, searchQuery, sortBy]);

  const handleQuickAddClick = (product: PlushProduct) => {
    onQuickAdd(product);
    setJustAddedId(product.id);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === product.id ? null : curr));
    }, 1300);
  };

  return (
    <div id="atelier-store" className="relative z-10 bg-[#0f0b08] border-t border-[rgba(248,239,228,0.12)]">
      {/* Main Catalog Section */}
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-20 pb-24">
        {/* Section Heading */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-10 border-b border-[rgba(248,239,228,0.12)]">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm text-[#f5d09f] mb-3">
              المتجر الكامل · أسعار شاملة الضريبة بالجنيه المصري
            </p>
            <h2 className="font-ruqaa text-4xl sm:text-5xl text-[#f8efe4] leading-tight">
              مجموعة <span className="text-[#f5d09f]">الأتيليه</span> الكاملة
            </h2>
            <p className="mt-4 text-sm sm:text-base text-[rgba(248,239,228,0.74)] leading-relaxed">
              إلى جانب إصدارات الرف الخمسة، أضفنا ست شخصيات جديدة بنفس الخياطة اليدوية وفرو البوكلية الناعم.
              شحن مجاني في مصر للطلبات فوق {formatEGP(FREE_SHIPPING_THRESHOLD_EGP)}.
            </p>
          </div>

          {/* Search & Sort Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search
                className="w-4 h-4 text-[rgba(248,239,228,0.45)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن دمية أو نوع فرو..."
                aria-label="ابحث في المتجر"
                className="w-full h-11 pr-10 pl-4 rounded-lg bg-[#17110d] border border-[rgba(248,239,228,0.14)] text-sm text-[#f8efe4] placeholder:text-[rgba(248,239,228,0.42)] focus:border-[#f5d09f] transition-colors"
              />
            </div>

            <div className="relative sm:w-48">
              <SlidersHorizontal
                className="w-4 h-4 text-[rgba(248,239,228,0.45)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortValue)}
                aria-label="ترتيب المنتجات"
                className="w-full h-11 pr-10 pl-4 rounded-lg bg-[#17110d] border border-[rgba(248,239,228,0.14)] text-sm text-[#f8efe4] focus:border-[#f5d09f] transition-colors appearance-none cursor-pointer"
              >
                <option value="featured">الأكثر تميزاً</option>
                <option value="price-asc">السعر: الأقل للأعلى</option>
                <option value="price-desc">السعر: الأعلى للأقل</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 py-6">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#17110d] rounded-lg border border-[rgba(248,239,228,0.1)]">
            {CATEGORY_TABS.map((tab) => {
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategory(tab.id)}
                  className={`px-3.5 py-2 text-xs sm:text-sm rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#f5d09f] text-[#17110d] font-semibold'
                      : 'text-[rgba(248,239,228,0.72)] hover:text-[#f8efe4]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <p className="text-xs sm:text-sm text-[rgba(248,239,228,0.58)] tabular-nums">
            عرض {filteredProducts.length} من أصل {PRODUCTS.length} إصدارات
          </p>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="py-20 text-center border border-[rgba(248,239,228,0.12)] rounded-xl bg-[#17110d]">
            <p className="font-ruqaa text-2xl text-[#f8efe4]">لم نعثر على دمية مطابقة لبحثك</p>
            <p className="mt-2 text-sm text-[rgba(248,239,228,0.64)]">
              جرّب البحث باسم آخر أو عرض جميع إصدارات الأتيليه.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory('all');
                setSearchQuery('');
              }}
              className="mt-5 px-5 py-2.5 text-sm font-medium rounded-lg bg-[#f5d09f] text-[#17110d] hover:bg-[#fae0ba] transition-colors"
            >
              عرض كل المنتجات
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {filteredProducts.map((product) => {
              const isAdded = justAddedId === product.id;
              const isShelfCrop = Boolean(product.rect);
              const imgFailed = brokenImages[product.id];

              return (
                <article
                  key={product.id}
                  className="group flex flex-col bg-[#16100c] border border-[rgba(248,239,228,0.12)] rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:border-[rgba(245,208,159,0.34)]"
                >
                  {/* Visual Portrait Container (uniform 3:4 aspect ratio) */}
                  <div
                    onClick={() => onSelectProduct(product)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectProduct(product);
                      }
                    }}
                    aria-label={`معاينة تفاصيل ${product.fullName}`}
                    className="relative aspect-[3/4] w-full overflow-hidden bg-[#0c0907] cursor-pointer"
                  >
                    {isShelfCrop && product.rect ? (
                      <div
                        className="w-full h-full transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                        style={getNicheCropStyle(product.rect, plateUrl, 28, 26)}
                      />
                    ) : product.imageUrl && !imgFailed ? (
                      <img
                        src={product.imageUrl}
                        alt={product.fullName}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [product.id]: true }))
                        }
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-[#1c140f] to-[#0d0907]">
                        <span className="font-ruqaa text-3xl text-[#f5d09f]">
                          {product.fullName}
                        </span>
                        <span className="mt-2 text-xs text-[rgba(248,239,228,0.55)]">
                          إصدار {product.editionNumber}
                        </span>
                      </div>
                    )}

                    {/* Subtle warm bottom scrim for visual continuity */}
                    <div
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#16100c] via-[#16100c]/30 to-transparent"
                      aria-hidden="true"
                    />

                    {/* Quick View hover trigger */}
                    <div className="absolute bottom-3 left-3 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0f0b08]/85 backdrop-blur-md border border-[rgba(248,239,228,0.18)] text-xs text-[#f8efe4]">
                        <Eye className="w-3.5 h-3.5 text-[#f5d09f]" aria-hidden="true" />
                        <span>معاينة سريعة</span>
                      </span>
                    </div>
                  </div>

                  {/* Clean Metadata & Purchase Footer */}
                  <div className="flex flex-col flex-1 p-5 sm:p-6">
                    {/* Unboxed clean metadata line (Zero-Pill Discipline) */}
                    <div className="flex items-center gap-2 text-xs text-[rgba(248,239,228,0.58)]">
                      <span className="tabular-nums">إصدار {product.editionNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span>{product.sizeCm}</span>
                      {product.limitedRun && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#f5d09f]">دفعة محدودة</span>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="mt-2 text-right font-ruqaa text-2xl sm:text-[26px] leading-snug text-[#f8efe4] hover:text-[#f5d09f] transition-colors"
                    >
                      {product.firstWord}{' '}
                      <span className="text-[#f5d09f]">{product.secondWord}</span>
                    </button>

                    <p className="mt-2 text-xs sm:text-sm text-[rgba(248,239,228,0.7)] leading-relaxed line-clamp-2">
                      {product.description}
                    </p>

                    <div className="mt-auto pt-5 flex items-center justify-between gap-3 border-t border-[rgba(248,239,228,0.1)]">
                      <div>
                        <p className="text-base sm:text-lg font-semibold text-[#f8efe4] tabular-nums">
                          {formatEGP(product.priceEGP)}
                        </p>
                        <p className="text-[11px] text-[rgba(248,239,228,0.52)]">
                          أو تقسيط valU شهرياً
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleQuickAddClick(product)}
                        className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                          isAdded
                            ? 'bg-emerald-900/60 text-emerald-200 border border-emerald-500/40'
                            : 'bg-[#f5d09f] text-[#17110d] hover:bg-[#fae0ba]'
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="w-4 h-4" aria-hidden="true" />
                            <span>تمت الإضافة</span>
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                            <span>أضف للحقيبة</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Craftsmanship & Egyptian Local Payment Assurance Section */}
      <section
        id="atelier-story"
        className="border-t border-[rgba(248,239,228,0.12)] bg-[#130e0a]"
      >
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-20">
          <div className="max-w-2xl mb-12">
            <p className="text-xs sm:text-sm text-[#f5d09f] mb-2">حرفة الأتيليه · تجربة تسوق مصرية متكاملة</p>
            <h2 className="font-ruqaa text-3xl sm:text-4xl text-[#f8efe4]">
              خياطة يدوية تدوم، ودفع محلي يناسب راحتك
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="pt-5 border-t border-[rgba(248,239,228,0.16)]">
              <p className="text-xs text-[#f5d09f] mb-2 tabular-nums">٠١. خامات آمنة وناعمة</p>
              <h3 className="font-ruqaa text-2xl text-[#f8efe4] mb-2">حشو سحابي مضاد للحساسية</h3>
              <p className="text-sm text-[rgba(248,239,228,0.68)] leading-relaxed">
                كل دمية محشوة بألياف السحاب المعاد تدويرها وملامح مطرزة بالكامل بدون قطع بلاستيكية حادة.
              </p>
            </div>

            <div className="pt-5 border-t border-[rgba(248,239,228,0.16)]">
              <p className="text-xs text-[#f5d09f] mb-2 tabular-nums">٠٢. إهداء بخط الرقعة</p>
              <h3 className="font-ruqaa text-2xl text-[#f8efe4] mb-2">بطاقة إهداء مكتوبة بعناية</h3>
              <p className="text-sm text-[rgba(248,239,228,0.68)] leading-relaxed">
                يمكنك إضافة صندوق هدايا قماشي مع بطاقة تهنئة مطبوعة بخط الرقعة العربي برسالتك الخاصة.
              </p>
            </div>

            <div className="pt-5 border-t border-[rgba(248,239,228,0.16)]">
              <p className="text-xs text-[#f5d09f] mb-2 tabular-nums">٠٣. دفع مصري متنوع</p>
              <h3 className="font-ruqaa text-2xl text-[#f8efe4] mb-2">إنستا باي · فوري · محافظ · ميزة</h3>
              <p className="text-sm text-[rgba(248,239,228,0.68)] leading-relaxed">
                ندعم إنستا باي وفودافون كاش وبطاقات ميزة وفيزا وفوري وتقسيط فاليو، إضافة إلى الدفع عند الاستلام.
              </p>
            </div>

            <div className="pt-5 border-t border-[rgba(248,239,228,0.16)]">
              <p className="text-xs text-[#f5d09f] mb-2 tabular-nums">٠٤. توصيل لكل المحافظات</p>
              <h3 className="font-ruqaa text-2xl text-[#f8efe4] mb-2">شحن سريع ومؤمّن</h3>
              <p className="text-sm text-[rgba(248,239,228,0.68)] leading-relaxed">
                توصيل خلال ٢٤–٤٨ ساعة للقاهرة والجيزة، و٢–٥ أيام لباقي المحافظات، ومجاني فوق {formatEGP(FREE_SHIPPING_THRESHOLD_EGP)}.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Quiet Footer */}
      <footer className="border-t border-[rgba(248,239,228,0.12)] bg-[#0c0907]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm text-[rgba(248,239,228,0.58)]">
          <div className="flex items-center gap-3">
            <span className="font-ruqaa text-xl text-[#f8efe4]">بافل</span>
            <span aria-hidden="true">·</span>
            <span>أتيليه الدمى المحشوة اليدوية · القاهرة، مصر</span>
          </div>
          <div className="flex items-center gap-4">
            <span>الأسعار بالجنيه المصري (EGP)</span>
            <span aria-hidden="true">·</span>
            <span>كود خصم ١٠٪ للزيارة الأولى: PUFFLE10</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
