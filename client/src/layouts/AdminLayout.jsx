import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  CalendarDays,
  ChefHat,
  ClipboardList,
  CreditCard,
  ExternalLink,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  Truck,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import api from '../services/api';

const NAV_ITEMS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag, badgeKey: 'newOrders' },
  { to: '/admin/deliveries', label: "Today's Deliveries", icon: Truck },
  { to: '/admin/pickups', label: 'Pickup Orders', icon: Home },
  { to: '/admin/planner', label: 'Preparation Planner', icon: UtensilsCrossed },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { to: '/admin/settings', label: 'Business Settings', icon: Settings },
];

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [newOrderCount, setNewOrderCount] = useState(0);
  const { admin, logout } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    const fetchBadge = async () => {
      try {
        const { data } = await api.get('/dashboard/overview');
        if (active) setNewOrderCount(data.stats?.newOrders || 0);
      } catch {
        // ignore transient errors
      }
    };
    fetchBadge();
    const timer = setInterval(fetchBadge, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const linkClass = ({ isActive }) =>
    `flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[#C86D44] text-white shadow-xs'
        : 'text-[#5C4033] hover:bg-[#F2EBE1] hover:text-[#3E2A20]'
    }`;

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-5 border-b border-[#E6DACB] flex items-center justify-between">
        <Link to="/admin" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#C86D44] text-white flex items-center justify-center">
            <ChefHat className="w-5 h-5" />
          </div>
          <div>
            <p className="font-display font-bold text-base text-[#3E2A20] leading-tight">
              {settings?.businessName || 'Ghar Ka Khana'}
            </p>
            <p className="text-[11px] text-[#6E5649]">Owner Kitchen Panel</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#6E5649]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={linkClass}
            >
              <span className="flex items-center gap-3">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.badgeKey === 'newOrders' && newOrderCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-200 text-amber-950">
                  {newOrderCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#E6DACB] space-y-2">
        <Link
          to="/"
          target="_blank"
          className="flex items-center justify-center gap-2 w-full px-3 py-2 rounded-xl border border-[#E6DACB] text-xs font-semibold text-[#3E2A20] hover:bg-[#F2EBE1]"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          View Storefront
        </Link>
        <div className="flex items-center justify-between px-2 py-1.5">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#3E2A20] truncate">
              {admin?.name || 'Owner'}
            </p>
            <p className="text-[11px] text-[#6E5649] truncate">{admin?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="p-2 rounded-lg text-rose-700 hover:bg-rose-50 cursor-pointer"
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-[#E6DACB] sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full shadow-xl z-10">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-[#E6DACB] px-4 h-14 flex items-center justify-between no-print">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="p-2 -ml-2 rounded-lg text-[#3E2A20]"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-display font-bold text-[#3E2A20] flex items-center gap-1.5">
            <ClipboardList className="w-4 h-4 text-[#C86D44]" />
            Kitchen Admin
          </span>
          <Link
            to="/admin/deliveries"
            className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-[#F2EBE1] text-[#3E2A20]"
          >
            Deliveries
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
