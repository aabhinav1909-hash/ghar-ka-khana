import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle2, CreditCard, ExternalLink } from 'lucide-react';
import api, { resolveImageUrl } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { PaymentStatusBadge } from '../components/StatusBadge';
import {
  PAYMENT_METHOD_LABELS,
  formatCurrency,
  formatDateShort,
} from '../utils/formatters';

export default function AdminPaymentsPage() {
  const { t } = useLanguage();
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/orders', {
        params: { paymentStatus: filter, limit: 150 },
      });
      setOrders(data.orders || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const updatePayment = async (orderId, paymentStatus) => {
    try {
      await api.patch(`/orders/${orderId}/payment`, { paymentStatus });
      toast.success(`Payment updated to ${paymentStatus}`);
      loadOrders();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const active = orders.filter(
    (o) => !['Rejected', 'Cancelled'].includes(o.orderStatus)
  );
  const totalPaid = active
    .filter((o) => o.paymentStatus === 'Paid')
    .reduce((s, o) => s + o.totalAmount, 0);
  const totalPending = active
    .filter((o) => o.paymentStatus !== 'Paid' && o.paymentStatus !== 'Refunded')
    .reduce((s, o) => s + o.totalAmount, 0);
  const verificationPendingCount = active.filter(
    (o) => o.paymentStatus === 'Payment Verification Pending'
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3E2A20]">
          {t('admin.paymentsTitle')}
        </h1>
        <p className="text-sm text-[#6E5649]">
          Track paid vs unpaid orders and manually verify UPI UTR references or screenshots.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#EBF2EC] border border-[#C5DEC8] rounded-2xl p-4">
          <p className="text-xs text-[#355E3B]">Collected (Paid)</p>
          <p className="text-2xl font-bold text-[#355E3B] mt-1">
            {formatCurrency(totalPaid)}
          </p>
        </div>
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4">
          <p className="text-xs text-rose-900">Outstanding / Pending</p>
          <p className="text-2xl font-bold text-rose-900 mt-1">
            {formatCurrency(totalPending)}
          </p>
        </div>
        <div className="bg-purple-50 border border-purple-200 rounded-2xl p-4">
          <p className="text-xs text-purple-900">Needs Manual UPI Verification</p>
          <p className="text-2xl font-bold text-purple-900 mt-1">
            {verificationPendingCount} order(s)
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          'All',
          'Payment Verification Pending',
          'Unpaid',
          'Awaiting Payment',
          'Partially Paid',
          'Paid',
          'Refunded',
        ].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilter(st)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              filter === st
                ? 'bg-[#3E2A20] text-white'
                : 'bg-white border border-[#E6DACB] text-[#5C4033]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-48 rounded-2xl bg-[#F2EBE1] animate-pulse" />
      ) : active.length === 0 ? (
        <div className="bg-white border border-[#E6DACB] rounded-2xl p-10 text-center space-y-2">
          <CreditCard className="w-10 h-10 text-[#C86D44] mx-auto opacity-80" />
          <p className="text-sm text-[#6E5649]">No payment records in this view.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {active.map((ord) => (
            <div
              key={ord._id}
              className="bg-white border border-[#E6DACB] rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#C86D44]">
                    {ord.orderId}
                  </span>
                  <PaymentStatusBadge status={ord.paymentStatus} />
                  <span className="text-xs text-[#6E5649]">
                    {formatDateShort(ord.scheduledDate)}
                  </span>
                </div>
                <p className="font-semibold text-[#3E2A20]">
                  {ord.customerInfo?.name} • {ord.customerInfo?.phone}
                </p>
                <p className="text-xs text-[#5C4033]">
                  Method: {PAYMENT_METHOD_LABELS[ord.paymentMethod]}
                </p>
                {ord.utrNumber && (
                  <p className="text-xs text-[#3E2A20]">
                    UTR/Ref: <span className="font-mono font-bold">{ord.utrNumber}</span>
                  </p>
                )}
                {ord.paymentProofUrl && (
                  <a
                    href={resolveImageUrl(ord.paymentProofUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#C86D44] underline"
                  >
                    View Screenshot
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-bold text-[#3E2A20] mr-2">
                  {formatCurrency(ord.totalAmount)}
                </span>
                {ord.paymentStatus !== 'Paid' && (
                  <button
                    type="button"
                    onClick={() => updatePayment(ord.orderId, 'Paid')}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#5E7A61] hover:bg-[#4b644e] text-white text-xs font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Verify &amp; Mark Paid
                  </button>
                )}
                {ord.paymentStatus !== 'Partially Paid' && (
                  <button
                    type="button"
                    onClick={() => updatePayment(ord.orderId, 'Partially Paid')}
                    className="px-3 py-2 rounded-xl border border-[#E6DACB] text-xs font-semibold text-[#3E2A20] cursor-pointer"
                  >
                    Partially Paid
                  </button>
                )}
                {ord.paymentStatus === 'Paid' && (
                  <button
                    type="button"
                    onClick={() => updatePayment(ord.orderId, 'Refunded')}
                    className="px-3 py-2 rounded-xl border border-rose-200 text-xs font-semibold text-rose-700 cursor-pointer"
                  >
                    Mark Refunded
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
