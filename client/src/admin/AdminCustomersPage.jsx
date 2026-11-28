import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Eye, MessageCircle, Phone, Search, Users, X } from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';
import {
  buildTelUrl,
  buildWhatsAppUrl,
  formatCurrency,
  formatDateShort,
} from '../utils/formatters';

export default function AdminCustomersPage() {
  const { t } = useLanguage();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/customers', { params: { search } });
      setCustomers(data.customers || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const t = setTimeout(loadCustomers, 180);
    return () => clearTimeout(t);
  }, [loadCustomers]);

  const viewHistory = async (custId) => {
    try {
      const { data } = await api.get(`/customers/${custId}`);
      setSelectedCustomer(data.customer);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3E2A20]">
          {t('admin.customersTitle')}
        </h1>
        <p className="text-sm text-[#6E5649]">
          Automatically recorded whenever a neighbor places an order.
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-[#6E5649] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, mobile number, or flat..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#E6DACB] text-sm"
        />
      </div>

      {loading ? (
        <div className="h-56 rounded-2xl bg-[#F2EBE1] animate-pulse" />
      ) : customers.length === 0 ? (
        <div className="bg-white border border-[#E6DACB] rounded-2xl p-10 text-center space-y-2">
          <Users className="w-10 h-10 text-[#C86D44] mx-auto opacity-80" />
          <p className="text-sm text-[#6E5649]">No customers found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {customers.map((c) => (
            <div
              key={c._id}
              className="bg-white border border-[#E6DACB] rounded-2xl p-5 space-y-3 shadow-2xs"
            >
              <div>
                <h3 className="font-display text-lg font-bold text-[#3E2A20]">
                  {c.name}
                </h3>
                <p className="text-xs text-[#6E5649]">{c.phone}</p>
                <p className="text-xs text-[#5C4033] mt-1">
                  {[c.flatNumber, c.tower, c.apartment].filter(Boolean).join(', ') ||
                    'Pickup Resident'}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 bg-[#FAF7F2] rounded-xl p-3 border border-[#E6DACB] text-center">
                <div>
                  <p className="text-[11px] text-[#6E5649]">Orders</p>
                  <p className="font-bold text-[#3E2A20]">{c.totalOrders}</p>
                </div>
                <div>
                  <p className="text-[11px] text-[#6E5649]">Total Spent</p>
                  <p className="font-bold text-[#C86D44]">
                    {formatCurrency(c.totalSpent)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#6E5649]">Last Order</p>
                  <p className="text-xs font-semibold text-[#3E2A20] mt-0.5">
                    {c.lastOrderDate
                      ? new Date(c.lastOrderDate).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                        })
                      : '—'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <a
                  href={buildTelUrl(c.phone)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#E6DACB] text-xs font-semibold text-[#3E2A20]"
                >
                  <Phone className="w-3.5 h-3.5 text-[#C86D44]" />
                  Call
                </a>
                <a
                  href={buildWhatsAppUrl(c.phone, `Hello ${c.name}!`)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#EBF2EC] text-[#355E3B] text-xs font-semibold"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => viewHistory(c._id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#3E2A20] text-white text-xs font-semibold ml-auto cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  History
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Order History Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between border-b border-[#F2EBE1] pb-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#3E2A20]">
                  {selectedCustomer.name}
                </h2>
                <p className="text-xs text-[#6E5649]">
                  {selectedCustomer.phone} • {selectedCustomer.address}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="p-1.5 rounded-lg hover:bg-[#F2EBE1] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              {(selectedCustomer.orders || []).length === 0 ? (
                <p className="text-sm text-[#6E5649]">No orders recorded yet.</p>
              ) : (
                selectedCustomer.orders.map((ord) => (
                  <div
                    key={ord._id}
                    className="border border-[#E6DACB] rounded-2xl p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#C86D44]">
                        {ord.orderId}
                      </span>
                      <div className="flex gap-1.5">
                        <OrderStatusBadge status={ord.orderStatus} />
                        <PaymentStatusBadge status={ord.paymentStatus} />
                      </div>
                    </div>
                    <p className="text-xs text-[#6E5649]">
                      {formatDateShort(ord.scheduledDate)} • {ord.timeSlot}
                    </p>
                    <div className="text-sm">
                      {ord.items.map((it, i) => (
                        <span key={i} className="mr-3">
                          {it.name} × <strong>{it.quantity}</strong>
                        </span>
                      ))}
                    </div>
                    <p className="text-sm font-bold text-[#3E2A20]">
                      Total: {formatCurrency(ord.totalAmount)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
