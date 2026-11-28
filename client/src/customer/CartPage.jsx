import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Home,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { useLanguage } from '../context/LanguageContext';
import { resolveImageUrl } from '../services/api';
import { FALLBACK_FOOD_IMG, formatCurrency } from '../utils/formatters';

export default function CartPage() {
  const { t } = useLanguage();
  const {
    items,
    fulfillmentType,
    setFulfillmentType,
    updateQuantity,
    removeItem,
    clearCart,
    subtotal,
    maxAdvanceDays,
  } = useCart();
  const { settings } = useSettings();
  const navigate = useNavigate();

  const deliveryFee =
    fulfillmentType === 'delivery' ? Number(settings?.deliveryCharge || 0) : 0;
  const total = subtotal + deliveryFee;
  const minOrder = Number(settings?.minimumOrderAmount || 0);
  const belowMinOrder = minOrder > 0 && subtotal < minOrder;

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-[#F2EBE1] text-[#C86D44] flex items-center justify-center mx-auto">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h1 className="font-display text-3xl font-bold text-[#3E2A20]">
          {t('cart.emptyTitle')}
        </h1>
        <p className="text-sm text-[#6E5649] max-w-md mx-auto">
          {t('cart.emptyDesc')}
        </p>
        <Link
          to="/products"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#C86D44] hover:bg-[#A95430] text-white font-semibold text-sm"
        >
          {t('nav.browseMenu')}
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#3E2A20]">
            {t('cart.title')}
          </h1>
          <p className="text-sm text-[#6E5649] mt-1">
            {t('cart.subtitle')}
          </p>
        </div>
        <button
          type="button"
          onClick={clearCart}
          className="text-xs font-semibold text-rose-700 hover:underline cursor-pointer"
        >
          {t('cart.clear')}
        </button>
      </div>

      {maxAdvanceDays > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-sm text-amber-950">
          <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <strong>Advance Order Notice:</strong> One or more items in your basket require at least{' '}
            <strong>{maxAdvanceDays} day(s)</strong> advance preparation. Checkout will automatically guide you to the earliest available date.
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Item List */}
        <div className="lg:col-span-8 space-y-4">
          {items.map((item) => (
            <div
              key={item.productId}
              className="bg-white border border-[#E6DACB] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-4 shadow-2xs"
            >
              <img
                src={resolveImageUrl(item.image) || FALLBACK_FOOD_IMG}
                alt={item.name}
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_FOOD_IMG;
                }}
                className="w-24 h-20 rounded-xl object-cover bg-[#F2EBE1] shrink-0"
              />
              <div className="flex-1 min-w-0">
                <h3 className="font-display font-semibold text-base text-[#3E2A20] truncate">
                  {item.name}
                </h3>
                <p className="text-sm text-[#6E5649]">
                  {formatCurrency(item.price)} / {item.unit}
                </p>
                {item.advanceOrderRequired && (
                  <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-100 text-amber-900">
                    Requires {item.advanceOrderDays || 1} day(s) advance notice
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4">
                <div className="inline-flex items-center rounded-xl border border-[#E6DACB] bg-[#FAF7F2]">
                  <button
                    type="button"
                    onClick={() =>
                      item.quantity <= (item.minOrderQty || 1)
                        ? removeItem(item.productId)
                        : updateQuantity(item.productId, item.quantity - 1)
                    }
                    className="p-2 hover:bg-[#F2EBE1] rounded-l-xl cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-3 text-sm font-semibold">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                    className="p-2 hover:bg-[#F2EBE1] rounded-r-xl cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="text-right min-w-[72px]">
                  <p className="font-bold text-[#3E2A20]">
                    {formatCurrency(item.price * item.quantity)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => removeItem(item.productId)}
                  className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                  aria-label="Remove item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}

          <Link
            to="/products"
            className="inline-block text-sm font-semibold text-[#C86D44] hover:underline pt-2"
          >
            {t('cart.continue')}
          </Link>
        </div>

        {/* Summary Card */}
        <div className="lg:col-span-4 bg-white border border-[#E6DACB] rounded-3xl p-6 space-y-5 shadow-xs">
          <h2 className="font-display text-xl font-bold text-[#3E2A20]">
            {t('cart.summary')}
          </h2>

          {/* Fulfillment Selector */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5649]">
              {t('cart.receiveVia')}
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {settings?.deliveryEnabled !== false && (
                <button
                  type="button"
                  onClick={() => setFulfillmentType('delivery')}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    fulfillmentType === 'delivery'
                      ? 'border-[#C86D44] bg-[#C86D44]/10 text-[#3E2A20]'
                      : 'border-[#E6DACB] text-[#6E5649] hover:bg-[#FAF7F2]'
                  }`}
                >
                  <Truck className="w-4 h-4 mb-1 text-[#C86D44]" />
                  <p className="text-xs font-bold">{t('cart.homeDelivery')}</p>
                  <p className="text-[11px] opacity-80">{t('cart.personallyDelivered')}</p>
                </button>
              )}
              {settings?.pickupEnabled !== false && (
                <button
                  type="button"
                  onClick={() => setFulfillmentType('pickup')}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    fulfillmentType === 'pickup'
                      ? 'border-[#C86D44] bg-[#C86D44]/10 text-[#3E2A20]'
                      : 'border-[#E6DACB] text-[#6E5649] hover:bg-[#FAF7F2]'
                  }`}
                >
                  <Home className="w-4 h-4 mb-1 text-[#C86D44]" />
                  <p className="text-xs font-bold">{t('cart.selfPickup')}</p>
                  <p className="text-[11px] opacity-80">{t('cart.collectKitchen')}</p>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2.5 text-sm border-t border-[#F2EBE1] pt-4">
            <div className="flex justify-between text-[#5C4033]">
              <span>{t('cart.subtotal')}</span>
              <span className="font-semibold">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#5C4033]">
              <span>
                {fulfillmentType === 'delivery' ? t('cart.homeDelivery') : t('cart.selfPickup')}
              </span>
              <span className="font-semibold">
                {deliveryFee > 0 ? formatCurrency(deliveryFee) : t('cart.free')}
              </span>
            </div>
            <div className="flex justify-between text-base font-bold text-[#3E2A20] border-t border-[#F2EBE1] pt-3">
              <span>{t('cart.total')}</span>
              <span className="text-[#C86D44]">{formatCurrency(total)}</span>
            </div>
          </div>

          {belowMinOrder && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">
              Minimum order amount is {formatCurrency(minOrder)}. Please add{' '}
              {formatCurrency(minOrder - subtotal)} more to proceed.
            </p>
          )}

          {settings && settings.acceptingOrders === false && (
            <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-3">
              {settings.closureMessage || 'Orders are currently paused.'}
            </p>
          )}

          <button
            type="button"
            disabled={belowMinOrder || settings?.acceptingOrders === false}
            onClick={() => navigate('/checkout')}
            className="w-full py-3.5 rounded-xl bg-[#C86D44] hover:bg-[#A95430] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            {t('cart.proceed')}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
