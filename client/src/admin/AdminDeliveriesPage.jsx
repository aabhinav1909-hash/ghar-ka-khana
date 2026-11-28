import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  CheckCircle2,
  IndianRupee,
  MapPin,
  MessageCircle,
  Phone,
  Truck,
} from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';
import {
  buildTelUrl,
  buildWhatsAppUrl,
  formatCurrency,
  todayDateStr,
} from '../utils/formatters';

export default function AdminDeliveriesPage() {
  const { t } = useLanguage();
  const [date, setDate] = useState(todayDateStr());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDeliveries = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/dashboard/deliveries', { params: { date } });
      setData(res.data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    loadDeliveries();
  }, [loadDeliveries]);

  const updateOrderStatus = async (orderId, orderStatus) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { orderStatus });
      toast.success(`Marked ${orderId} as ${orderStatus}`);
      loadDeliveries();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const markPaid = async (orderId) => {
    try {
      await api.patch(`/orders/${orderId}/payment`, { paymentStatus: 'Paid' });
      toast.success(`Payment recorded as Paid for ${orderId}`);
      loadDeliveries();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const summary = data?.summary || {
    totalDeliveries: 0,
    totalOrders: 0,
    completedDeliveries: 0,
    remainingDeliveries: 0,
    pendingAmount: 0,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3E2A20]">
            {t('admin.deliveriesTitle')}
          </h1>
          <p className="text-sm text-[#6E5649]">
            Personal door-to-door delivery list sorted by time slot and tower.
          </p>
        </div>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="px-3.5 py-2 rounded-xl bg-white border border-[#E6DACB] text-sm font-medium"
        />
      </div>

      {/* Top Summary Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-[#E6DACB] rounded-2xl p-4">
          <p className="text-xs text-[#6E5649]">Total Deliveries</p>
          <p className="text-2xl font-bold text-[#3E2A20] mt-1">
            {summary.totalDeliveries}
          </p>
        </div>
        <div className="bg-[#EBF2EC] border border-[#C5DEC8] rounded-2xl p-4">
          <p className="text-xs text-[#355E3B]">Completed</p>
          <p className="text-2xl font-bold text-[#355E3B] mt-1">
            {summary.completedDeliveries}
          </p>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
          <p className="text-xs text-amber-900">Remaining</p>
          <p className="text-2xl font-bold text-amber-900 mt-1">
            {summary.remainingDeliveries}
          </p>
        </div>
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4">
          <p className="text-xs text-rose-900">Pending Payment</p>
          <p className="text-2xl font-bold text-rose-900 mt-1">
            {formatCurrency(summary.pendingAmount)}
          </p>
        </div>
      </div>

      {/* Delivery Cards */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-40 rounded-2xl bg-[#F2EBE1] animate-pulse" />
          ))}
        </div>
      ) : (data?.deliveries || []).length === 0 ? (
        <div className="bg-white border border-[#E6DACB] rounded-3xl p-12 text-center space-y-2">
          <Truck className="w-10 h-10 text-[#C86D44] mx-auto opacity-80" />
          <h3 className="font-display text-lg font-bold text-[#3E2A20]">
            No deliveries scheduled for {date}
          </h3>
          <p className="text-sm text-[#6E5649]">
            Select another date or check Pickup Orders.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {data.deliveries.map((ord) => (
            <div
              key={ord._id}
              className="bg-white border border-[#E6DACB] rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-[#3E2A20] text-white text-xs font-bold">
                      {ord.customerInfo?.tower} • Flat {ord.customerInfo?.flatNumber}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#F2EBE1] text-[#3E2A20] text-xs font-semibold">
                      {ord.timeSlot}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#3E2A20] pt-1">
                    {ord.customerInfo?.name}
                  </h3>
                  <p className="text-xs text-[#6E5649] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#C86D44]" />
                    {ord.customerInfo?.apartment} • {ord.customerInfo?.phone}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-1.5">
                  <OrderStatusBadge status={ord.orderStatus} />
                  <PaymentStatusBadge status={ord.paymentStatus} />
                  <span className="text-base font-bold text-[#3E2A20]">
                    {formatCurrency(ord.totalAmount)}
                  </span>
                </div>
              </div>

              {/* Products */}
              <div className="bg-[#FAF7F2] rounded-xl p-3 border border-[#E6DACB] text-sm space-y-1">
                {ord.items.map((it, i) => (
                  <div key={i} className="flex justify-between">
                    <span>
                      {it.name} × <strong>{it.quantity}</strong>
                    </span>
                    <span className="text-xs text-[#6E5649]">{it.unit}</span>
                  </div>
                ))}
              </div>

              {ord.specialInstructions && (
                <p className="text-xs bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-amber-950">
                  <strong>Note:</strong> {ord.specialInstructions}
                </p>
              )}

              {/* Quick Mobile-Friendly Actions */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={buildTelUrl(ord.customerInfo?.phone)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E6DACB] text-xs font-semibold text-[#3E2A20] bg-white hover:bg-[#FAF7F2]"
                >
                  <Phone className="w-3.5 h-3.5 text-[#C86D44]" />
                  Call
                </a>
                <a
                  href={buildWhatsAppUrl(
                    ord.customerInfo?.phone,
                    `Hi ${ord.customerInfo?.name}, your Ghar Ka Khana order (${ord.orderId}) is on the way to Flat ${ord.customerInfo?.flatNumber}!`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EBF2EC] text-[#355E3B] text-xs font-semibold"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp
                </a>
                <Link
                  to={`/admin/orders?search=${ord.orderId}`}
                  className="px-3 py-2 rounded-xl border border-[#E6DACB] text-xs font-semibold text-[#5C4033]"
                >
                  View Order
                </Link>

                <div className="flex-1" />

                {ord.orderStatus !== 'Ready' &&
                  ord.orderStatus !== 'Out for Delivery' &&
                  ord.orderStatus !== 'Delivered' &&
                  ord.orderStatus !== 'Completed' && (
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(ord.orderId, 'Ready')}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Mark Ready
                    </button>
                  )}

                {ord.orderStatus !== 'Out for Delivery' &&
                  ord.orderStatus !== 'Delivered' &&
                  ord.orderStatus !== 'Completed' && (
                    <button
                      type="button"
                      onClick={() =>
                        updateOrderStatus(ord.orderId, 'Out for Delivery')
                      }
                      className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Out for Delivery
                    </button>
                  )}

                {ord.orderStatus !== 'Delivered' &&
                  ord.orderStatus !== 'Completed' && (
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(ord.orderId, 'Delivered')}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#3E2A20] hover:bg-[#5C4033] text-white text-xs font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Mark Delivered
                    </button>
                  )}

                {ord.paymentStatus !== 'Paid' && (
                  <button
                    type="button"
                    onClick={() => markPaid(ord.orderId)}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#C86D44] hover:bg-[#A95430] text-white text-xs font-semibold cursor-pointer"
                  >
                    <IndianRupee className="w-3.5 h-3.5" />
                    Mark Paid
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
