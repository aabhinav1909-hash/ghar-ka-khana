import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BellRing,
  CalendarClock,
  Check,
  CheckCircle2,
  ChefHat,
  CreditCard,
  Home,
  IndianRupee,
  PackageCheck,
  ShoppingBag,
  Truck,
  X,
} from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';
import { formatCurrency, formatDateShort } from '../utils/formatters';

const PIE_COLORS = ['#C86D44', '#5E7A61', '#D99B26', '#6E5649'];

export default function AdminOverviewPage() {
  const { t } = useLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    try {
      const res = await api.get('/dashboard/overview');
      setData(res.data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleQuickAction = async (orderId, orderStatus) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { orderStatus });
      toast.success(`Order ${orderId} marked as ${orderStatus}`);
      loadOverview();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-56 rounded-lg bg-[#E6DACB] animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-[#F2EBE1] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const { stats, charts, recentUnconfirmed } = data;

  const statCards = [
    {
      label: "Today's Orders",
      value: stats.todaysOrders,
      icon: ShoppingBag,
      tone: 'bg-white border-[#E6DACB]',
    },
    {
      label: 'Awaiting Confirmation',
      value: stats.awaitingConfirmation,
      icon: BellRing,
      tone:
        stats.awaitingConfirmation > 0
          ? 'bg-amber-50 border-amber-300'
          : 'bg-white border-[#E6DACB]',
    },
    {
      label: 'Being Prepared',
      value: stats.preparing,
      icon: ChefHat,
      tone: 'bg-white border-[#E6DACB]',
    },
    {
      label: 'Ready Now',
      value: stats.ready,
      icon: PackageCheck,
      tone: 'bg-white border-[#E6DACB]',
    },
    {
      label: "Today's Deliveries",
      value: stats.todaysDeliveries,
      icon: Truck,
      tone: 'bg-white border-[#E6DACB]',
      link: '/admin/deliveries',
    },
    {
      label: "Today's Pickups",
      value: stats.todaysPickups,
      icon: Home,
      tone: 'bg-white border-[#E6DACB]',
      link: '/admin/pickups',
    },
    {
      label: 'Completed Orders',
      value: stats.completedOrders,
      icon: CheckCircle2,
      tone: 'bg-[#EBF2EC]/70 border-[#C5DEC8]',
    },
    {
      label: "Today's Revenue",
      value: formatCurrency(stats.todaysRevenue),
      icon: IndianRupee,
      tone: 'bg-white border-[#E6DACB]',
    },
    {
      label: 'Pending Payments',
      value: `${stats.pendingPaymentsCount} (${formatCurrency(stats.pendingPaymentsAmount)})`,
      icon: CreditCard,
      tone: 'bg-rose-50/60 border-rose-200',
      link: '/admin/payments',
    },
    {
      label: 'Upcoming Advance Orders',
      value: stats.upcomingAdvanceOrders,
      icon: CalendarClock,
      tone: 'bg-white border-[#E6DACB]',
      link: '/admin/planner',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3E2A20]">
            {t('admin.overviewTitle')}
          </h1>
          <p className="text-sm text-[#6E5649] mt-0.5">
            {t('admin.overviewSub')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/admin/planner"
            className="px-4 py-2 rounded-xl bg-[#C86D44] hover:bg-[#A95430] text-white text-xs sm:text-sm font-semibold"
          >
            {t('admin.openPlanner')}
          </Link>
          <Link
            to="/admin/deliveries"
            className="px-4 py-2 rounded-xl bg-[#3E2A20] text-white text-xs sm:text-sm font-semibold"
          >
            {t('admin.todaysDeliveriesBtn')}
          </Link>
        </div>
      </div>

      {/* Unconfirmed New Orders Notification Panel */}
      {recentUnconfirmed.length > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-amber-950 font-semibold text-sm">
              <BellRing className="w-5 h-5 text-amber-700 animate-bounce" />
              <span>
                {stats.awaitingConfirmation} New Order(s) Awaiting Your Confirmation
              </span>
            </div>
            <Link
              to="/admin/orders?orderStatus=Placed"
              className="text-xs font-bold text-[#C86D44] hover:underline"
            >
              View All →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {recentUnconfirmed.slice(0, 4).map((ord) => (
              <div
                key={ord._id}
                className="bg-white border border-amber-200 rounded-xl p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#3E2A20] truncate">
                    {ord.customerInfo?.name} •{' '}
                    <span className="font-mono text-xs">{ord.orderId}</span>
                  </p>
                  <p className="text-xs text-[#6E5649] truncate">
                    {formatDateShort(ord.scheduledDate)} ({ord.timeSlot}) •{' '}
                    {formatCurrency(ord.totalAmount)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleQuickAction(ord.orderId, 'Confirmed')}
                    className="p-2 rounded-lg bg-[#EBF2EC] text-[#355E3B] hover:bg-[#d7e8da] cursor-pointer"
                    title="Accept / Confirm Order"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickAction(ord.orderId, 'Rejected')}
                    className="p-2 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
                    title="Reject Order"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          const inner = (
            <div
              className={`rounded-2xl border p-4 h-full flex flex-col justify-between gap-2 shadow-2xs transition-shadow hover:shadow-sm ${card.tone}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#6E5649]">{card.label}</span>
                <Icon className="w-4 h-4 text-[#C86D44] shrink-0" />
              </div>
              <p className="text-xl font-bold text-[#3E2A20]">{card.value}</p>
            </div>
          );
          return card.link ? (
            <Link key={card.label} to={card.link} className="block">
              {inner}
            </Link>
          ) : (
            <div key={card.label}>{inner}</div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Orders */}
        <div className="bg-white border border-[#E6DACB] rounded-2xl p-5 shadow-2xs">
          <h3 className="font-display font-bold text-base text-[#3E2A20] mb-4">
            Daily Orders (Last 14 Days)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.dailySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F2EBE1" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6E5649' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6E5649' }} />
                <Tooltip />
                <Bar dataKey="orders" fill="#C86D44" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Daily Revenue */}
        <div className="bg-white border border-[#E6DACB] rounded-2xl p-5 shadow-2xs">
          <h3 className="font-display font-bold text-base text-[#3E2A20] mb-4">
            Daily Revenue (₹)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.dailySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F2EBE1" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6E5649' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6E5649' }} />
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#5E7A61"
                  fill="#EBF2EC"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Best Selling Products */}
        <div className="bg-white border border-[#E6DACB] rounded-2xl p-5 shadow-2xs">
          <h3 className="font-display font-bold text-base text-[#3E2A20] mb-4">
            Best-Selling Dishes (Units Sold)
          </h3>
          {charts.bestSellingProducts.length === 0 ? (
            <p className="text-sm text-[#6E5649] py-16 text-center">No sales data yet.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.bestSellingProducts} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#F2EBE1" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={140}
                    tick={{ fontSize: 11, fill: '#3E2A20' }}
                  />
                  <Tooltip />
                  <Bar dataKey="quantity" fill="#3E2A20" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Payment Method Distribution */}
        <div className="bg-white border border-[#E6DACB] rounded-2xl p-5 shadow-2xs">
          <h3 className="font-display font-bold text-base text-[#3E2A20] mb-4">
            Payment Method Distribution
          </h3>
          {charts.paymentDistribution.length === 0 ? (
            <p className="text-sm text-[#6E5649] py-16 text-center">No payment data yet.</p>
          ) : (
            <div className="h-64 flex flex-col sm:flex-row items-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.paymentDistribution}
                    dataKey="count"
                    nameKey="method"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ method, count }) => `${method} (${count})`}
                  >
                    {charts.paymentDistribution.map((_entry, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Quick Recent Status Legend */}
      {recentUnconfirmed.length === 0 && (
        <div className="bg-white border border-[#E6DACB] rounded-2xl p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <OrderStatusBadge status="Confirmed" />
            <PaymentStatusBadge status="Paid" />
            <span className="text-sm text-[#5C4033]">
              All incoming orders have been reviewed!
            </span>
          </div>
          <Link
            to="/admin/orders"
            className="text-sm font-semibold text-[#C86D44] hover:underline"
          >
            Manage All Orders →
          </Link>
        </div>
      )}
    </div>
  );
}
