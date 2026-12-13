import React, { useEffect, useState } from 'react';
import { Gift, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import {
  formatEGP,
  getNicheCropStyle,
  getUnitPrice,
  GIFT_WRAP_PRICE_EGP,
  PlushProduct,
  PlushSizeId,
} from '../data/products';

interface ProductQuickViewProps {
  product: PlushProduct | null;
  plateUrl: string;
  onClose: () => void;
  onAddToCart: (
    product: PlushProduct,
    size: PlushSizeId,
    giftWrap: boolean,
    quantity: number
  ) => void;
}

export const ProductQuickView: React.FC<ProductQuickViewProps> = ({
  product,
  plateUrl,
  onClose,
  onAddToCart,
}) => {
  const [size, setSize] = useState<PlushSizeId>('standard');
  const [giftWrap, setGiftWrap] = useState<boolean>(false);
  const [quantity, setQuantity] = useState<number>(1);

  useEffect(() => {
    if (product) {
      setSize('standard');
      setGiftWrap(false);
      setQuantity(1);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  if (!product) return null;

  const unitPrice = getUnitPrice(product, size, giftWrap);
  const totalPrice = unitPrice * quantity;
  const isShelfCrop = Boolean(product.rect);

  const handleConfirm = () => {
    onAddToCart(product, size, giftWrap, quantity);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`تفاصيل ${product.fullName}`}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[#15100c] border border-[rgba(248,239,228,0.16)] shadow-2xl grid grid-cols-1 md:grid-cols-12"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق المعاينة"
          className="absolute left-4 top-4 z-10 w-10 h-10 rounded-full bg-[#0f0b08]/80 border border-[rgba(248,239,228,0.18)] flex items-center justify-center text-[#f8efe4] hover:text-[#f5d09f] hover:border-[#f5d09f] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Visual Portrait Column */}
        <div className="md:col-span-5 bg-[#0c0907] min-h-[300px] md:min-h-[520px] relative overflow-hidden">
          {isShelfCrop && product.rect ? (
            <div
              className="w-full h-full min-h-[320px]"
              style={getNicheCropStyle(product.rect, plateUrl, 24, 24)}
            />
          ) : product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.fullName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover min-h-[320px]"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-8">
              <span className="font-ruqaa text-3xl text-[#f5d09f]">{product.fullName}</span>
            </div>
          )}
        </div>

        {/* Contiguous Purchase Module */}
        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col">
          <div className="flex items-center gap-2 text-xs text-[rgba(248,239,228,0.58)]">
            <span className="tabular-nums">إصدار {product.editionNumber}</span>
            <span aria-hidden="true">·</span>
            <span>{product.categoryLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#f5d09f]">متوفر للشحن الفوري</span>
          </div>

          <h2 className="mt-2 font-ruqaa text-4xl text-[#f8efe4]">
            {product.firstWord} <span className="text-[#f5d09f]">{product.secondWord}</span>
          </h2>

          <p className="mt-3 text-sm text-[rgba(248,239,228,0.78)] leading-relaxed">
            {product.description}
          </p>

          {/* Specifications */}
          <dl className="mt-5 border-t border-[rgba(248,239,228,0.12)] text-xs sm:text-sm">
            <div className="flex justify-between py-2.5 border-b border-[rgba(248,239,228,0.1)]">
              <dt className="text-[rgba(248,239,228,0.56)]">نوع الفرو</dt>
              <dd className="text-[#f8efe4]">{product.fur}</dd>
            </div>
            <div className="flex justify-between py-2.5 border-b border-[rgba(248,239,228,0.1)]">
              <dt className="text-[rgba(248,239,228,0.56)]">الحشو الداخلي</dt>
              <dd className="text-[#f8efe4]">{product.filling}</dd>
            </div>
            <div className="flex justify-between py-2.5 border-b border-[rgba(248,239,228,0.1)]">
              <dt className="text-[rgba(248,239,228,0.56)]">المقاس المختار</dt>
              <dd className="text-[#f8efe4] tabular-nums">
                {size === 'standard' ? product.sizeCm : product.largeSizeCm}
              </dd>
            </div>
          </dl>

          {/* Size Selector */}
          <div className="mt-5">
            <p className="text-xs text-[rgba(248,239,228,0.62)] mb-2">اختر المقاس</p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSize('standard')}
                className={`p-3 rounded-lg border text-right transition-colors ${
                  size === 'standard'
                    ? 'border-[#f5d09f] bg-[#f5d09f]/10 text-[#f8efe4]'
                    : 'border-[rgba(248,239,228,0.14)] bg-[#1c1510] text-[rgba(248,239,228,0.72)] hover:border-[rgba(248,239,228,0.3)]'
                }`}
              >
                <div className="text-sm font-medium">قياسي ({product.sizeCm})</div>
                <div className="text-xs text-[rgba(248,239,228,0.6)] mt-0.5 tabular-nums">
                  {formatEGP(product.priceEGP)}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSize('large')}
                className={`p-3 rounded-lg border text-right transition-colors ${
                  size === 'large'
                    ? 'border-[#f5d09f] bg-[#f5d09f]/10 text-[#f8efe4]'
                    : 'border-[rgba(248,239,228,0.14)] bg-[#1c1510] text-[rgba(248,239,228,0.72)] hover:border-[rgba(248,239,228,0.3)]'
                }`}
              >
                <div className="text-sm font-medium">حجم كبير ({product.largeSizeCm})</div>
                <div className="text-xs text-[#f5d09f] mt-0.5 tabular-nums">
                  +{formatEGP(product.largeExtraEGP)}
                </div>
              </button>
            </div>
          </div>

          {/* Luxury Gift Wrap Add-on */}
          <label className="mt-4 flex items-center justify-between gap-3 p-3.5 rounded-lg border border-[rgba(248,239,228,0.14)] bg-[#1c1510] cursor-pointer hover:border-[rgba(245,208,159,0.35)] transition-colors">
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={giftWrap}
                onChange={(e) => setGiftWrap(e.target.checked)}
                className="w-4 h-4 accent-[#f5d09f] rounded cursor-pointer"
              />
              <div>
                <div className="text-xs sm:text-sm font-medium text-[#f8efe4] flex items-center gap-1.5">
                  <Gift className="w-3.5 h-3.5 text-[#f5d09f]" aria-hidden="true" />
                  <span>تغليف هدية فاخر + بطاقة بخط الرقعة</span>
                </div>
                <p className="text-[11px] text-[rgba(248,239,228,0.56)]">
                  صندوق كتان دافئ مع شريط ساتان وبطاقة مخصصة
                </p>
              </div>
            </div>
            <span className="text-xs font-medium text-[#f5d09f] tabular-nums shrink-0">
              +{formatEGP(GIFT_WRAP_PRICE_EGP)}
            </span>
          </label>

          {/* Quantity & Primary Buy CTA */}
          <div className="mt-6 pt-5 border-t border-[rgba(248,239,228,0.12)] flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="inline-flex items-center justify-between rounded-lg border border-[rgba(248,239,228,0.16)] bg-[#1c1510] h-12 px-2 sm:w-32">
              <button
                type="button"
                aria-label="تقليل الكمية"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-8 h-8 flex items-center justify-center text-[#f8efe4] hover:text-[#f5d09f]"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold tabular-nums">{quantity}</span>
              <button
                type="button"
                aria-label="زيادة الكمية"
                onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                className="w-8 h-8 flex items-center justify-center text-[#f8efe4] hover:text-[#f5d09f]"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleConfirm}
              className="flex-1 h-12 px-6 rounded-lg bg-[#f5d09f] text-[#17110d] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#fae0ba] transition-colors whitespace-nowrap"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              <span>أضف إلى الحقيبة</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatEGP(totalPrice)}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
