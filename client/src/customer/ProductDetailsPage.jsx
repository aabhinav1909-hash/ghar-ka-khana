import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarCheck,
  ChefHat,
  Clock,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import api, { resolveImageUrl } from '../services/api';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import {
  FALLBACK_FOOD_IMG,
  formatCurrency,
  formatDateReadable,
} from '../utils/formatters';

export default function ProductDetailsPage() {
  const { id } = useParams();
  const { addItem } = useCart();
  const { t } = useLanguage();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [qty, setQty] = useState(1);
  const [activeImgIdx, setActiveImgIdx] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/products/${id}`)
      .then(({ data }) => {
        if (!active) return;
        setProduct(data.product);
        setQty(Math.max(1, Number(data.product?.minOrderQty || 1)));
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="h-96 rounded-3xl bg-[#F2EBE1] animate-pulse" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#3E2A20]">
          {error || 'Dish not found'}
        </h2>
        <Link
          to="/products"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C86D44] text-white text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Menu
        </Link>
      </div>
    );
  }

  const isUnavailable =
    !product.isAvailable || !product.orderingEnabled || product.isSoldOut;
  const minQty = Math.max(1, Number(product.minOrderQty || 1));
  const images =
    product.images && product.images.length > 0
      ? product.images
      : [{ url: FALLBACK_FOOD_IMG }];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <Link
        to="/products"
        className="inline-flex items-center gap-2 text-sm font-medium text-[#5C4033] hover:text-[#C86D44]"
      >
        <ArrowLeft className="w-4 h-4" />
        {t('prod.backMenu')}
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Image Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="aspect-[4/3] rounded-3xl overflow-hidden bg-[#F2EBE1] border border-[#E6DACB] shadow-sm">
            <img
              src={resolveImageUrl(images[activeImgIdx]?.url) || FALLBACK_FOOD_IMG}
              alt={product.name}
              onError={(e) => {
                e.currentTarget.src = FALLBACK_FOOD_IMG;
              }}
              className="w-full h-full object-cover"
            />
          </div>
          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImgIdx(idx)}
                  className={`w-20 h-16 rounded-xl overflow-hidden border-2 cursor-pointer shrink-0 ${
                    idx === activeImgIdx ? 'border-[#C86D44]' : 'border-[#E6DACB]'
                  }`}
                >
                  <img
                    src={resolveImageUrl(img.url) || FALLBACK_FOOD_IMG}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="lg:col-span-6 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#F2EBE1] text-[#5C4033]">
              {product.category}
            </span>
            {product.featured && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-[#3E2A20] text-white">
                <Sparkles className="w-3 h-3 text-[#F2B880]" />
                Featured
              </span>
            )}
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                isUnavailable
                  ? 'bg-rose-100 text-rose-800'
                  : 'bg-[#EBF2EC] text-[#355E3B]'
              }`}
            >
              {product.isSoldOut
                ? 'Sold Out'
                : isUnavailable
                  ? 'Currently Unavailable'
                  : 'Available to Order'}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#3E2A20]">
            {product.name}
          </h1>

          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-[#C86D44]">
              {formatCurrency(product.price)}
            </span>
            {product.unit && (
              <span className="text-sm text-[#6E5649]">per {product.unit}</span>
            )}
          </div>

          <p className="text-[#5C4033] leading-relaxed">{product.description}</p>

          {/* Advance Order Callout */}
          {product.advanceOrderRequired ? (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
              <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-sm text-amber-950">
                <p className="font-semibold">
                  {t('prod.advanceBanner')} {product.advanceOrderDays || 1} {t('prod.daysInAdvance')}
                </p>
                {product.earliestAvailableDate && (
                  <p className="text-xs text-amber-800 mt-1">
                    {t('prod.earliestDate')}{' '}
                    <strong>{formatDateReadable(product.earliestAvailableDate)}</strong>
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-[#EBF2EC] border border-[#C5DEC8] rounded-2xl p-4 flex items-start gap-3">
              <CalendarCheck className="w-5 h-5 text-[#355E3B] shrink-0 mt-0.5" />
              <div className="text-sm text-[#2F4F34]">
                <p className="font-semibold">{t('prod.sameDayBanner')}</p>
                {product.earliestAvailableDate && (
                  <p className="text-xs mt-0.5">
                    {t('prod.earliestDate')} <strong>{formatDateReadable(product.earliestAvailableDate)}</strong>
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Prep & Limits Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="bg-white border border-[#E6DACB] rounded-xl p-3.5">
              <p className="text-xs text-[#6E5649]">{t('prod.prepTime')}</p>
              <p className="font-semibold text-[#3E2A20] mt-0.5">
                {product.preparationTime || 'Freshly made'}
              </p>
            </div>
            <div className="bg-white border border-[#E6DACB] rounded-xl p-3.5">
              <p className="text-xs text-[#6E5649]">{t('prod.orderReq')}</p>
              <p className="font-semibold text-[#3E2A20] mt-0.5">
                Min {minQty} {product.unit || 'unit'}(s)
                {product.dailyQuantityLimit > 0
                  ? ` • Max ${product.dailyQuantityLimit}/day`
                  : ''}
              </p>
            </div>
          </div>

          {product.ingredients && (
            <div className="bg-[#F2EBE1]/70 border border-[#E6DACB] rounded-2xl p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#5C4033] flex items-center gap-1.5 mb-1.5">
                <ChefHat className="w-4 h-4 text-[#C86D44]" />
                {t('prod.ingredients')}
              </h3>
              <p className="text-sm text-[#5C4033]">{product.ingredients}</p>
            </div>
          )}

          {/* Quantity + Add to Basket */}
          <div className="pt-2 flex flex-wrap items-center gap-4">
            <div className="inline-flex items-center rounded-xl border border-[#E6DACB] bg-white">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(minQty, q - 1))}
                className="p-3 text-[#3E2A20] hover:bg-[#F2EBE1] rounded-l-xl cursor-pointer"
                aria-label="Decrease quantity"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-5 font-semibold text-base text-[#3E2A20]">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => q + 1)}
                className="p-3 text-[#3E2A20] hover:bg-[#F2EBE1] rounded-r-xl cursor-pointer"
                aria-label="Increase quantity"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={isUnavailable}
              onClick={() => addItem(product, qty)}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-[#C86D44] hover:bg-[#A95430] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold shadow-sm cursor-pointer transition-colors"
            >
              <ShoppingBag className="w-5 h-5" />
              {t('prod.addToBasket')} • {formatCurrency(product.price * qty)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
