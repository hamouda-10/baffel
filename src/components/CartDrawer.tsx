import React, { useEffect, useState } from 'react';
import { Gift, Minus, PackageCheck, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import {
  CartItem,
  CompletedOrder,
  formatEGP,
  FREE_SHIPPING_THRESHOLD_EGP,
  getNicheCropStyle,
  getUnitPrice,
  PRODUCTS,
} from '../data/products';

interface CartDrawerProps {
  isOpen: boolean;
  plateUrl: string;
  items: CartItem[];
  orders: CompletedOrder[];
  promoCode: string;
  promoDiscountRate: number;
  onApplyPromo: (code: string) => { ok: boolean; message: string };
  onRemovePromo: () => void;
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onProceedToCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  plateUrl,
  items,
  orders,
  promoCode,
  promoDiscountRate,
  onApplyPromo,
  onRemovePromo,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onProceedToCheckout,
}) => {
  const [activeTab, setActiveTab] = useState<'bag' | 'orders'>('bag');
  const [promoInput, setPromoInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const resolvedItems = items
    .map((item) => {
      const product = PRODUCTS.find((p) => p.id === item.productId);
      if (!product) return null;
      const unitPrice = getUnitPrice(product, item.size, item.giftWrap);
      return { item, product, unitPrice, lineTotal: unitPrice * item.quantity };
    })
    .filter(Boolean) as Array<{
    item: CartItem;
    product: (typeof PRODUCTS)[number];
    unitPrice: number;
    lineTotal: number;
  }>;

  const subtotal = resolvedItems.reduce((sum, r) => sum + r.lineTotal, 0);
  const discount = Math.round(subtotal * promoDiscountRate);
  const afterDiscount = Math.max(0, subtotal - discount);
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD_EGP - afterDiscount);
  const shippingProgress = Math.min(100, (afterDiscount / FREE_SHIPPING_THRESHOLD_EGP) * 100);

  const handlePromoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onApplyPromo(promoInput);
    setPromoFeedback(res);
    if (res.ok) setPromoInput('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="حقيبة التسوق"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full bg-[#140f0b] border-r border-[rgba(248,239,228,0.14)] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[rgba(248,239,228,0.12)]">
          <div>
            <h2 className="font-ruqaa text-2xl text-[#f8efe4]">حقيبة الأتيليه</h2>
            <p className="text-xs text-[rgba(248,239,228,0.58)] mt-0.5">
              أسعار بالجنيه المصري · شحن لكل المحافظات
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الحقيبة"
            className="w-9 h-9 rounded-full border border-[rgba(248,239,228,0.16)] flex items-center justify-center text-[#f8efe4] hover:border-[#f5d09f] hover:text-[#f5d09f] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Segmented Tabs: Bag vs Past Orders */}
        <div className="px-6 pt-4 pb-2">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#1c1510] border border-[rgba(248,239,228,0.1)]">
            <button
              type="button"
              onClick={() => setActiveTab('bag')}
              className={`py-2 text-xs font-medium rounded-md transition-colors ${
                activeTab === 'bag'
                  ? 'bg-[#f5d09f] text-[#17110d]'
                  : 'text-[rgba(248,239,228,0.7)] hover:text-[#f8efe4]'
              }`}
            >
              حقيبة التسوق ({items.reduce((s, i) => s + i.quantity, 0)})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`py-2 text-xs font-medium rounded-md transition-colors ${
                activeTab === 'orders'
                  ? 'bg-[#f5d09f] text-[#17110d]'
                  : 'text-[rgba(248,239,228,0.7)] hover:text-[#f8efe4]'
              }`}
            >
              طلباتي السابقة ({orders.length})
            </button>
          </div>
        </div>

        {activeTab === 'bag' ? (
          <>
            {/* Free Shipping Progress */}
            {resolvedItems.length > 0 && (
              <div className="px-6 py-3 border-b border-[rgba(248,239,228,0.1)]">
                <p className="text-xs text-[rgba(248,239,228,0.82)] mb-2">
                  {remainingForFreeShipping === 0 ? (
                    <span className="text-[#f5d09f]">
                      حصلت على شحن مجاني إلى جميع محافظات مصر
                    </span>
                  ) : (
                    <span>
                      أضف{' '}
                      <strong className="text-[#f5d09f] tabular-nums">
                        {formatEGP(remainingForFreeShipping)}
                      </strong>{' '}
                      للحصول على شحن مجاني داخل مصر
                    </span>
                  )}
                </p>
                <div className="h-1.5 w-full rounded-full bg-[rgba(248,239,228,0.1)] overflow-hidden">
                  <div
                    className="h-full bg-[#f5d09f] transition-all duration-300"
                    style={{ width: `${shippingProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Items Scroll Area */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              {resolvedItems.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-16">
                  <div className="w-14 h-14 rounded-full bg-[#1d1611] border border-[rgba(248,239,228,0.14)] flex items-center justify-center mb-4">
                    <ShoppingBag className="w-6 h-6 text-[#f5d09f]" aria-hidden="true" />
                  </div>
                  <p className="font-ruqaa text-2xl text-[#f8efe4]">الحقيبة فارغة حالياً</p>
                  <p className="mt-2 text-xs sm:text-sm text-[rgba(248,239,228,0.62)] max-w-xs">
                    اختر صديقك المحشو من الرف التفاعلي أو من مجموعة الأتيليه الكاملة بالأسفل.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-6 px-5 py-2.5 rounded-lg bg-[#f5d09f] text-[#17110d] text-xs font-semibold hover:bg-[#fae0ba] transition-colors"
                  >
                    العودة للتسوق
                  </button>
                </div>
              ) : (
                resolvedItems.map(({ item, product, unitPrice, lineTotal }) => (
                  <div
                    key={item.key}
                    className="flex gap-3.5 pb-4 border-b border-[rgba(248,239,228,0.1)]"
                  >
                    {/* Thumbnail */}
                    <div className="w-20 h-24 rounded-lg overflow-hidden bg-[#0c0907] shrink-0 border border-[rgba(248,239,228,0.12)]">
                      {product.rect ? (
                        <div
                          className="w-full h-full"
                          style={getNicheCropStyle(product.rect, plateUrl, 18, 18)}
                        />
                      ) : product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={product.fullName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : null}
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-ruqaa text-xl text-[#f8efe4] leading-snug">
                            {product.fullName}
                          </h3>
                          <p className="text-[11px] text-[rgba(248,239,228,0.6)] mt-0.5">
                            {item.size === 'large'
                              ? `حجم كبير (${product.largeSizeCm})`
                              : `قياسي (${product.sizeCm})`}
                          </p>
                          {item.giftWrap && (
                            <p className="text-[11px] text-[#f5d09f] mt-0.5 flex items-center gap-1">
                              <Gift className="w-3 h-3" aria-hidden="true" />
                              <span>مع تغليف هدية وبطاقة رقعة</span>
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.key)}
                          aria-label={`حذف ${product.fullName}`}
                          className="p-1.5 text-[rgba(248,239,228,0.45)] hover:text-red-300 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="mt-auto pt-3 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-md border border-[rgba(248,239,228,0.16)] bg-[#1c1510]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, -1)}
                            aria-label="تقليل الكمية"
                            className="w-7 h-7 flex items-center justify-center text-[#f8efe4] hover:text-[#f5d09f]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, 1)}
                            aria-label="زيادة الكمية"
                            className="w-7 h-7 flex items-center justify-center text-[#f8efe4] hover:text-[#f5d09f]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="text-left">
                          <span className="text-sm font-semibold text-[#f8efe4] tabular-nums">
                            {formatEGP(lineTotal)}
                          </span>
                          {item.quantity > 1 && (
                            <p className="text-[10px] text-[rgba(248,239,228,0.5)] tabular-nums">
                              {formatEGP(unitPrice)} للقطعة
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer Totals & Promo */}
            {resolvedItems.length > 0 && (
              <div className="px-6 py-5 border-t border-[rgba(248,239,228,0.12)] bg-[#110c09] space-y-4">
                {/* Promo code form */}
                {promoCode ? (
                  <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#1c1510] border border-[#f5d09f]/35 text-xs">
                    <span className="flex items-center gap-1.5 text-[#f5d09f]">
                      <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>تم تطبيق الكود {promoCode} (خصم ١٠٪)</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onRemovePromo();
                        setPromoFeedback(null);
                      }}
                      className="text-[rgba(248,239,228,0.65)] hover:text-[#f8efe4]"
                    >
                      إزالة
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handlePromoSubmit} className="space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value)}
                        placeholder="كود الخصم (جرّب PUFFLE10)"
                        className="flex-1 h-10 px-3 rounded-lg bg-[#1b140f] border border-[rgba(248,239,228,0.14)] text-xs text-[#f8efe4] placeholder:text-[rgba(248,239,228,0.42)]"
                      />
                      <button
                        type="submit"
                        className="px-4 h-10 rounded-lg border border-[rgba(248,239,228,0.2)] text-xs font-medium text-[#f8efe4] hover:border-[#f5d09f] hover:text-[#f5d09f] transition-colors whitespace-nowrap"
                      >
                        تطبيق
                      </button>
                    </div>
                    {promoFeedback && (
                      <p
                        className={`text-[11px] ${
                          promoFeedback.ok ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {promoFeedback.message}
                      </p>
                    )}
                  </form>
                )}

                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[rgba(248,239,228,0.7)]">
                    <span>المجموع الفرعي</span>
                    <span className="tabular-nums">{formatEGP(subtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-emerald-300">
                      <span>الخصم ({promoCode})</span>
                      <span className="tabular-nums">- {formatEGP(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-semibold text-[#f8efe4] pt-2 border-t border-[rgba(248,239,228,0.1)]">
                    <span>الإجمالي المبدئي</span>
                    <span className="tabular-nums">{formatEGP(afterDiscount)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onProceedToCheckout}
                  className="w-full h-12 rounded-lg bg-[#f5d09f] text-[#17110d] font-semibold text-sm hover:bg-[#fae0ba] transition-colors"
                >
                  إتمام الطلب واختيار وسيلة الدفع
                </button>
              </div>
            )}
          </>
        ) : (
          /* Past Orders Tab */
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
            {orders.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-16">
                <div className="w-14 h-14 rounded-full bg-[#1d1611] border border-[rgba(248,239,228,0.14)] flex items-center justify-center mb-4">
                  <PackageCheck className="w-6 h-6 text-[#f5d09f]" aria-hidden="true" />
                </div>
                <p className="font-ruqaa text-2xl text-[#f8efe4]">لا توجد طلبات مسجلة بعد</p>
                <p className="mt-2 text-xs text-[rgba(248,239,228,0.62)]">
                  ستظهر هنا جميع طلباتك المؤكدة مع أرقام التتبع وأكواد الدفع.
                </p>
              </div>
            ) : (
              orders.map((order) => (
                <div
                  key={order.orderNumber}
                  className="p-4 rounded-xl bg-[#1b140f] border border-[rgba(248,239,228,0.14)] space-y-2.5 text-xs"
                >
                  <div className="flex items-center justify-between border-b border-[rgba(248,239,228,0.1)] pb-2">
                    <span className="font-semibold text-[#f5d09f] tabular-nums">
                      طلب #{order.orderNumber}
                    </span>
                    <span className="text-[rgba(248,239,228,0.6)]">{order.createdAt}</span>
                  </div>
                  <div className="text-[#f8efe4]">
                    {order.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between py-0.5">
                        <span>
                          {it.fullName} × {it.quantity}
                        </span>
                        <span className="tabular-nums text-[rgba(248,239,228,0.75)]">
                          {formatEGP(it.unitPriceEGP * it.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="pt-2 border-t border-[rgba(248,239,228,0.1)] space-y-1 text-[rgba(248,239,228,0.72)]">
                    <div className="flex justify-between">
                      <span>وسيلة الدفع</span>
                      <span className="text-[#f8efe4]">{order.paymentMethodLabel}</span>
                    </div>
                    {order.paymentReference && (
                      <div className="flex justify-between">
                        <span>المرجع / الكود</span>
                        <span className="text-[#f5d09f] tabular-nums">{order.paymentReference}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>التوصيل إلى {order.governorateName}</span>
                      <span>{order.etaDays}</span>
                    </div>
                    <div className="flex justify-between font-semibold text-sm text-[#f8efe4] pt-1">
                      <span>الإجمالي</span>
                      <span className="tabular-nums">{formatEGP(order.totalEGP)}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
