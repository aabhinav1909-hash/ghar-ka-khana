import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Eye,
  MessageCircle,
  Phone,
  Search,
  X,
} from 'lucide-react';
import api, { resolveImageUrl } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';
import {
  PAYMENT_METHOD_LABELS,
  buildTelUrl,
  buildWhatsAppUrl,
  formatCurrency,
  formatDateShort,
} from '../utils/formatters';

const ORDER_STATUS_OPTIONS = [
  'All',
  'Placed',
  'Confirmed',
  'Preparing',
  'Ready',
  'Ready for Pickup',
  'Out for Delivery',
  'Delivered',
  'Picked Up',
  'Completed',
  'Rejected',
  'Cancelled',
];

const PAYMENT_STATUS_OPTIONS = [
  'All',
  'Unpaid',
  'Awaiting Payment',
  'Payment Verification Pending',
  'Partially Paid',
  'Paid',
  'Refunded',
];

export default function AdminOrdersPage() {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [orderStatus, setOrderStatus] = useState(
    searchParams.get('orderStatus') || 'All'
  );
  const [paymentStatus, setPaymentStatus] = useState('All');
  const [fulfillmentType, setFulfillmentType] = useState('All');
  const [scheduledDate, setScheduledDate] = useState(searchParams.get('date') || '');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [notesDraft, setNotesDraft] = useState('');

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/orders', {
        params: {
          search,
          orderStatus,
          paymentStatus,
          fulfillmentType,
          scheduledDate,
          limit: 100,
        },
      });
      setOrders(data.orders || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, orderStatus, paymentStatus, fulfillmentType, scheduledDate]);

  useEffect(() => {
    const t = setTimeout(fetchOrders, 180);
    return () => clearTimeout(t);
  }, [fetchOrders]);

  const openModal = (order) => {
    setSelectedOrder(order);
    setNotesDraft(order.adminNotes || '');
  };

  const updateStatus = async (orderId, nextStatus) => {
    try {
      const { data } = await api.patch(`/orders/${orderId}/status`, {
        orderStatus: nextStatus,
      });
      toast.success(data.message);
      setSelectedOrder((prev) => (prev?.orderId === orderId ? data.order : prev));
      fetchOrders();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const updatePayment = async (orderId, nextPayStatus) => {
    try {
      const { data } = await api.patch(`/orders/${orderId}/payment`, {
        paymentStatus: nextPayStatus,
      });
      toast.success(data.message);
      setSelectedOrder((prev) => (prev?.orderId === orderId ? data.order : prev));
      fetchOrders();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const saveNotes = async () => {
    if (!selectedOrder) return;
    try {
      const { data } = await api.patch(`/orders/${selectedOrder.orderId}/notes`, {
        adminNotes: notesDraft,
      });
      setSelectedOrder(data.order);
      toast.success('Admin notes saved');
      fetchOrders();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3E2A20]">
          {t('admin.ordersTitle')}
        </h1>
        <p className="text-sm text-[#6E5649]">
          Accept, prepare, dispatch, and verify payments for all resident orders.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E6DACB] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#6E5649] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Order ID, name, phone, flat..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E6DACB] text-sm"
          />
        </div>

        <select
          value={orderStatus}
          onChange={(e) => setOrderStatus(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#E6DACB] text-sm bg-white"
        >
          {ORDER_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              Status: {s}
            </option>
          ))}
        </select>

        <select
          value={paymentStatus}
          onChange={(e) => setPaymentStatus(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#E6DACB] text-sm bg-white"
        >
          {PAYMENT_STATUS_OPTIONS.map((p) => (
            <option key={p} value={p}>
              Payment: {p}
            </option>
          ))}
        </select>

        <select
          value={fulfillmentType}
          onChange={(e) => setFulfillmentType(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#E6DACB] text-sm bg-white"
        >
          <option value="All">All Types (Delivery & Pickup)</option>
          <option value="delivery">Home Delivery</option>
          <option value="pickup">Self Pickup</option>
        </select>

        <div className="flex gap-2">
          <input
            type="date"
            value={scheduledDate}
            onChange={(e) => setScheduledDate(e.target.value)}
            className="flex-1 px-3 py-2 rounded-xl border border-[#E6DACB] text-sm"
          />
          {scheduledDate && (
            <button
              type="button"
              onClick={() => setScheduledDate('')}
              className="px-2.5 py-2 rounded-xl border border-[#E6DACB] text-xs font-semibold cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Table (Desktop) & Cards (Mobile) */}
      {loading ? (
        <div className="h-64 rounded-2xl bg-[#F2EBE1] animate-pulse" />
      ) : orders.length === 0 ? (
        <div className="bg-white border border-[#E6DACB] rounded-2xl p-10 text-center text-sm text-[#6E5649]">
          No orders match your current filters.
        </div>
      ) : (
        <>
          <div className="hidden lg:block bg-white border border-[#E6DACB] rounded-2xl overflow-x-auto shadow-2xs">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF7F2] border-b border-[#E6DACB] text-xs uppercase text-[#6E5649]">
                <tr>
                  <th className="py-3 px-4">Order ID</th>
                  <th className="py-3 px-4">Customer &amp; Flat</th>
                  <th className="py-3 px-4">Items</th>
                  <th className="py-3 px-4">Schedule</th>
                  <th className="py-3 px-4">Amount &amp; Payment</th>
                  <th className="py-3 px-4">Order Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EBE1]">
                {orders.map((ord) => (
                  <tr key={ord._id} className="hover:bg-[#FAF7F2]/60">
                    <td className="py-3 px-4 font-mono text-xs font-bold text-[#3E2A20]">
                      {ord.orderId}
                      {ord.isAdvanceOrder && (
                        <span className="block mt-1 text-[10px] font-sans font-semibold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded w-fit">
                          Advance
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#3E2A20]">
                        {ord.customerInfo?.name}
                      </p>
                      <p className="text-xs text-[#6E5649]">
                        {ord.customerInfo?.phone}
                      </p>
                      <p className="text-xs text-[#5C4033]">
                        {ord.fulfillmentType === 'delivery'
                          ? `${ord.customerInfo?.flatNumber}, ${ord.customerInfo?.tower}`
                          : 'Self Pickup'}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#3E2A20] max-w-xs">
                      {ord.items.map((it, i) => (
                        <div key={i}>
                          {it.name} × <strong>{it.quantity}</strong>
                        </div>
                      ))}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <p className="font-semibold text-[#3E2A20]">
                        {formatDateShort(ord.scheduledDate)}
                      </p>
                      <p className="text-[#6E5649]">{ord.timeSlot}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#3E2A20]">
                        {formatCurrency(ord.totalAmount)}
                      </p>
                      <div className="mt-1">
                        <PaymentStatusBadge status={ord.paymentStatus} />
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <OrderStatusBadge status={ord.orderStatus} />
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openModal(ord)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F2EBE1] hover:bg-[#E6DACB] text-xs font-semibold text-[#3E2A20] cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="lg:hidden space-y-3">
            {orders.map((ord) => (
              <div
                key={ord._id}
                className="bg-white border border-[#E6DACB] rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-bold text-[#C86D44]">
                      {ord.orderId}
                    </p>
                    <p className="font-semibold text-[#3E2A20]">
                      {ord.customerInfo?.name} ({ord.customerInfo?.flatNumber || 'Pickup'})
                    </p>
                  </div>
                  <OrderStatusBadge status={ord.orderStatus} />
                </div>
                <div className="text-xs text-[#6E5649] flex flex-wrap justify-between gap-2">
                  <span>
                    {formatDateShort(ord.scheduledDate)} • {ord.timeSlot}
                  </span>
                  <span className="font-bold text-[#3E2A20]">
                    {formatCurrency(ord.totalAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#F2EBE1]">
                  <PaymentStatusBadge status={ord.paymentStatus} />
                  <button
                    type="button"
                    onClick={() => openModal(ord)}
                    className="px-3 py-1.5 rounded-lg bg-[#3E2A20] text-white text-xs font-semibold cursor-pointer"
                  >
                    View &amp; Update
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Order Detail & Action Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-5 shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#F2EBE1] pb-4">
              <div>
                <p className="font-mono text-sm font-bold text-[#C86D44]">
                  {selectedOrder.orderId}
                </p>
                <h2 className="font-display text-xl font-bold text-[#3E2A20]">
                  {selectedOrder.customerInfo?.name}
                </h2>
                <p className="text-xs text-[#6E5649]">
                  {selectedOrder.fulfillmentType === 'delivery'
                    ? `Delivery: ${selectedOrder.customerInfo?.flatNumber}, ${selectedOrder.customerInfo?.tower}, ${selectedOrder.customerInfo?.apartment}`
                    : 'Self Pickup'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-2 rounded-xl hover:bg-[#F2EBE1] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Contact Buttons */}
            <div className="flex flex-wrap gap-2">
              <a
                href={buildTelUrl(selectedOrder.customerInfo?.phone)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E6DACB] text-xs font-semibold text-[#3E2A20]"
              >
                <Phone className="w-3.5 h-3.5 text-[#C86D44]" />
                Call {selectedOrder.customerInfo?.phone}
              </a>
              <a
                href={buildWhatsAppUrl(
                  selectedOrder.customerInfo?.phone,
                  `Hi ${selectedOrder.customerInfo?.name}, regarding your Ghar Ka Khana order ${selectedOrder.orderId}: `
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EBF2EC] text-[#355E3B] text-xs font-semibold"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp Customer
              </a>
            </div>

            {/* Items */}
            <div className="bg-[#FAF7F2] rounded-2xl p-4 border border-[#E6DACB] space-y-2">
              {selectedOrder.items.map((it, idx) => (
                <div key={idx} className="flex justify-between text-sm">
                  <span>
                    {it.name} × <strong>{it.quantity}</strong>
                  </span>
                  <span className="font-semibold">{formatCurrency(it.subtotal)}</span>
                </div>
              ))}
              <div className="flex justify-between font-bold text-[#3E2A20] border-t border-[#E6DACB] pt-2">
                <span>Total</span>
                <span>{formatCurrency(selectedOrder.totalAmount)}</span>
              </div>
              {selectedOrder.specialInstructions && (
                <div className="text-xs bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-amber-950 mt-2">
                  <strong>Customer Instructions:</strong>{' '}
                  {selectedOrder.specialInstructions}
                </div>
              )}
            </div>

            {/* Order Status Actions */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-[#6E5649]">
                  Update Order Status
                </span>
                <OrderStatusBadge status={selectedOrder.orderStatus} />
              </div>
              <div className="flex flex-wrap gap-2">
                {(selectedOrder.fulfillmentType === 'delivery'
                  ? [
                      'Confirmed',
                      'Preparing',
                      'Ready',
                      'Out for Delivery',
                      'Delivered',
                      'Completed',
                      'Rejected',
                      'Cancelled',
                    ]
                  : [
                      'Confirmed',
                      'Preparing',
                      'Ready for Pickup',
                      'Picked Up',
                      'Completed',
                      'Rejected',
                      'Cancelled',
                    ]
                ).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => updateStatus(selectedOrder.orderId, st)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                      selectedOrder.orderStatus === st
                        ? 'bg-[#3E2A20] text-white border-[#3E2A20]'
                        : st === 'Rejected' || st === 'Cancelled'
                          ? 'border-rose-200 text-rose-700 hover:bg-rose-50'
                          : 'border-[#E6DACB] text-[#3E2A20] hover:bg-[#F2EBE1]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Payment Verification & Status */}
            <div className="space-y-2 border-t border-[#F2EBE1] pt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-[#6E5649]">
                  Payment ({PAYMENT_METHOD_LABELS[selectedOrder.paymentMethod]})
                </span>
                <PaymentStatusBadge status={selectedOrder.paymentStatus} />
              </div>
              {selectedOrder.utrNumber && (
                <p className="text-xs text-[#3E2A20]">
                  <strong>UTR / Ref:</strong>{' '}
                  <span className="font-mono">{selectedOrder.utrNumber}</span>
                </p>
              )}
              {selectedOrder.paymentProofUrl && (
                <div>
                  <a
                    href={resolveImageUrl(selectedOrder.paymentProofUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-[#C86D44] underline"
                  >
                    View Uploaded Payment Screenshot ↗
                  </a>
                </div>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                {[
                  'Unpaid',
                  'Awaiting Payment',
                  'Payment Verification Pending',
                  'Partially Paid',
                  'Paid',
                  'Refunded',
                ].map((ps) => (
                  <button
                    key={ps}
                    type="button"
                    onClick={() => updatePayment(selectedOrder.orderId, ps)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                      selectedOrder.paymentStatus === ps
                        ? 'bg-[#5E7A61] text-white border-[#5E7A61]'
                        : 'border-[#E6DACB] text-[#5C4033] hover:bg-[#F2EBE1]'
                    }`}
                  >
                    {ps}
                  </button>
                ))}
              </div>
            </div>

            {/* Internal Notes */}
            <div className="space-y-2 border-t border-[#F2EBE1] pt-4">
              <label className="block text-xs font-bold uppercase text-[#6E5649]">
                Internal Kitchen Notes
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="Private notes for yourself..."
                  className="flex-1 px-3 py-2 rounded-xl border border-[#E6DACB] text-sm"
                />
                <button
                  type="button"
                  onClick={saveNotes}
                  className="px-4 py-2 rounded-xl bg-[#C86D44] text-white text-xs font-semibold cursor-pointer"
                >
                  Save Note
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
