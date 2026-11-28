import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  ChefHat,
  Clock,
  HeartHandshake,
  Home,
  MapPin,
  MessageCircle,
  Phone,
  Sparkles,
} from 'lucide-react';
import api from '../services/api';
import { useSettings } from '../context/SettingsContext';
import ProductCard from '../components/ProductCard';
import { buildTelUrl, buildWhatsAppUrl } from '../utils/formatters';

export default function HomePage() {
  const { settings } = useSettings();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/products')
      .then(({ data }) => {
        if (!active) return;
        setProducts(data.products || []);
        setCategories(data.categories || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const featuredProducts = products.filter((p) => p.featured).slice(0, 4);
  const popularProducts = [...products]
    .sort((a, b) => (b.popularityScore || 0) - (a.popularityScore || 0))
    .slice(0, 4);

  const businessName = settings?.businessName || 'Ghar Ka Khana';
  const whatsappUrl = buildWhatsAppUrl(
    settings?.whatsappNumber || settings?.phone,
    `Hello ${businessName}! I would like to inquire about today's homemade menu.`
  );

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#F2EBE1] via-[#FAF7F2] to-[#F5E6D8] border-b border-[#E6DACB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E6DACB] text-xs font-semibold text-[#5C4033] shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-[#C86D44]" />
              Homemade in Small Batches • For {settings?.apartmentName || 'Our Apartment Community'}
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-bold text-[#3E2A20] leading-[1.12] tracking-tight">
              {businessName}: Freshly Cooked With A Mother&apos;s Care
            </h1>

            <p className="text-base sm:text-lg text-[#5C4033] max-w-2xl leading-relaxed">
              {settings?.tagline ||
                'Warm, wholesome homemade food crafted in small batches for our apartment family.'}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#C86D44] hover:bg-[#A95430] text-white font-semibold text-sm sm:text-base shadow-sm transition-colors"
              >
                Order Now
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/track"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-white hover:bg-[#F2EBE1] text-[#3E2A20] border border-[#E6DACB] font-semibold text-sm sm:text-base transition-colors"
              >
                Track Your Order
              </Link>
              {whatsappUrl !== '#' && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-[#EBF2EC] hover:bg-[#dbe8dd] text-[#355E3B] font-semibold text-sm sm:text-base transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Kitchen
                </a>
              )}
            </div>

            <div className="flex flex-wrap gap-6 pt-3 text-xs sm:text-sm text-[#6E5649]">
              <span className="inline-flex items-center gap-1.5">
                <Home className="w-4 h-4 text-[#C86D44]" />
                Personally delivered by us
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#C86D44]" />
                {settings?.businessHours || '8:30 AM – 8:30 PM'}
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white rounded-3xl p-4 sm:p-5 border border-[#E6DACB] shadow-md space-y-4">
              <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#F2EBE1]">
                <img
                  src="https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=900&q=80"
                  alt="Homemade kitchen preparation"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex items-start gap-3 px-1">
                <div className="w-10 h-10 rounded-xl bg-[#F2EBE1] text-[#C86D44] flex items-center justify-center shrink-0">
                  <ChefHat className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-semibold text-[#3E2A20]">
                    100% Home Kitchen • Zero Preservatives
                  </h3>
                  <p className="text-xs sm:text-sm text-[#6E5649] mt-0.5">
                    Every box is prepared fresh to order in small batches and brought straight to your doorstep or ready for neighborly pickup.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3E2A20]">
                Browse by Category
              </h2>
              <p className="text-sm text-[#6E5649] mt-1">
                Homemade treats, everyday tiffins, and festive sweets.
              </p>
            </div>
            <Link
              to="/products"
              className="text-sm font-semibold text-[#C86D44] hover:underline shrink-0"
            >
              View Full Menu →
            </Link>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {categories.map((cat) => (
              <Link
                key={cat}
                to={`/products?category=${encodeURIComponent(cat)}`}
                className="px-4 py-2.5 rounded-2xl bg-white border border-[#E6DACB] hover:border-[#C86D44] hover:bg-[#F2EBE1]/60 text-sm font-medium text-[#3E2A20] transition-colors shadow-2xs"
              >
                {cat}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#C86D44]">
              Handpicked From Our Kitchen
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3E2A20] mt-1">
              Featured Specials
            </h2>
          </div>
          <Link
            to="/products"
            className="text-sm font-semibold text-[#C86D44] hover:underline"
          >
            See All →
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-80 rounded-2xl bg-[#F2EBE1] animate-pulse border border-[#E6DACB]"
              />
            ))}
          </div>
        ) : featuredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProducts.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-[#6E5649]">
            Check out our full menu on the Products page!
          </p>
        )}
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="bg-[#F2EBE1]/80 border border-[#E6DACB] rounded-3xl p-6 sm:p-10">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-[#C86D44]">
              Simple & Neighborly
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3E2A20] mt-1">
              How Ordering Works
            </h2>
            <p className="text-sm text-[#6E5649] mt-2">
              No complicated apps or delivery middlemen — just freshly cooked food from our flat to yours.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-[#E6DACB]">
              <div className="w-11 h-11 rounded-xl bg-[#C86D44]/10 text-[#C86D44] flex items-center justify-center mb-4">
                <CalendarClock className="w-6 h-6" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#3E2A20]">
                1. Pick Dishes & Date
              </h3>
              <p className="text-sm text-[#6E5649] mt-2 leading-relaxed">
                Browse today&apos;s fresh items or pre-order special bakes &amp; sweets 1–2 days in advance. No account creation needed!
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-[#E6DACB]">
              <div className="w-11 h-11 rounded-xl bg-[#C86D44]/10 text-[#C86D44] flex items-center justify-center mb-4">
                <ChefHat className="w-6 h-6" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#3E2A20]">
                2. Prepared in Small Batches
              </h3>
              <p className="text-sm text-[#6E5649] mt-2 leading-relaxed">
                Your order is cooked fresh just before your chosen time slot using home-grade ingredients and pure ghee/butter.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-[#E6DACB]">
              <div className="w-11 h-11 rounded-xl bg-[#C86D44]/10 text-[#C86D44] flex items-center justify-center mb-4">
                <HeartHandshake className="w-6 h-6" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#3E2A20]">
                3. Personal Delivery or Pickup
              </h3>
              <p className="text-sm text-[#6E5649] mt-2 leading-relaxed">
                We personally deliver to your flat within the apartment community, or you can pick up directly from our flat. Pay via UPI or Cash!
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Products */}
      {popularProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#C86D44]">
                Community Favorites
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3E2A20] mt-1">
                Popular With Neighbors
              </h2>
            </div>
            <Link
              to="/products?sort=popular"
              className="text-sm font-semibold text-[#C86D44] hover:underline"
            >
              Explore All →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {popularProducts.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Community Contact Card */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="bg-white border border-[#E6DACB] rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xs">
          <div className="space-y-2">
            <h3 className="font-display text-2xl font-bold text-[#3E2A20]">
              Have a Custom Request or Party Order?
            </h3>
            <p className="text-sm text-[#6E5649] max-w-xl">
              Serving residents of {settings?.allowedApartments?.join(' & ') || 'our apartment community'}. Reach out directly for festival boxes, kid-friendly tiffins, or dietary adjustments.
            </p>
            <div className="flex flex-wrap gap-4 pt-1 text-xs sm:text-sm text-[#5C4033]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#C86D44]" />
                {settings?.address || 'Apartment Home Kitchen'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#C86D44]" />
                {settings?.businessHours || '8:30 AM – 8:30 PM'}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            {settings?.phone && (
              <a
                href={buildTelUrl(settings.phone)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E6DACB] text-sm font-semibold text-[#3E2A20] hover:bg-[#F2EBE1]"
              >
                <Phone className="w-4 h-4 text-[#C86D44]" />
                Call Kitchen
              </a>
            )}
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5E7A61] hover:bg-[#4e6650] text-white text-sm font-semibold"
            >
              <MessageCircle className="w-4 h-4" />
              Message on WhatsApp
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
