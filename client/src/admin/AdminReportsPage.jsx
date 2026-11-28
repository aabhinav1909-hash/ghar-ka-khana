import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { formatCurrency, todayDateStr } from '../utils/formatters';

function thirtyDaysAgo() {
  const d = new Date();
  d.setDate(d.getDate() - 29);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export default function AdminReportsPage() {
  const { t } = useLanguage();
  const [startDate, setStartDate] = useState(thirtyDaysAgo());
  const [endDate, setEndDate] = useState(todayDateStr());
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/dashboard/reports', {
        params: { startDate, endDate },
      });
      setReport(data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const exportCsv = () => {
    if (!report) return;
    const rows = [
      ['Date', 'Orders', 'Revenue'],
      ...report.dailyBreakdown.map((d) => [d.date, d.orders, d.revenue]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kitchen-report-${startDate}-to-${endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3E2A20]">
            {t('admin.reportsTitle')}
          </h1>
          <p className="text-sm text-[#6E5649]">
            Sales, revenue collection, and top dishes across any date range.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white border border-[#E6DACB] text-xs"
          />
          <span className="text-xs text-[#6E5649]">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white border border-[#E6DACB] text-xs"
          />
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#3E2A20] text-white text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {loading || !report ? (
        <div className="h-64 rounded-2xl bg-[#F2EBE1] animate-pulse" />
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white border border-[#E6DACB] rounded-2xl p-4">
              <p className="text-xs text-[#6E5649]">Total Orders</p>
              <p className="text-2xl font-bold text-[#3E2A20]">
                {report.summary.totalOrders}
              </p>
              <p className="text-[11px] text-[#6E5649] mt-1">
                Delivery: {report.summary.deliveryCount} • Pickup:{' '}
                {report.summary.pickupCount}
              </p>
            </div>
            <div className="bg-white border border-[#E6DACB] rounded-2xl p-4">
              <p className="text-xs text-[#6E5649]">Total Revenue</p>
              <p className="text-2xl font-bold text-[#C86D44]">
                {formatCurrency(report.summary.totalRevenue)}
              </p>
              <p className="text-[11px] text-[#6E5649] mt-1">
                Avg Order: {formatCurrency(report.summary.averageOrderValue)}
              </p>
            </div>
            <div className="bg-[#EBF2EC] border border-[#C5DEC8] rounded-2xl p-4">
              <p className="text-xs text-[#355E3B]">Paid Revenue</p>
              <p className="text-2xl font-bold text-[#355E3B]">
                {formatCurrency(report.summary.paidRevenue)}
              </p>
            </div>
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4">
              <p className="text-xs text-rose-900">Pending Payment</p>
              <p className="text-2xl font-bold text-rose-900">
                {formatCurrency(report.summary.pendingRevenue)}
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#E6DACB] rounded-2xl p-5">
            <h3 className="font-display font-bold text-base text-[#3E2A20] mb-4">
              Revenue by Day
            </h3>
            {report.dailyBreakdown.length === 0 ? (
              <p className="text-sm text-[#6E5649] py-10 text-center">
                No orders in this date range.
              </p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.dailyBreakdown}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F2EBE1" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => formatCurrency(v)} />
                    <Bar dataKey="revenue" fill="#C86D44" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="bg-white border border-[#E6DACB] rounded-2xl p-5">
            <h3 className="font-display font-bold text-base text-[#3E2A20] mb-3">
              Top Selling Products
            </h3>
            {report.topProducts.length === 0 ? (
              <p className="text-sm text-[#6E5649]">No product sales in range.</p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E6DACB] text-xs uppercase text-[#6E5649]">
                  <tr>
                    <th className="py-2">Product</th>
                    <th className="py-2 text-right">Qty Sold</th>
                    <th className="py-2 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EBE1]">
                  {report.topProducts.map((p) => (
                    <tr key={p._id}>
                      <td className="py-2.5 font-medium">{p._id}</td>
                      <td className="py-2.5 text-right">{p.quantity}</td>
                      <td className="py-2.5 text-right font-semibold">
                        {formatCurrency(p.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
