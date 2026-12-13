import React, { useEffect, useState } from 'react';
import {
  Banknote,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Landmark,
  Receipt,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import {
  CartItem,
  COD_FEE_EGP,
  CompletedOrder,
  EGYPT_GOVERNORATES,
  EGYPT_PAYMENT_METHODS,
  formatEGP,
  FREE_COD_THRESHOLD_EGP,
  FREE_SHIPPING_THRESHOLD_EGP,
  getUnitPrice,
  PaymentMethodId,
  PRODUCTS,
} from '../data/products';

interface CheckoutModalProps {
  isOpen: boolean;
  items: CartItem[];
  promoCode: string;
  promoDiscountRate: number;
  onClose: () => void;
  onOrderComplete: (order: CompletedOrder) => void;
}

const WALLET_PROVIDERS = [
  'فودافون كاش (Vodafone Cash)',
  'اتصالات كاش (e& Money)',
  'أورانج كاش (Orange Cash)',
  'وي باي (WE Pay)',
];

function paymentIcon(id: PaymentMethodId) {
  switch (id) {
    case 'instapay':
      return <Landmark className="w-4 h-4 text-[#f5d09f]" aria-hidden="true" />;
    case 'wallet':
      return <Smartphone className="w-4 h-4 text-[#f5d09f]" aria-hidden="true" />;
    case 'card':
      return <CreditCard className="w-4 h-4 text-[#f5d09f]" aria-hidden="true" />;
    case 'fawry':
      return <Receipt className="w-4 h-4 text-[#f5d09f]" aria-hidden="true" />;
    case 'cod':
      return <Banknote className="w-4 h-4 text-[#f5d09f]" aria-hidden="true" />;
    case 'installments':
      return <CalendarClock className="w-4 h-4 text-[#f5d09f]" aria-hidden="true" />;
  }
}

function detectCardBrand(num: string): string {
  const digits = num.replace(/\D/g, '');
  if (digits.startsWith('5078')) return 'بطاقة ميزة المصرية';
  if (digits.startsWith('4')) return 'فيزا (Visa)';
  if (/^5[1-5]/.test(digits)) return 'ماستركارد (Mastercard)';
  return 'ميزة · فيزا · ماستركارد';
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  items,
  promoCode,
  promoDiscountRate,
  onClose,
  onOrderComplete,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [governorateId, setGovernorateId] = useState('cairo');
  const [address, setAddress] = useState('');
  const [giftNote, setGiftNote] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('instapay');
  const [instaPayHandle, setInstaPayHandle] = useState('');
  const [walletProvider, setWalletProvider] = useState(WALLET_PROVIDERS[0]);
  const [walletPhone, setWalletPhone] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [installmentProvider, setInstallmentProvider] = useState<'valU' | 'سهولة'>('valU');
  const [installmentMonths, setInstallmentMonths] = useState<6 | 12>(6);

  const [copiedInsta, setCopiedInsta] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<CompletedOrder | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setConfirmedOrder(null);
      setErrorMsg(null);
    }
  }, [isOpen]);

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

  const gov = EGYPT_GOVERNORATES.find((g) => g.id === governorateId) ?? EGYPT_GOVERNORATES[0];
  const shippingEGP = afterDiscount >= FREE_SHIPPING_THRESHOLD_EGP ? 0 : gov.shippingEGP;
  const codFeeEGP =
    paymentMethod === 'cod' && afterDiscount < FREE_COD_THRESHOLD_EGP ? COD_FEE_EGP : 0;
  const grandTotal = afterDiscount + shippingEGP + codFeeEGP;

  const monthlyInstallment = Math.ceil(grandTotal / installmentMonths);

  const handleCopyInstaPay = () => {
    navigator.clipboard?.writeText('puffle.atelier@instapay').catch(() => undefined);
    setCopiedInsta(true);
    window.setTimeout(() => setCopiedInsta(false), 1800);
  };

  const formatCardInput = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const formatExpiryInput = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (customerName.trim().length < 3) {
      setErrorMsg('يرجى إدخال الاسم الكامل بشكل صحيح.');
      return;
    }

    const cleanPhone = phone.replace(/\s+/g, '');
    if (!/^01[0125]\d{8}$/.test(cleanPhone)) {
      setErrorMsg('يرجى إدخال رقم موبايل مصري صحيح مكوّن من ١١ رقماً (يبدأ بـ 010 أو 011 أو 012 أو 015).');
      return;
    }

    if (address.trim().length < 8) {
      setErrorMsg('يرجى كتابة العنوان التفصيلي (الحي والشارع ورقم العقار).');
      return;
    }

    let paymentReference: string | undefined;
    let installmentPlan: string | undefined;

    if (paymentMethod === 'instapay') {
      if (instaPayHandle.trim().length < 4) {
        setErrorMsg('يرجى إدخال عنوان إنستا باي الخاص بك أو رقم الموبايل المُحوّل منه.');
        return;
      }
      paymentReference = `IPA: ${instaPayHandle.trim()}`;
    } else if (paymentMethod === 'wallet') {
      const cleanW = walletPhone.replace(/\s+/g, '');
      if (!/^01[0125]\d{8}$/.test(cleanW)) {
        setErrorMsg('يرجى إدخال رقم المحفظة الإلكترونية المصري الصحيح.');
        return;
      }
      paymentReference = `${walletProvider.split(' ')[0]} · ${cleanW}`;
    } else if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 16 || cardExpiry.length < 5 || cardCvv.length < 3) {
        setErrorMsg('يرجى استكمال بيانات البطاقة البنكية (١٦ رقماً وتاريخ الانتهاء ورمز الأمان).');
        return;
      }
      paymentReference = `${detectCardBrand(cardNumber)} · **** ${digits.slice(-4)}`;
    } else if (paymentMethod === 'fawry') {
      const fawryCode = `924${Math.floor(1000000 + Math.random() * 8999999)}`;
      paymentReference = `كود فوري: ${fawryCode}`;
    } else if (paymentMethod === 'installments') {
      installmentPlan = `${installmentProvider} · ${installmentMonths} أشهر (${formatEGP(monthlyInstallment)} شهرياً)`;
      paymentReference = installmentPlan;
    }

    const methodInfo = EGYPT_PAYMENT_METHODS.find((m) => m.id === paymentMethod)!;
    const orderNumber = `PF-${Math.floor(100000 + Math.random() * 899999)}`;
    const nowLabel = new Date().toLocaleDateString('ar-EG', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    const newOrder: CompletedOrder = {
      orderNumber,
      createdAt: nowLabel,
      customerName: customerName.trim(),
      phone: cleanPhone,
      governorateName: gov.name,
      address: address.trim(),
      giftNote: giftNote.trim() || undefined,
      paymentMethod,
      paymentMethodLabel: methodInfo.title,
      paymentReference,
      installmentPlan,
      items: resolvedItems.map((r) => ({
        productId: r.product.id,
        fullName: r.product.fullName,
        sizeLabel:
          r.item.size === 'large'
            ? `حجم كبير (${r.product.largeSizeCm})`
            : `قياسي (${r.product.sizeCm})`,
        giftWrap: r.item.giftWrap,
        quantity: r.item.quantity,
        unitPriceEGP: r.unitPrice,
      })),
      subtotalEGP: subtotal,
      discountEGP: discount,
      shippingEGP,
      codFeeEGP,
      totalEGP: grandTotal,
      etaDays: gov.etaDays,
    };

    setConfirmedOrder(newOrder);
    onOrderComplete(newOrder);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="إتمام الطلب والدفع"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl max-h-[94vh] overflow-y-auto rounded-2xl bg-[#140f0b] border border-[rgba(248,239,228,0.16)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[#140f0b]/95 backdrop-blur-md border-b border-[rgba(248,239,228,0.12)]">
          <div>
            <h2 className="font-ruqaa text-2xl sm:text-3xl text-[#f8efe4]">
              {confirmedOrder ? 'تم تأكيد طلبك بنجاح' : 'إتمام الطلب والدفع'}
            </h2>
            <p className="text-xs text-[rgba(248,239,228,0.58)]">
              بافل أتيليه · معاملات آمنة بالجنيه المصري (EGP)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الدفع"
            className="w-9 h-9 rounded-full border border-[rgba(248,239,228,0.16)] flex items-center justify-center text-[#f8efe4] hover:border-[#f5d09f] hover:text-[#f5d09f]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {confirmedOrder ? (
          /* Order Confirmation Receipt */
          <div className="p-6 sm:p-10 max-w-2xl mx-auto text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-emerald-950/70 border border-emerald-500/40 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8 text-emerald-300" aria-hidden="true" />
            </div>

            <div>
              <p className="text-xs text-[#f5d09f] tabular-nums">
                رقم الطلب #{confirmedOrder.orderNumber} · {confirmedOrder.createdAt}
              </p>
              <h3 className="mt-2 font-ruqaa text-3xl sm:text-4xl text-[#f8efe4]">
                شكراً لك يا {confirmedOrder.customerName}
              </h3>
              <p className="mt-2 text-sm text-[rgba(248,239,228,0.74)]">
                يجري الآن تجهيز دميتك المحشوة وتغليفها بعناية في أتيليه بافل. موعد التوصيل المتوقع إلى{' '}
                <strong className="text-[#f8efe4]">{confirmedOrder.governorateName}</strong>:{' '}
                <span className="text-[#f5d09f]">{confirmedOrder.etaDays}</span>.
              </p>
            </div>

            {confirmedOrder.paymentReference && (
              <div className="p-4 rounded-xl bg-[#1c1510] border border-[#f5d09f]/35 text-sm">
                <p className="text-xs text-[rgba(248,239,228,0.65)] mb-1">
                  تفاصيل وسيلة الدفع ({confirmedOrder.paymentMethodLabel})
                </p>
                <p className="font-semibold text-[#f5d09f] tabular-nums text-base">
                  {confirmedOrder.paymentReference}
                </p>
                {confirmedOrder.paymentMethod === 'fawry' && (
                  <p className="text-xs text-[rgba(248,239,228,0.65)] mt-1">
                    استخدم هذا الكود في أقرب منفذ فوري أو تطبيق myFawry خلال ٤٨ ساعة لتأكيد الشحن.
                  </p>
                )}
              </div>
            )}

            <div className="text-right p-5 rounded-xl bg-[#1a130e] border border-[rgba(248,239,228,0.12)] space-y-2 text-sm">
              <p className="text-xs text-[rgba(248,239,228,0.58)] pb-2 border-b border-[rgba(248,239,228,0.1)]">
                ملخص الفاتورة
              </p>
              {confirmedOrder.items.map((it, i) => (
                <div key={i} className="flex justify-between py-1">
                  <span>
                    {it.fullName} ({it.sizeLabel}) × {it.quantity}
                  </span>
                  <span className="tabular-nums">{formatEGP(it.unitPriceEGP * it.quantity)}</span>
                </div>
              ))}
              {confirmedOrder.discountEGP > 0 && (
                <div className="flex justify-between text-emerald-300">
                  <span>خصم الكوبون</span>
                  <span className="tabular-nums">- {formatEGP(confirmedOrder.discountEGP)}</span>
                </div>
              )}
              <div className="flex justify-between text-[rgba(248,239,228,0.72)]">
                <span>الشحن ({confirmedOrder.governorateName})</span>
                <span className="tabular-nums">
                  {confirmedOrder.shippingEGP === 0
                    ? 'مجاني'
                    : formatEGP(confirmedOrder.shippingEGP)}
                </span>
              </div>
              {confirmedOrder.codFeeEGP > 0 && (
                <div className="flex justify-between text-[rgba(248,239,228,0.72)]">
                  <span>رسوم التحصيل عند الاستلام</span>
                  <span className="tabular-nums">{formatEGP(confirmedOrder.codFeeEGP)}</span>
                </div>
              )}
              <div className="flex justify-between font-semibold text-base text-[#f8efe4] pt-2 border-t border-[rgba(248,239,228,0.12)]">
                <span>الإجمالي النهائي</span>
                <span className="text-[#f5d09f] tabular-nums">
                  {formatEGP(confirmedOrder.totalEGP)}
                </span>
              </div>
            </div>

            {confirmedOrder.giftNote && (
              <div className="p-4 rounded-xl border border-[rgba(248,239,228,0.12)] bg-[#17110d]">
                <p className="text-xs text-[rgba(248,239,228,0.55)] mb-1">
                  رسالة بطاقة الإهداء (ستُطبع بخط الرقعة)
                </p>
                <p className="font-ruqaa text-2xl text-[#f5d09f]">«{confirmedOrder.giftNote}»</p>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-8 py-3 rounded-lg bg-[#f5d09f] text-[#17110d] font-semibold text-sm hover:bg-[#fae0ba] transition-colors"
            >
              العودة إلى أتيليه بافل
            </button>
          </div>
        ) : (
          /* Checkout Form + Summary */
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left / Main Form Column (RTL Start) */}
            <div className="lg:col-span-7 p-6 sm:p-8 space-y-8 border-b lg:border-b-0 lg:border-l border-[rgba(248,239,228,0.12)]">
              {/* 1. Customer & Shipping Info */}
              <div className="space-y-4">
                <h3 className="font-ruqaa text-2xl text-[#f8efe4]">
                  ١. بيانات الشحن داخل مصر
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-[rgba(248,239,228,0.72)] mb-1.5">
                      الاسم الكامل
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="مثال: سلمى أحمد محمود"
                      className="w-full h-11 px-3.5 rounded-lg bg-[#1c1510] border border-[rgba(248,239,228,0.14)] text-sm text-[#f8efe4] placeholder:text-[rgba(248,239,228,0.38)]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[rgba(248,239,228,0.72)] mb-1.5">
                      رقم الموبايل المصري (للتأكيد والتوصيل)
                    </label>
                    <input
                      type="tel"
                      required
                      dir="ltr"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="010 1234 5678"
                      className="w-full h-11 px-3.5 rounded-lg bg-[#1c1510] border border-[rgba(248,239,228,0.14)] text-sm text-right text-[#f8efe4] placeholder:text-[rgba(248,239,228,0.38)] tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[rgba(248,239,228,0.72)] mb-1.5">
                    المحافظة
                  </label>
                  <select
                    value={governorateId}
                    onChange={(e) => setGovernorateId(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-lg bg-[#1c1510] border border-[rgba(248,239,228,0.14)] text-sm text-[#f8efe4]"
                  >
                    {EGYPT_GOVERNORATES.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name} — {afterDiscount >= FREE_SHIPPING_THRESHOLD_EGP ? 'شحن مجاني' : formatEGP(g.shippingEGP)} ({g.etaDays})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-[rgba(248,239,228,0.72)] mb-1.5">
                    العنوان بالتفصيل (الحي، الشارع، رقم العمارة والشقة)
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="مثال: المعادي، شارع ٩، عمارة ١٤، الدور الثالث"
                    className="w-full p-3.5 rounded-lg bg-[#1c1510] border border-[rgba(248,239,228,0.14)] text-sm text-[#f8efe4] placeholder:text-[rgba(248,239,228,0.38)] resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[rgba(248,239,228,0.72)] mb-1.5">
                    رسالة إهداء بخط الرقعة (اختياري)
                  </label>
                  <input
                    type="text"
                    value={giftNote}
                    onChange={(e) => setGiftNote(e.target.value)}
                    placeholder="مثال: كل عام وأنتِ بخير وأحلامك دافئة..."
                    className="w-full h-11 px-3.5 rounded-lg bg-[#1c1510] border border-[rgba(248,239,228,0.14)] text-sm text-[#f8efe4] placeholder:text-[rgba(248,239,228,0.38)]"
                  />
                </div>
              </div>

              {/* 2. Egyptian Local Payment Options */}
              <div className="space-y-4 pt-6 border-t border-[rgba(248,239,228,0.12)]">
                <div className="flex items-center justify-between">
                  <h3 className="font-ruqaa text-2xl text-[#f8efe4]">
                    ٢. اختر وسيلة الدفع بالجنيه المصري
                  </h3>
                  <span className="inline-flex items-center gap-1.5 text-xs text-[rgba(248,239,228,0.6)]">
                    <ShieldCheck className="w-4 h-4 text-[#f5d09f]" aria-hidden="true" />
                    <span>تشفير آمن</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {EGYPT_PAYMENT_METHODS.map((method) => {
                    const selected = paymentMethod === method.id;
                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => setPaymentMethod(method.id)}
                        className={`p-3.5 rounded-xl border text-right transition-colors flex flex-col gap-1 ${
                          selected
                            ? 'border-[#f5d09f] bg-[#f5d09f]/10'
                            : 'border-[rgba(248,239,228,0.14)] bg-[#1b140f] hover:border-[rgba(248,239,228,0.3)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 w-full">
                          <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#f8efe4]">
                            {paymentIcon(method.id)}
                            <span>{method.title}</span>
                          </span>
                          {method.badge && (
                            <span className="text-[11px] text-[#f5d09f]">{method.badge}</span>
                          )}
                        </div>
                        <p className="text-[11px] text-[rgba(248,239,228,0.62)] leading-relaxed">
                          {method.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Payment Method-Specific Fields */}
                <div className="p-4 rounded-xl bg-[#1a130e] border border-[rgba(248,239,228,0.14)] space-y-3">
                  {paymentMethod === 'instapay' && (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[rgba(248,239,228,0.1)]">
                        <div>
                          <p className="text-xs text-[rgba(248,239,228,0.62)]">
                            عنوان الدفع السريع (InstaPay Address)
                          </p>
                          <p className="text-sm font-semibold text-[#f5d09f] mt-0.5" dir="ltr">
                            puffle.atelier@instapay
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleCopyInstaPay}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[rgba(248,239,228,0.2)] text-xs text-[#f8efe4] hover:border-[#f5d09f] hover:text-[#f5d09f]"
                        >
                          {copiedInsta ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedInsta ? 'تم النسخ' : 'نسخ العنوان'}</span>
                        </button>
                      </div>
                      <div>
                        <label className="block text-xs text-[rgba(248,239,228,0.72)] mb-1.5">
                          عنوان إنستا باي المُرسِل أو رقم الموبايل المرتبط بحسابك
                        </label>
                        <input
                          type="text"
                          value={instaPayHandle}
                          onChange={(e) => setInstaPayHandle(e.target.value)}
                          placeholder="username@instapay أو 010xxxxxxxx"
                          className="w-full h-10 px-3 rounded-lg bg-[#120d0a] border border-[rgba(248,239,228,0.14)] text-sm text-[#f8efe4]"
                        />
                      </div>
                    </>
                  )}

                  {paymentMethod === 'wallet' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-[rgba(248,239,228,0.72)] mb-1.5">
                          اختر نوع المحفظة
                        </label>
                        <select
                          value={walletProvider}
                          onChange={(e) => setWalletProvider(e.target.value)}
                          className="w-full h-10 px-3 rounded-lg bg-[#120d0a] border border-[rgba(248,239,228,0.14)] text-xs sm:text-sm text-[#f8efe4]"
                        >
                          {WALLET_PROVIDERS.map((w) => (
                            <option key={w} value={w}>
                              {w}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-[rgba(248,239,228,0.72)] mb-1.5">
                          رقم المحفظة الإلكترونية
                        </label>
                        <input
                          type="tel"
                          dir="ltr"
                          value={walletPhone}
                          onChange={(e) => setWalletPhone(e.target.value)}
                          placeholder="010 0000 0000"
                          className="w-full h-10 px-3 rounded-lg bg-[#120d0a] border border-[rgba(248,239,228,0.14)] text-sm text-right text-[#f8efe4] tabular-nums"
                        />
                      </div>
                    </div>
                  )}

                  {paymentMethod === 'card' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs text-[rgba(248,239,228,0.65)]">
                        <span>ندعم بطاقات ميزة المصرية وفيزا وماستركارد</span>
                        <span className="text-[#f5d09f]">{detectCardBrand(cardNumber)}</span>
                      </div>
                      <input
                        type="text"
                        dir="ltr"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(formatCardInput(e.target.value))}
                        placeholder="0000 0000 0000 0000"
                        className="w-full h-10 px-3 rounded-lg bg-[#120d0a] border border-[rgba(248,239,228,0.14)] text-sm text-right text-[#f8efe4] tabular-nums"
                      />
                      <div className="grid grid-cols-3 gap-3">
                        <input
                          type="text"
                          value={cardName}
                          onChange={(e) => setCardName(e.target.value)}
                          placeholder="الاسم على البطاقة"
                          className="col-span-1 sm:col-span-1 h-10 px-3 rounded-lg bg-[#120d0a] border border-[rgba(248,239,228,0.14)] text-xs text-[#f8efe4]"
                        />
                        <input
                          type="text"
                          dir="ltr"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(formatExpiryInput(e.target.value))}
                          placeholder="MM/YY"
                          className="h-10 px-3 rounded-lg bg-[#120d0a] border border-[rgba(248,239,228,0.14)] text-sm text-center text-[#f8efe4] tabular-nums"
                        />
                        <input
                          type="password"
                          maxLength={4}
                          dir="ltr"
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                          placeholder="CVV"
                          className="h-10 px-3 rounded-lg bg-[#120d0a] border border-[rgba(248,239,228,0.14)] text-sm text-center text-[#f8efe4] tabular-nums"
                        />
                      </div>
                    </div>
                  )}

                  {paymentMethod === 'fawry' && (
                    <p className="text-xs sm:text-sm text-[rgba(248,239,228,0.8)] leading-relaxed">
                      بمجرد الضغط على <strong className="text-[#f5d09f]">تأكيد الطلب</strong>، سيظهر لك كود دفع فوري خاص بطلبك صالح لمدة ٤٨ ساعة لتسديده في أي ماكينة فوري أو عبر تطبيق myFawry بقيمة{' '}
                      <strong className="text-[#f8efe4] tabular-nums">{formatEGP(grandTotal)}</strong>.
                    </p>
                  )}

                  {paymentMethod === 'cod' && (
                    <div className="text-xs sm:text-sm text-[rgba(248,239,228,0.82)] space-y-1">
                      <p>
                        ادفع نقداً للمندوب عند استلام شحنتك وفحص التغليف الخارجي.
                      </p>
                      <p className="text-[#f5d09f] tabular-nums">
                        {codFeeEGP === 0
                          ? 'رسوم الدفع عند الاستلام: مجانية لطلبك!'
                          : `رسوم التحصيل عند الاستلام: ${formatEGP(codFeeEGP)} (تُضاف للإجمالي)`}
                      </p>
                    </div>
                  )}

                  {paymentMethod === 'installments' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2">
                        {(['valU', 'سهولة'] as const).map((prov) => (
                          <button
                            key={prov}
                            type="button"
                            onClick={() => setInstallmentProvider(prov)}
                            className={`py-2 rounded-lg text-xs font-medium border transition-colors ${
                              installmentProvider === prov
                                ? 'border-[#f5d09f] bg-[#f5d09f]/15 text-[#f5d09f]'
                                : 'border-[rgba(248,239,228,0.14)] text-[rgba(248,239,228,0.7)]'
                            }`}
                          >
                            تقسيط عبر {prov}
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {([6, 12] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setInstallmentMonths(m)}
                            className={`p-2.5 rounded-lg text-xs border text-right transition-colors ${
                              installmentMonths === m
                                ? 'border-[#f5d09f] bg-[#f5d09f]/10 text-[#f8efe4]'
                                : 'border-[rgba(248,239,228,0.14)] text-[rgba(248,239,228,0.68)]'
                            }`}
                          >
                            <div className="font-semibold">{m} أشهر</div>
                            <div className="text-[#f5d09f] tabular-nums mt-0.5">
                              {formatEGP(Math.ceil(grandTotal / m))} / شهرياً
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="p-3.5 rounded-lg bg-red-950/60 border border-red-400/40 text-xs sm:text-sm text-red-200"
                >
                  {errorMsg}
                </div>
              )}
            </div>

            {/* Right / Order Summary Column */}
            <div className="lg:col-span-5 p-6 sm:p-8 bg-[#110c09] flex flex-col">
              <h3 className="font-ruqaa text-2xl text-[#f8efe4] pb-4 border-b border-[rgba(248,239,228,0.12)]">
                ملخص الطلب
              </h3>

              <div className="py-4 space-y-3 border-b border-[rgba(248,239,228,0.12)] max-h-64 overflow-y-auto">
                {resolvedItems.map(({ item, product, lineTotal }) => (
                  <div key={item.key} className="flex justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="text-[#f8efe4] font-medium truncate">
                        {product.fullName} × {item.quantity}
                      </p>
                      <p className="text-[11px] text-[rgba(248,239,228,0.56)]">
                        {item.size === 'large' ? 'حجم كبير' : 'قياسي'}
                        {item.giftWrap ? ' · تغليف هدية ورقعة' : ''}
                      </p>
                    </div>
                    <span className="tabular-nums text-[#f8efe4] shrink-0">
                      {formatEGP(lineTotal)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="py-5 space-y-2.5 text-sm">
                <div className="flex justify-between text-[rgba(248,239,228,0.72)]">
                  <span>المجموع الفرعي</span>
                  <span className="tabular-nums">{formatEGP(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-300">
                    <span>خصم الكود ({promoCode})</span>
                    <span className="tabular-nums">- {formatEGP(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[rgba(248,239,228,0.72)]">
                  <span>الشحن ({gov.name})</span>
                  <span className="tabular-nums">
                    {shippingEGP === 0 ? (
                      <span className="text-[#f5d09f]">مجاني</span>
                    ) : (
                      formatEGP(shippingEGP)
                    )}
                  </span>
                </div>
                {codFeeEGP > 0 && (
                  <div className="flex justify-between text-[rgba(248,239,228,0.72)]">
                    <span>رسوم الدفع عند الاستلام</span>
                    <span className="tabular-nums">{formatEGP(codFeeEGP)}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-semibold text-[#f8efe4] pt-3 border-t border-[rgba(248,239,228,0.14)]">
                  <span>الإجمالي المستحق</span>
                  <span className="text-[#f5d09f] tabular-nums">{formatEGP(grandTotal)}</span>
                </div>
                <p className="text-[11px] text-[rgba(248,239,228,0.55)]">
                  التوصيل المتوقع إلى {gov.name}: {gov.etaDays}
                </p>
              </div>

              <button
                type="submit"
                className="mt-auto w-full h-12 rounded-lg bg-[#f5d09f] text-[#17110d] font-semibold text-sm hover:bg-[#fae0ba] transition-colors"
              >
                تأكيد الطلب ({formatEGP(grandTotal)})
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
