import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  ChefHat,
  Lock,
  Menu,
  MessageCircle,
  PackageSearch,
  Phone,
  ShoppingBag,
  Sparkles,
  X,
  AlertTriangle,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { useLanguage } from '../context/LanguageContext';
import LanguageToggle from '../components/LanguageToggle';
import { buildWhatsAppUrl, buildTelUrl } from '../utils/formatters';
import { resolveImageUrl } from '../services/api';

export default function CustomerLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { itemCount } = useCart();
  const { settings } = useSettings();
  const { t } = useLanguage();

  const businessName = settings?.businessName || 'Ghar Ka Khana';
  const whatsappUrl = buildWhatsAppUrl(
    settings?.whatsappNumber || settings?.phone,
    `Hi ${businessName}, I have a question about ordering homemade food.`
  );

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-[#C86D44] font-semibold' : 'text-[#5C4033] hover:text-[#C86D44]'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#3E2A20]">
      {/* Announcement Banner */}
      {settings?.announcement && (
        <div className="bg-[#3E2A20] text-[#FAF7F2] text-xs sm:text-sm py-2 px-4 text-center">
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-[#F2B880] shrink-0" />
            <span>{settings.announcement}</span>
          </div>
        </div>
      )}

      {/* Business Temporarily Closed Banner */}
      {settings && settings.acceptingOrders === false && (
        <div className="bg-amber-100 border-b border-amber-200 text-amber-950 text-xs sm:text-sm py-2.5 px-4 text-center">
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 font-medium">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>{settings.closureMessage || 'Currently paused for new orders.'}</span>
          </div>
        </div>
      )}

      {/* Navbar */}
      <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E6DACB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            {settings?.logoUrl ? (
              <img
                src={resolveImageUrl(settings.logoUrl)}
                alt={businessName}
                className="w-9 h-9 rounded-xl object-cover border border-[#E6DACB]"
              />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-[#C86D44] text-white flex items-center justify-center shadow-xs shrink-0">
                <ChefHat className="w-5 h-5" />
              </div>
            )}
            <div className="truncate">
              <span className="font-display font-bold text-lg sm:text-xl text-[#3E2A20] block leading-tight truncate">
                {businessName}
              </span>
              <span className="text-[11px] text-[#6E5649] hidden sm:block truncate">
                {settings?.apartmentName || t('nav.apartmentKitchen')}
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7">
            <NavLink to="/" end className={navLinkClass}>
              {t('nav.home')}
            </NavLink>
            <NavLink to="/products" className={navLinkClass}>
              {t('nav.menu')}
            </NavLink>
            <NavLink to="/track" className={navLinkClass}>
              {t('nav.track')}
            </NavLink>
            <NavLink to="/admin/login" className={navLinkClass}>
              <span className="inline-flex items-center gap-1">
                <Lock className="w-3.5 h-3.5 text-[#C86D44]" />
                {t('nav.ownerLogin')}
              </span>
            </NavLink>
          </nav>

          <div className="flex items-center gap-2">
            <LanguageToggle compact />
            {whatsappUrl !== '#' && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#EBF2EC] text-[#355E3B] hover:bg-[#dce9de] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                {t('nav.whatsapp')}
              </a>
            )}

            <Link
              to="/cart"
              className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#3E2A20] hover:bg-[#5C4033] text-[#FAF7F2] text-sm font-semibold transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">{t('nav.basket')}</span>
              {itemCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#C86D44] text-white text-[11px] font-bold leading-none">
                  {itemCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="md:hidden p-2 rounded-xl border border-[#E6DACB] text-[#3E2A20]"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-[#E6DACB] bg-[#FAF7F2] px-4 py-4 space-y-3">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="block py-1.5 text-sm font-medium text-[#3E2A20]"
            >
              {t('nav.home')}
            </Link>
            <Link
              to="/products"
              onClick={() => setMobileOpen(false)}
              className="block py-1.5 text-sm font-medium text-[#3E2A20]"
            >
              {t('nav.menu')}
            </Link>
            <Link
              to="/track"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 py-1.5 text-sm font-medium text-[#3E2A20]"
            >
              <PackageSearch className="w-4 h-4" />
              {t('nav.track')}
            </Link>
            <Link
              to="/admin/login"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 py-1.5 text-sm font-semibold text-[#C86D44]"
            >
              <Lock className="w-4 h-4" />
              {t('nav.ownerLogin')}
            </Link>
            {whatsappUrl !== '#' && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 py-1.5 text-sm font-semibold text-[#355E3B]"
              >
                <MessageCircle className="w-4 h-4" />
                {t('nav.chatWhatsapp')}
              </a>
            )}
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-[#3E2A20] text-[#F2EBE1] mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <ChefHat className="w-5 h-5 text-[#F2B880]" />
              <span className="font-display text-xl font-bold text-white">
                {businessName}
              </span>
            </div>
            <p className="text-sm text-[#E6DACB] leading-relaxed">
              {settings?.description ||
                'Freshly made in small batches in our home kitchen for our apartment neighbors.'}
            </p>
          </div>

          <div className="space-y-2 text-sm">
            <h4 className="font-display font-semibold text-white text-base mb-2">
              {t('nav.quickLinks')}
            </h4>
            <div>
              <Link to="/products" className="text-[#E6DACB] hover:text-white">
                {t('nav.browseMenu')}
              </Link>
            </div>
            <div>
              <Link to="/cart" className="text-[#E6DACB] hover:text-white">
                {t('nav.yourBasket')}
              </Link>
            </div>
            <div>
              <Link to="/track" className="text-[#E6DACB] hover:text-white">
                {t('nav.trackYourOrder')}
              </Link>
            </div>
            <div className="pt-2">
              <Link
                to="/admin/login"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#C86D44] hover:bg-[#A95430] text-white text-xs font-semibold transition-colors shadow-xs"
              >
                <Lock className="w-3.5 h-3.5" />
                {t('nav.ownerLogin')}
              </Link>
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <h4 className="font-display font-semibold text-white text-base mb-2">
              {t('nav.communityHours')}
            </h4>
            <p className="text-[#E6DACB]">{settings?.address || t('nav.apartmentKitchen')}</p>
            <p className="text-[#E6DACB]">{settings?.businessHours || '8:30 AM – 8:30 PM'}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              {settings?.phone && (
                <a
                  href={buildTelUrl(settings.phone)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                >
                  <Phone className="w-3.5 h-3.5" />
                  {settings.phone}
                </a>
              )}
              {whatsappUrl !== '#' && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#5E7A61] hover:bg-[#4c654f] text-white"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  {t('nav.whatsappUs')}
                </a>
              )}
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-[#E6DACB]/75 px-4">
          © {new Date().getFullYear()} {businessName} • {t('nav.footerTag')}
        </div>
      </footer>
    </div>
  );
}
