import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  CheckCircle2,
  Home,
  IndianRupee,
  MessageCircle,
  Phone,
} from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';
import {
  buildTelUrl,
  buildWhatsAppUrl,
  formatCurrency,
  formatDateShort,
  todayDateStr,
} from '../utils/formatters';

export default function AdminPickupsPage() {
  const { t } = useLanguage();
  const [dateFilter, setDateFilter] = useState(todayDateStr());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadPickups = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/dashboard/pickups', {
        params: { date: dateFilter },
      });
      setData(res.data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [dateFilter]);

  useEffect(() => {
    loadPickups();
  }, [loadPickups]);

  const updateStatus = async (orderId, orderStatus) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { orderStatus });
      toast.success(`Order ${orderId} marked as ${orderStatus}`);
      loadPickups();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const markPaid = async (orderId) => {
    try {
      await api.patch(`/orders/${orderId}/payment`, { paymentStatus: 'Paid' });
      toast.success(`Marked Paid for ${orderId}`);
      loadPickups();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3E2A20]">
            {t('admin.pickupsTitle')}
          </h1>
          <p className="text-sm text-[#6E5649]">
            Manage residents collecting their orders directly from your flat.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDateFilter(todayDateStr())}
            className={`px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              dateFilter === todayDateStr()
                ? 'bg-[#3E2A20] text-white'
                : 'bg-white border border-[#E6DACB] text-[#3E2A20]'
            }`}
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setDateFilter('')}
            className={`px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              dateFilter === ''
                ? 'bg-[#3E2A20] text-white'
                : 'bg-white border border-[#E6DACB] text-[#3E2A20]'
            }`}
          >
            All Upcoming
          </button>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white border border-[#E6DACB] text-xs"
          />
        </div>
      </div>

      {data && (
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white border border-[#E6DACB] rounded-2xl p-4">
            <p className="text-xs text-[#6E5649]">Total Pickups</p>
            <p className="text-2xl font-bold text-[#3E2A20]">
              {data.summary.totalPickups}
            </p>
          </div>
          <div className="bg-[#EBF2EC] border border-[#C5DEC8] rounded-2xl p-4">
            <p className="text-xs text-[#355E3B]">Picked Up / Done</p>
            <p className="text-2xl font-bold text-[#355E3B]">
              {data.summary.completedPickups}
            </p>
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
            <p className="text-xs text-amber-900">Waiting Pickup</p>
            <p className="text-2xl font-bold text-amber-900">
              {data.summary.remainingPickups}
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="h-48 rounded-2xl bg-[#F2EBE1] animate-pulse" />
      ) : (data?.pickups || []).length === 0 ? (
        <div className="bg-white border border-[#E6DACB] rounded-3xl p-12 text-center space-y-2">
          <Home className="w-10 h-10 text-[#C86D44] mx-auto opacity-80" />
          <p className="font-display text-lg font-bold text-[#3E2A20]">
            No pickup orders found for this selection.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.pickups.map((ord) => (
            <div
              key={ord._id}
              className="bg-white border border-[#E6DACB] rounded-2xl p-5 space-y-4 shadow-2xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-bold text-[#C86D44]">
                    {ord.orderId}
                  </span>
                  <h3 className="font-display text-lg font-bold text-[#3E2A20]">
                    {ord.customerInfo?.name}
                  </h3>
                  <p className="text-xs text-[#6E5649]">
                    {formatDateShort(ord.scheduledDate)} • {ord.timeSlot}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <OrderStatusBadge status={ord.orderStatus} />
                  <PaymentStatusBadge status={ord.paymentStatus} />
                </div>
              </div>

              <div className="bg-[#FAF7F2] rounded-xl p-3 border border-[#E6DACB] text-sm space-y-1">
                {ord.items.map((it, i) => (
                  <div key={i} className="flex justify-between">
                    <span>
                      {it.name} × <strong>{it.quantity}</strong>
                    </span>
                    <span className="font-semibold">
                      {formatCurrency(it.subtotal)}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between font-bold pt-1 border-t border-[#E6DACB]">
                  <span>Total</span>
                  <span>{formatCurrency(ord.totalAmount)}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <a
                  href={buildTelUrl(ord.customerInfo?.phone)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#E6DACB] text-xs font-semibold text-[#3E2A20]"
                >
                  <Phone className="w-3.5 h-3.5 text-[#C86D44]" />
                  Call
                </a>
                <a
                  href={buildWhatsAppUrl(
                    ord.customerInfo?.phone,
                    `Hi ${ord.customerInfo?.name}, your Ghar Ka Khana pickup order ${ord.orderId} is ready for pickup!`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#EBF2EC] text-[#355E3B] text-xs font-semibold"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp
                </a>

                {ord.orderStatus !== 'Ready for Pickup' &&
                  ord.orderStatus !== 'Picked Up' &&
                  ord.orderStatus !== 'Completed' && (
                    <button
                      type="button"
                      onClick={() => updateStatus(ord.orderId, 'Ready for Pickup')}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      Ready for Pickup
                    </button>
                  )}

                {ord.orderStatus !== 'Picked Up' &&
                  ord.orderStatus !== 'Completed' && (
                    <button
                      type="button"
                      onClick={() => updateStatus(ord.orderId, 'Picked Up')}
                      className="px-3 py-1.5 rounded-xl bg-[#3E2A20] text-white text-xs font-semibold cursor-pointer"
                    >
                      Mark Picked Up
                    </button>
                  )}

                {ord.orderStatus !== 'Completed' && (
                  <button
                    type="button"
                    onClick={() => updateStatus(ord.orderId, 'Completed')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#5E7A61] text-white text-xs font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Complete
                  </button>
                )}

                {ord.paymentStatus !== 'Paid' && (
                  <button
                    type="button"
                    onClick={() => markPaid(ord.orderId)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#C86D44] text-white text-xs font-semibold cursor-pointer"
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
