import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Home,
  MessageCircle,
  PackageSearch,
  Truck,
} from 'lucide-react';
import api from '../services/api';
import { useSettings } from '../context/SettingsContext';
import { useLanguage } from '../context/LanguageContext';
import UpiPaymentBox from '../components/UpiPaymentBox';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';
import {
  PAYMENT_METHOD_LABELS,
  buildWhatsAppUrl,
  formatCurrency,
  formatDateReadable,
} from '../utils/formatters';

export default function OrderConfirmationPage() {
  const { orderId } = useParams();
  const { state } = useLocation();
  const { settings } = useSettings();
  const { t } = useLanguage();
  const [order, setOrder] = useState(state?.order || null);

  useEffect(() => {
    if (!order && state?.phone) {
      api
        .get('/orders/track', { params: { orderId, phone: state.phone } })
        .then(({ data }) => setOrder(data.order))
        .catch(() => {});
    }
  }, [order, orderId, state]);

  const whatsappText = order
    ? `Hi! I just placed order ${order.orderId} (${formatCurrency(order.totalAmount)}) for ${formatDateReadable(order.scheduledDate)} (${order.timeSlot}).`
    : `Hi! I placed order ${orderId}.`;

  const whatsappUrl = buildWhatsAppUrl(
    settings?.whatsappNumber || settings?.phone,
    whatsappText
  );

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="bg-white border border-[#E6DACB] rounded-3xl p-6 sm:p-8 text-center space-y-3 shadow-xs">
        <div className="w-14 h-14 rounded-2xl bg-[#EBF2EC] text-[#355E3B] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h1 className="font-display text-3xl font-bold text-[#3E2A20]">
          {t('confirm.title')}
        </h1>
        <p className="text-sm text-[#6E5649]">
          {t('confirm.sub')}
        </p>
        <div className="inline-block px-5 py-2.5 rounded-2xl bg-[#F2EBE1] border border-[#E6DACB] font-mono text-lg font-bold text-[#3E2A20]">
          {orderId}
        </div>
      </div>

      {order && (
        <div className="bg-white border border-[#E6DACB] rounded-3xl p-6 space-y-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#F2EBE1]">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#3E2A20]">
              {order.fulfillmentType === 'delivery' ? (
                <>
                  <Truck className="w-4 h-4 text-[#C86D44]" />
                  Personal Home Delivery
                </>
              ) : (
                <>
                  <Home className="w-4 h-4 text-[#C86D44]" />
                  Self Pickup
                </>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <OrderStatusBadge status={order.orderStatus} />
              <PaymentStatusBadge status={order.paymentStatus} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-[#6E5649]">Scheduled Date &amp; Slot</p>
              <p className="font-semibold text-[#3E2A20]">
                {formatDateReadable(order.scheduledDate)} • {order.timeSlot}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6E5649]">Payment Method</p>
              <p className="font-semibold text-[#3E2A20]">
                {PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod}
              </p>
            </div>
            {order.fulfillmentType === 'delivery' ? (
              <div className="sm:col-span-2">
                <p className="text-xs text-[#6E5649]">Delivery Address</p>
                <p className="font-semibold text-[#3E2A20]">
                  {order.customerInfo?.flatNumber}, {order.customerInfo?.tower},{' '}
                  {order.customerInfo?.apartment}
                </p>
              </div>
            ) : (
              <div className="sm:col-span-2 bg-[#F2EBE1]/70 rounded-xl p-3.5">
                <p className="text-xs font-bold uppercase text-[#5C4033]">
                  Pickup Instructions
                </p>
                <p className="text-sm text-[#3E2A20] mt-1">
                  <strong>Location:</strong>{' '}
                  {settings?.pickupLocation || settings?.address}
                </p>
                {settings?.pickupInstructions && (
                  <p className="text-xs text-[#6E5649] mt-1">
                    {settings.pickupInstructions}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="border-t border-[#F2EBE1] pt-4 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#6E5649]">
              Items Ordered
            </h3>
            {order.items.map((it, i) => (
              <div key={i} className="flex justify-between text-sm">
                <span>
                  {it.name} × {it.quantity}
                </span>
                <span className="font-semibold">{formatCurrency(it.subtotal)}</span>
              </div>
            ))}
            <div className="flex justify-between text-base font-bold text-[#3E2A20] pt-2 border-t border-[#F2EBE1]">
              <span>Total Amount</span>
              <span className="text-[#C86D44]">{formatCurrency(order.totalAmount)}</span>
            </div>
          </div>

          {(order.paymentMethod === 'upi_before_delivery' ||
            order.paymentMethod === 'upi_on_receiving') &&
            order.paymentStatus !== 'Paid' && (
              <UpiPaymentBox
                upiId={settings?.upiId}
                upiQrUrl={settings?.upiQrUrl}
                recipientName={settings?.paymentRecipientName}
                amount={order.totalAmount}
                orderId={order.orderId}
                instructions={settings?.paymentInstructions}
              />
            )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          to={
            order
              ? `/track?orderId=${encodeURIComponent(order.orderId)}&phone=${encodeURIComponent(order.customerInfo?.phone || '')}`
              : '/track'
          }
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#3E2A20] text-white text-sm font-semibold"
        >
          <PackageSearch className="w-4 h-4" />
          Track Order Status
        </Link>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#5E7A61] text-white text-sm font-semibold"
        >
          <MessageCircle className="w-4 h-4" />
          Share on WhatsApp
        </a>
        <Link
          to="/products"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#E6DACB] bg-white text-sm font-semibold text-[#3E2A20]"
        >
          Back to Menu
        </Link>
      </div>
    </div>
  );
}
