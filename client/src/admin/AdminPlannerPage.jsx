import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Clock,
  Download,
  Printer,
  UtensilsCrossed,
} from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { OrderStatusBadge } from '../components/StatusBadge';
import {
  formatDateReadable,
  formatDateShort,
  todayDateStr,
} from '../utils/formatters';

export default function AdminPlannerPage() {
  const { t } = useLanguage();
  const [date, setDate] = useState(todayDateStr());
  const [includePlaced, setIncludePlaced] = useState(true);
  const [fulfillmentType, setFulfillmentType] = useState('All');
  const [productName, setProductName] = useState('');
  const [planner, setPlanner] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadPlanner = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/dashboard/preparation-planner', {
        params: {
          date,
          includePlaced: String(includePlaced),
          fulfillmentType,
          productName,
        },
      });
      setPlanner(data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [date, includePlaced, fulfillmentType, productName]);

  useEffect(() => {
    loadPlanner();
  }, [loadPlanner]);

  const exportCsv = () => {
    if (!planner) return;
    const rows = [
      ['Preparation Plan Date', planner.date],
      [],
      ['Product', 'Unit', 'Total Quantity', 'Orders Count'],
      ...planner.productSummary.map((p) => [
        p.name,
        p.unit,
        p.totalQuantity,
        p.orderCount,
      ]),
      [],
      ['Order ID', 'Customer', 'Phone', 'Type', 'Flat/Pickup', 'Time Slot', 'Items', 'Instructions'],
      ...planner.orders.map((o) => [
        o.orderId,
        o.customerInfo?.name,
        o.customerInfo?.phone,
        o.fulfillmentType,
        o.fulfillmentType === 'delivery'
          ? `${o.customerInfo?.flatNumber} ${o.customerInfo?.tower}`
          : 'Self Pickup',
        o.timeSlot,
        o.items.map((it) => `${it.name} x${it.quantity}`).join(' | '),
        o.specialInstructions || '',
      ]),
    ];

    const csv = rows
      .map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `preparation-plan-${planner.date}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3E2A20]">
            {t('admin.plannerTitle')}
          </h1>
          <p className="text-sm text-[#6E5649]">
            Exact total quantities to cook/bake for any date, plus customer-by-customer breakdown.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E6DACB] bg-white text-xs font-semibold text-[#3E2A20] cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#C86D44]" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#3E2A20] text-white text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print Plan
          </button>
        </div>
      </div>

      {/* Upcoming 14-day Preparation Strip */}
      {planner?.upcomingDays && (
        <div className="bg-white border border-[#E6DACB] rounded-2xl p-4 no-print">
          <p className="text-xs font-bold uppercase tracking-wider text-[#6E5649] mb-3">
            Upcoming Preparation Calendar (Next 14 Days)
          </p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {planner.upcomingDays.map((d) => {
              const active = date === d.date;
              return (
                <button
                  key={d.date}
                  type="button"
                  onClick={() => setDate(d.date)}
                  className={`min-w-[104px] p-2.5 rounded-xl border text-left shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#C86D44] border-[#C86D44] text-white'
                      : d.orderCount > 0
                        ? 'bg-[#FAF7F2] border-[#E6DACB] text-[#3E2A20] hover:border-[#C86D44]'
                        : 'bg-white border-[#F2EBE1] text-[#6E5649]'
                  }`}
                >
                  <p className="text-[11px] font-semibold">
                    {d.date === planner.todayStr
                      ? 'Today'
                      : d.date === planner.tomorrowStr
                        ? 'Tomorrow'
                        : formatDateShort(d.date)}
                  </p>
                  <p className="text-sm font-bold mt-1">
                    {d.orderCount} {d.orderCount === 1 ? 'order' : 'orders'}
                  </p>
                  {d.advanceOrderCount > 0 && (
                    <span
                      className={`inline-block text-[10px] mt-0.5 font-medium ${
                        active ? 'text-amber-100' : 'text-amber-700'
                      }`}
                    >
                      {d.advanceOrderCount} advance
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Date & Filter Controls */}
      <div className="bg-white border border-[#E6DACB] rounded-2xl p-4 flex flex-wrap items-center gap-3 no-print">
        <button
          type="button"
          onClick={() => setDate(planner?.todayStr || todayDateStr())}
          className="px-3 py-2 rounded-xl border border-[#E6DACB] text-xs font-semibold hover:bg-[#F2EBE1] cursor-pointer"
        >
          Today
        </button>
        {planner?.tomorrowStr && (
          <button
            type="button"
            onClick={() => setDate(planner.tomorrowStr)}
            className="px-3 py-2 rounded-xl border border-[#E6DACB] text-xs font-semibold hover:bg-[#F2EBE1] cursor-pointer"
          >
            Tomorrow
          </button>
        )}
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#E6DACB] text-sm"
        />

        <select
          value={fulfillmentType}
          onChange={(e) => setFulfillmentType(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#E6DACB] text-sm bg-white"
        >
          <option value="All">All (Delivery & Pickup)</option>
          <option value="delivery">Home Delivery Only</option>
          <option value="pickup">Self Pickup Only</option>
        </select>

        <select
          value={productName}
          onChange={(e) => setProductName(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#E6DACB] text-sm bg-white"
        >
          <option value="">All Products</option>
          {(planner?.productSummary || []).map((p) => (
            <option key={p.name} value={p.name}>
              {p.name}
            </option>
          ))}
        </select>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#3E2A20] ml-auto cursor-pointer">
          <input
            type="checkbox"
            checked={includePlaced}
            onChange={(e) => setIncludePlaced(e.target.checked)}
            className="accent-[#C86D44]"
          />
          Include unconfirmed (Placed) orders
        </label>
      </div>

      {/* Main Content */}
      {loading || !planner ? (
        <div className="h-64 rounded-2xl bg-[#F2EBE1] animate-pulse" />
      ) : (
        <div className="space-y-6">
          {/* Summary Table */}
          <div className="bg-white border border-[#E6DACB] rounded-2xl p-5 sm:p-6 shadow-2xs">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2 className="font-display text-xl font-bold text-[#3E2A20] flex items-center gap-2">
                <UtensilsCrossed className="w-5 h-5 text-[#C86D44]" />
                Preparation Plan – {formatDateReadable(planner.date)}
              </h2>
              <span className="text-xs font-semibold text-[#6E5649]">
                {planner.orders.length} active order(s)
              </span>
            </div>

            {planner.productSummary.length === 0 ? (
              <p className="text-sm text-[#6E5649] py-6 text-center">
                No items scheduled to prepare on {formatDateReadable(planner.date)}.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#FAF7F2] border-b border-[#E6DACB] text-xs uppercase text-[#6E5649]">
                    <tr>
                      <th className="py-2.5 px-4">Product</th>
                      <th className="py-2.5 px-4">Unit</th>
                      <th className="py-2.5 px-4 text-right">Total Quantity</th>
                      <th className="py-2.5 px-4 text-right">In Orders</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2EBE1]">
                    {planner.productSummary.map((row) => (
                      <tr key={row.name}>
                        <td className="py-3 px-4 font-semibold text-[#3E2A20] flex items-center gap-2">
                          {row.name}
                          {row.hasAdvanceOrders && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900">
                              Advance
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#6E5649]">{row.unit}</td>
                        <td className="py-3 px-4 text-right text-lg font-bold text-[#C86D44]">
                          {row.totalQuantity}
                        </td>
                        <td className="py-3 px-4 text-right text-xs text-[#6E5649]">
                          {row.orderCount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Customer Order Breakdown */}
          <div className="space-y-3">
            <h3 className="font-display text-lg font-bold text-[#3E2A20]">
              Order-by-Order Breakdown
            </h3>
            {planner.orders.length === 0 ? (
              <div className="bg-white border border-[#E6DACB] rounded-2xl p-6 text-center text-sm text-[#6E5649]">
                No matching orders for this date.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {planner.orders.map((ord) => (
                  <div
                    key={ord._id}
                    className={`bg-white border rounded-2xl p-4 space-y-3 ${
                      ord.isAdvanceOrder ? 'border-amber-300' : 'border-[#E6DACB]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#C86D44]">
                            {ord.orderId}
                          </span>
                          {ord.isAdvanceOrder && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900">
                              <Clock className="w-3 h-3" />
                              Advance Order
                            </span>
                          )}
                        </div>
                        <p className="font-semibold text-[#3E2A20] mt-0.5">
                          {ord.customerInfo?.name} •{' '}
                          {ord.fulfillmentType === 'delivery'
                            ? `${ord.customerInfo?.flatNumber}, ${ord.customerInfo?.tower}`
                            : 'Self Pickup'}
                        </p>
                        <p className="text-xs text-[#6E5649]">{ord.timeSlot}</p>
                      </div>
                      <OrderStatusBadge status={ord.orderStatus} />
                    </div>

                    <div className="bg-[#FAF7F2] rounded-xl p-3 text-sm space-y-1">
                      {ord.items.map((it, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span>{it.name}</span>
                          <span className="font-bold">
                            {it.quantity} {it.unit}
                          </span>
                        </div>
                      ))}
                    </div>

                    {ord.specialInstructions && (
                      <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-xs text-amber-950 font-medium">
                        Special Instruction: {ord.specialInstructions}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
