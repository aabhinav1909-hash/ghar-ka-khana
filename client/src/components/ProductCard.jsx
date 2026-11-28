import { Link } from 'react-router-dom';
import { Clock, ShoppingBag, Sparkles } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { resolveImageUrl } from '../services/api';
import { FALLBACK_FOOD_IMG, formatCurrency } from '../utils/formatters';

export default function ProductCard({ product }) {
  const { addItem } = useCart();
  const { t } = useLanguage();

  const isUnavailable =
    !product.isAvailable || !product.orderingEnabled || product.isSoldOut;
  const imgUrl = resolveImageUrl(product.images?.[0]?.url) || FALLBACK_FOOD_IMG;

  return (
    <div className="group bg-white rounded-2xl border border-[#E6DACB] shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col">
      <Link
        to={`/products/${product.slug || product._id}`}
        className="relative aspect-[4/3] bg-[#F2EBE1] overflow-hidden block"
      >
        <img
          src={imgUrl}
          alt={product.name}
          onError={(e) => {
            e.currentTarget.src = FALLBACK_FOOD_IMG;
          }}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {product.featured && !isUnavailable && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#3E2A20]/90 text-[#FAF7F2] backdrop-blur-sm">
              <Sparkles className="w-3 h-3 text-[#F2B880]" />
              {t('prod.featured')}
            </span>
          )}
          {product.advanceOrderRequired && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-100/95 text-amber-900 border border-amber-200">
              <Clock className="w-3 h-3" />
              {product.advanceOrderDays || 1}d {t('prod.advance')}
            </span>
          )}
        </div>

        {isUnavailable && (
          <div className="absolute inset-0 bg-[#3E2A20]/45 flex items-center justify-center">
            <span className="px-3.5 py-1.5 rounded-full bg-white text-[#3E2A20] text-xs font-bold tracking-wide uppercase shadow">
              {product.isSoldOut ? t('prod.soldOut') : t('prod.unavailable')}
            </span>
          </div>
        )}
      </Link>

      <div className="p-4 sm:p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#C86D44]">
            {product.category}
          </span>
          <span className="text-xs text-[#6E5649]">
            {product.isAvailable && !product.isSoldOut ? t('prod.freshBatch') : t('prod.paused')}
          </span>
        </div>

        <Link
          to={`/products/${product.slug || product._id}`}
          className="font-display text-lg font-semibold text-[#3E2A20] hover:text-[#C86D44] transition-colors line-clamp-1"
        >
          {product.name}
        </Link>

        <p className="text-sm text-[#6E5649] mt-1.5 line-clamp-2 flex-1">
          {product.shortDescription || product.description}
        </p>

        <div className="mt-4 pt-3.5 border-t border-[#F2EBE1] flex items-center justify-between gap-3">
          <div>
            <span className="text-lg font-bold text-[#3E2A20]">
              {formatCurrency(product.price)}
            </span>
            {product.unit && (
              <span className="text-xs text-[#6E5649] ml-1">/ {product.unit}</span>
            )}
          </div>

          <button
            type="button"
            disabled={isUnavailable}
            onClick={() => addItem(product, product.minOrderQty || 1)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed bg-[#C86D44] hover:bg-[#A95430] text-white"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{t('prod.add')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
