import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  MessageCircle,
  PackageSearch,
  Phone,
  Search,
  Upload,
} from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import OrderTimeline from '../components/OrderTimeline';
import UpiPaymentBox from '../components/UpiPaymentBox';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';
import {
  PAYMENT_METHOD_LABELS,
  buildTelUrl,
  buildWhatsAppUrl,
  formatCurrency,
  formatDateReadable,
} from '../utils/formatters';

export default function TrackOrderPage() {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const [orderId, setOrderId] = useState(searchParams.get('orderId') || '');
  const [phone, setPhone] = useState(searchParams.get('phone') || '');
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState(null);
  const [contact, setContact] = useState(null);
  const [utrInput, setUtrInput] = useState('');
  const [submittingPay, setSubmittingPay] = useState(false);

  const performLookup = useCallback(async (oid, ph) => {
    if (!oid.trim() || !ph.trim()) return;
    setLoading(true);
    try {
      const { data } = await api.get('/orders/track', {
        params: { orderId: oid.trim(), phone: ph.trim() },
      });
      setOrder(data.order);
      setContact(data.businessContact);
      setUtrInput(data.order.utrNumber || '');
    } catch (err) {
      setOrder(null);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const qId = searchParams.get('orderId');
    const qPhone = searchParams.get('phone');
    if (qId && qPhone) {
      performLookup(qId, qPhone);
    }
  }, [searchParams, performLookup]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!orderId.trim() || !phone.trim()) {
      toast.error('Please enter both Order ID and Mobile Number.');
      return;
    }
    performLookup(orderId, phone);
  };

  const handleSubmitUtr = async (proofUrl = '') => {
    if (!order) return;
    setSubmittingPay(true);
    try {
      const { data } = await api.post(`/orders/track/${order.orderId}/payment`, {
        phone: order.customerInfo.phone,
        utrNumber: utrInput,
        paymentProofUrl: proofUrl,
      });
      setOrder(data.order);
      toast.success(data.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmittingPay(false);
    }
  };

  const handleProofUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('proof', file);
    setSubmittingPay(true);
    try {
      const { data } = await api.post('/orders/upload-proof', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await handleSubmitUtr(data.url);
    } catch (err) {
      toast.error(err.message);
      setSubmittingPay(false);
    }
  };

  const showUpiWidget =
    order &&
    order.paymentStatus !== 'Paid' &&
    order.paymentStatus !== 'Refunded' &&
    (order.paymentMethod === 'upi_before_delivery' ||
      (order.paymentMethod === 'upi_on_receiving' &&
        ['Ready', 'Ready for Pickup', 'Out for Delivery', 'Delivered', 'Picked Up'].includes(
          order.orderStatus
        )));

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-[#F2EBE1] text-[#C86D44] flex items-center justify-center mx-auto">
          <PackageSearch className="w-6 h-6" />
        </div>
        <h1 className="font-display text-3xl font-bold text-[#3E2A20]">
          {t('track.title')}
        </h1>
        <p className="text-sm text-[#6E5649]">
          {t('track.sub')}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E6DACB] rounded-2xl p-5 flex flex-col sm:flex-row gap-3 shadow-xs"
      >
        <input
          type="text"
          value={orderId}
          onChange={(e) => setOrderId(e.target.value.toUpperCase())}
          placeholder="Order ID (e.g. GKK-261128-A101)"
          className="flex-1 px-4 py-2.5 rounded-xl border border-[#E6DACB] text-sm font-mono focus:outline-none focus:border-[#C86D44]"
        />
        <input
          type="text"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="10-digit Mobile Number"
          className="flex-1 px-4 py-2.5 rounded-xl border border-[#E6DACB] text-sm focus:outline-none focus:border-[#C86D44]"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2.5 rounded-xl bg-[#C86D44] hover:bg-[#A95430] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Search className="w-4 h-4" />
          {loading ? t('track.searching') : t('track.btn')}
        </button>
      </form>

      {order && (
        <div className="bg-white border border-[#E6DACB] rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F2EBE1] pb-4">
            <div>
              <p className="text-xs text-[#6E5649]">Order ID</p>
              <h2 className="font-mono text-xl font-bold text-[#3E2A20]">
                {order.orderId}
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <OrderStatusBadge status={order.orderStatus} />
              <PaymentStatusBadge status={order.paymentStatus} />
            </div>
          </div>

          <OrderTimeline
            fulfillmentType={order.fulfillmentType}
            currentStatus={order.orderStatus}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm bg-[#FAF7F2] rounded-2xl p-4 border border-[#E6DACB]">
            <div>
              <p className="text-xs text-[#6E5649]">
                {order.fulfillmentType === 'delivery' ? 'Expected Delivery' : 'Pickup Schedule'}
              </p>
              <p className="font-semibold text-[#3E2A20]">
                {formatDateReadable(order.scheduledDate)}
              </p>
              <p className="text-xs text-[#5C4033]">{order.timeSlot}</p>
            </div>
            <div>
              <p className="text-xs text-[#6E5649]">Fulfillment</p>
              <p className="font-semibold text-[#3E2A20]">
                {order.fulfillmentType === 'delivery'
                  ? `Home Delivery (${order.customerInfo?.flatNumber}, ${order.customerInfo?.tower})`
                  : 'Self Pickup'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6E5649]">Payment Method</p>
              <p className="font-semibold text-[#3E2A20]">
                {PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod}
              </p>
            </div>
          </div>

          {order.fulfillmentType === 'pickup' && contact?.pickupLocation && (
            <div className="bg-[#F2EBE1]/70 rounded-xl p-4 text-sm text-[#3E2A20]">
              <strong>Pickup Location:</strong> {contact.pickupLocation}
              {contact.pickupInstructions && (
                <p className="text-xs text-[#6E5649] mt-1">{contact.pickupInstructions}</p>
              )}
            </div>
          )}

          {/* Items */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#6E5649]">
              Order Items
            </h3>
            <div className="divide-y divide-[#F2EBE1] border border-[#E6DACB] rounded-2xl px-4">
              {order.items.map((it, idx) => (
                <div key={idx} className="py-3 flex justify-between text-sm">
                  <span>
                    {it.name} × {it.quantity}
                  </span>
                  <span className="font-semibold">{formatCurrency(it.subtotal)}</span>
                </div>
              ))}
              <div className="py-3 flex justify-between font-bold text-[#3E2A20]">
                <span>Total</span>
                <span className="text-[#C86D44]">{formatCurrency(order.totalAmount)}</span>
              </div>
            </div>
          </div>

          {showUpiWidget && contact && (
            <div className="space-y-3">
              <UpiPaymentBox
                upiId={contact.upiId}
                upiQrUrl={contact.upiQrUrl}
                recipientName={contact.paymentRecipientName}
                amount={order.totalAmount}
                orderId={order.orderId}
                instructions={contact.paymentInstructions}
              />
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={utrInput}
                  onChange={(e) => setUtrInput(e.target.value)}
                  placeholder="Enter UTR / Reference Number"
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E6DACB] text-sm"
                />
                <button
                  type="button"
                  disabled={submittingPay || !utrInput.trim()}
                  onClick={() => handleSubmitUtr('')}
                  className="px-4 py-2.5 rounded-xl bg-[#3E2A20] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  Submit UTR
                </button>
                <label className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#C86D44] text-[#C86D44] text-xs font-semibold cursor-pointer">
                  <Upload className="w-4 h-4" />
                  Upload Proof
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleProofUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}

          {contact && (
            <div className="flex flex-wrap gap-3 pt-2">
              {contact.phone && (
                <a
                  href={buildTelUrl(contact.phone)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E6DACB] text-xs font-semibold text-[#3E2A20]"
                >
                  <Phone className="w-3.5 h-3.5 text-[#C86D44]" />
                  Call Kitchen
                </a>
              )}
              <a
                href={buildWhatsAppUrl(
                  contact.whatsappNumber || contact.phone,
                  `Hi, checking on my order ${order.orderId}.`
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#5E7A61] text-white text-xs font-semibold"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp Support
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
