import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, Sparkles, Utensils } from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import ProductCard from '../components/ProductCard';

export default function ProductsPage() {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [sort, setSort] = useState(searchParams.get('sort') || 'featured');

  useEffect(() => {
    let active = true;
    setLoading(true);

    const timer = setTimeout(() => {
      api
        .get('/products', {
          params: { search, category, sort },
        })
        .then(({ data }) => {
          if (!active) return;
          setProducts(data.products || []);
          setCategories(data.categories || []);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, category, sort]);

  const handleCategoryChange = (cat) => {
    setCategory(cat);
    const next = new URLSearchParams(searchParams);
    if (cat === 'All') next.delete('category');
    else next.set('category', cat);
    setSearchParams(next, { replace: true });
  };

  const featuredProducts =
    category === 'All' && !search.trim()
      ? products.filter((p) => p.featured).slice(0, 3)
      : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#C86D44]">
            {t('prod.freshMenu')}
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#3E2A20] mt-1">
            {t('prod.allDishes')}
          </h1>
          <p className="text-sm text-[#6E5649] mt-1">
            {t('prod.subtitle')}
          </p>
        </div>

        {/* Search & Sort Controls */}
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-[#6E5649] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('prod.searchPlaceholder')}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#E6DACB] text-sm focus:outline-none focus:border-[#C86D44]"
            />
          </div>

          <div className="relative flex items-center">
            <SlidersHorizontal className="w-4 h-4 text-[#6E5649] absolute left-3.5 pointer-events-none" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="pl-10 pr-8 py-2.5 rounded-xl bg-white border border-[#E6DACB] text-sm font-medium text-[#3E2A20] focus:outline-none focus:border-[#C86D44]"
            >
              <option value="featured">{t('prod.sortFeatured')}</option>
              <option value="popular">{t('prod.sortPopular')}</option>
              <option value="price_asc">{t('prod.sortPriceAsc')}</option>
              <option value="price_desc">{t('prod.sortPriceDesc')}</option>
              <option value="newest">{t('prod.sortNewest')}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {['All', ...categories].map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategoryChange(cat)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#3E2A20] text-white'
                  : 'bg-white border border-[#E6DACB] text-[#5C4033] hover:bg-[#F2EBE1]'
              }`}
            >
              {cat === 'All' ? t('prod.all') : cat}
            </button>
          );
        })}
      </div>

      {/* Featured Strip */}
      {featuredProducts.length > 0 && (
        <div className="bg-[#F2EBE1]/70 border border-[#E6DACB] rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#3E2A20]">
            <Sparkles className="w-4 h-4 text-[#C86D44]" />
            <h2 className="font-display text-lg font-bold">{t('prod.highlights')}</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {featuredProducts.map((p) => (
              <ProductCard key={`feat-${p._id}`} product={p} />
            ))}
          </div>
        </div>
      )}

      {/* Main Product Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-80 rounded-2xl bg-[#F2EBE1] animate-pulse border border-[#E6DACB]"
            />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white border border-[#E6DACB] rounded-3xl p-12 text-center space-y-3">
          <Utensils className="w-10 h-10 text-[#C86D44] mx-auto opacity-80" />
          <h3 className="font-display text-xl font-semibold text-[#3E2A20]">
            {t('prod.noMatches')}
          </h3>
          <p className="text-sm text-[#6E5649]">
            {t('prod.noMatchesSub')}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              handleCategoryChange('All');
            }}
            className="px-4 py-2 rounded-xl bg-[#C86D44] text-white text-sm font-semibold cursor-pointer"
          >
            {t('prod.resetFilters')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
