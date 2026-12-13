import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { ProductQuickView } from './components/ProductQuickView';
import { ShelfHero } from './components/ShelfHero';
import { StoreCatalog } from './components/StoreCatalog';
import {
  CartItem,
  CompletedOrder,
  PlushProduct,
  PlushSizeId,
} from './data/products';
import { PLATE_PROXY_URL, processAtelierPlate } from './utils/plateProcessor';

const CART_STORAGE_KEY = 'puffle_eg_cart_v1';
const ORDERS_STORAGE_KEY = 'puffle_eg_orders_v1';

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [plateUrl, setPlateUrl] = useState<string>(PLATE_PROXY_URL);
  const [stoneUrl, setStoneUrl] = useState<string | null>(null);
  const [isHeroZoomed, setIsHeroZoomed] = useState<boolean>(false);

  const [cart, setCart] = useState<CartItem[]>(() => loadStored<CartItem[]>(CART_STORAGE_KEY, []));
  const [orders, setOrders] = useState<CompletedOrder[]>(() =>
    loadStored<CompletedOrder[]>(ORDERS_STORAGE_KEY, [])
  );

  const [promoCode, setPromoCode] = useState<string>('');
  const [promoDiscountRate, setPromoDiscountRate] = useState<number>(0);

  const [selectedProduct, setSelectedProduct] = useState<PlushProduct | null>(null);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(false);

  const pillRef = useRef<HTMLElement | null>(null);
  const bubbleRef = useRef<HTMLSpanElement | null>(null);

  // Runtime image processing (bunny left eye patch + phone stone texture)
  useEffect(() => {
    let active = true;
    let cleanupFn: (() => void) | null = null;

    processAtelierPlate()
      .then((res) => {
        if (!active) {
          res.cleanup();
          return;
        }
        cleanupFn = res.cleanup;
        setPlateUrl(res.plateUrl);
        setStoneUrl(res.stoneUrl);
        document.body.classList.add('ready');
      })
      .catch(() => {
        if (active) {
          setPlateUrl(PLATE_PROXY_URL);
          setStoneUrl(null);
          document.body.classList.add('ready');
        }
      });

    return () => {
      active = false;
      cleanupFn?.();
    };
  }, []);

  // Persist cart & orders
  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // ignore storage quota errors
    }
  }, [orders]);

  const totalBagCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const triggerBagBounce = useCallback(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    pillRef.current?.animate(
      [
        { transform: 'translateX(-50%) scale(1)' },
        { transform: 'translateX(-50%) scale(0.93)', offset: 0.35 },
        { transform: 'translateX(-50%) scale(1.05)', offset: 0.72 },
        { transform: 'translateX(-50%) scale(1)' },
      ],
      { duration: 420, easing: 'ease-out' }
    );
    bubbleRef.current?.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.45)', offset: 0.35 },
        { transform: 'scale(0.92)', offset: 0.7 },
        { transform: 'scale(1)' },
      ],
      { duration: 480, easing: 'ease-out' }
    );
  }, []);

  const addToCart = useCallback(
    (
      product: PlushProduct,
      size: PlushSizeId = 'standard',
      giftWrap = false,
      quantity = 1
    ) => {
      const key = `${product.id}::${size}::${giftWrap ? 'gift' : 'plain'}`;
      setCart((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          return prev.map((i) =>
            i.key === key ? { ...i, quantity: Math.min(15, i.quantity + quantity) } : i
          );
        }
        return [...prev, { key, productId: product.id, size, giftWrap, quantity }];
      });
      triggerBagBounce();
    },
    [triggerBagBounce]
  );

  const updateCartQty = useCallback((key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeCartItem = useCallback((key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const handleApplyPromo = useCallback((rawCode: string) => {
    const normalized = rawCode.trim().toUpperCase();
    if (normalized === 'PUFFLE10' || normalized === 'بافل10' || normalized === 'بافل١٠') {
      setPromoCode('PUFFLE10');
      setPromoDiscountRate(0.1);
      return { ok: true, message: 'تم تفعيل خصم ١٠٪ على طلبك بنجاح.' };
    }
    return { ok: false, message: 'الكود غير صالح. جرّب الكود الترحيبي PUFFLE10 لخصم ١٠٪.' };
  }, []);

  const handleRemovePromo = useCallback(() => {
    setPromoCode('');
    setPromoDiscountRate(0);
  }, []);

  const handleOrderComplete = useCallback((order: CompletedOrder) => {
    setOrders((prev) => [order, ...prev]);
    setCart([]);
    setPromoCode('');
    setPromoDiscountRate(0);
  }, []);

  const getBagBubbleRect = useCallback(() => {
    return bubbleRef.current?.getBoundingClientRect() ?? null;
  }, []);

  const scrollToSection = useCallback((id: string) => {
    if (isHeroZoomed) return;
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [isHeroZoomed]);

  return (
    <div className="min-h-screen bg-[#0f0b08] text-[#f8efe4]">
      {/* Fixed Atelier Brand Wordmark (RTL Top Right) */}
      <a
        href="#atelier-shelf"
        onClick={(e) => {
          e.preventDefault();
          scrollToSection('atelier-shelf');
        }}
        aria-label="بافل أتيليه الدمى — الصفحة الرئيسية"
        className="fixed z-30 right-4 sm:right-9 top-5 sm:top-7 flex flex-col items-start text-[#f8efe4] hover:text-[#f5d09f] transition-colors whitespace-nowrap"
      >
        <span className="font-ruqaa text-2xl sm:text-[28px] leading-none">بافل</span>
        <span className="mt-1 text-[9px] sm:text-[10px] text-[rgba(248,239,228,0.68)] tracking-wide">
          أتيليه الدمى المحشوة
        </span>
      </a>

      {/* Fixed Center Floating Navigation & Bag Pill */}
      <nav
        ref={pillRef}
        aria-label="التنقل والتسوق"
        className="fixed z-30 left-1/2 -translate-x-1/2 top-5 sm:top-6 h-10 sm:h-11 px-3 sm:px-5 rounded-full border border-[rgba(248,239,228,0.2)] bg-[rgba(20,15,11,0.58)] backdrop-blur-md flex items-center text-xs sm:text-[13px] text-[#f8efe4] shadow-lg whitespace-nowrap"
      >
        <button
          type="button"
          onClick={() => scrollToSection('atelier-shelf')}
          className="hover:text-[#f5d09f] transition-colors whitespace-nowrap shrink-0"
        >
          الرف
        </button>

        <span className="mx-2.5 sm:mx-3.5 opacity-60" aria-hidden="true">
          ·
        </span>

        <button
          type="button"
          onClick={() => scrollToSection('atelier-store')}
          className="hover:text-[#f5d09f] transition-colors whitespace-nowrap shrink-0"
        >
          المتجر
        </button>

        <span className="hidden sm:inline mx-3.5 opacity-60" aria-hidden="true">
          ·
        </span>

        <button
          type="button"
          onClick={() => scrollToSection('atelier-story')}
          className="hidden sm:inline hover:text-[#f5d09f] transition-colors whitespace-nowrap shrink-0"
        >
          الحرفة
        </button>

        <span className="mx-2.5 sm:mx-3.5 opacity-60" aria-hidden="true">
          ·
        </span>

        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          aria-label={`فتح حقيبة التسوق، ${totalBagCount} منتج`}
          className="inline-flex items-center hover:text-[#f5d09f] transition-colors whitespace-nowrap shrink-0"
        >
          <span>الحقيبة</span>
          <span
            ref={bubbleRef}
            className="mr-2 sm:mr-2.5 w-6 h-6 rounded-full bg-[#f8efe4] text-[#1b130d] font-semibold text-[11px] inline-flex items-center justify-center tabular-nums"
          >
            {totalBagCount}
          </span>
        </button>
      </nav>

      {/* Main Content: Full-Screen Interactive PUFFLE Shelf Hero -> Full Arabic E-Commerce Catalog */}
      <main>
        <ShelfHero
          plateUrl={plateUrl}
          stoneUrl={stoneUrl}
          onAddToBag={(product) => addToCart(product, 'standard', false, 1)}
          getBagBubbleRect={getBagBubbleRect}
          onScrollToStore={() => scrollToSection('atelier-store')}
          onZoomChange={setIsHeroZoomed}
        />

        <StoreCatalog
          plateUrl={plateUrl}
          onQuickAdd={(product) => addToCart(product, 'standard', false, 1)}
          onSelectProduct={(product) => setSelectedProduct(product)}
        />
      </main>

      {/* Product Quick View Modal */}
      <ProductQuickView
        product={selectedProduct}
        plateUrl={plateUrl}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={addToCart}
      />

      {/* Slide-Over Shopping Bag & Past Orders Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        plateUrl={plateUrl}
        items={cart}
        orders={orders}
        promoCode={promoCode}
        promoDiscountRate={promoDiscountRate}
        onApplyPromo={handleApplyPromo}
        onRemovePromo={handleRemovePromo}
        onClose={() => setIsCartOpen(false)}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeCartItem}
        onProceedToCheckout={() => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
      />

      {/* Complete Egyptian Local Payment Checkout Modal */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        items={cart}
        promoCode={promoCode}
        promoDiscountRate={promoDiscountRate}
        onClose={() => setIsCheckoutOpen(false)}
        onOrderComplete={handleOrderComplete}
      />
    </div>
  );
}
