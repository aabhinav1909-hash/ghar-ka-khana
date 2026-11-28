import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Archive,
  Edit2,
  Plus,
  Search,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import api, { resolveImageUrl } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { FALLBACK_FOOD_IMG, formatCurrency } from '../utils/formatters';

const EMPTY_FORM = {
  name: '',
  shortDescription: '',
  description: '',
  price: '',
  unit: 'pack',
  category: 'Snacks & Savories',
  featured: false,
  isAvailable: true,
  isSoldOut: false,
  orderingEnabled: true,
  preparationTime: 'Freshly prepared on order',
  advanceOrderRequired: false,
  advanceOrderDays: 1,
  cutoffTime: '',
  minOrderQty: 1,
  dailyQuantityLimit: 0,
  ingredients: '',
  unavailableDatesText: '',
  images: [],
  imageUrlInput: '',
};

export default function AdminProductsPage() {
  const { t } = useLanguage();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/products', { params: { search } });
      setProducts(data.products || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const t = setTimeout(loadProducts, 180);
    return () => clearTimeout(t);
  }, [loadProducts]);

  const openNewModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (p) => {
    setEditingId(p._id);
    setForm({
      name: p.name || '',
      shortDescription: p.shortDescription || '',
      description: p.description || '',
      price: p.price ?? '',
      unit: p.unit || 'pack',
      category: p.category || 'Snacks & Savories',
      featured: Boolean(p.featured),
      isAvailable: Boolean(p.isAvailable),
      isSoldOut: Boolean(p.isSoldOut),
      orderingEnabled: Boolean(p.orderingEnabled),
      preparationTime: p.preparationTime || '',
      advanceOrderRequired: Boolean(p.advanceOrderRequired),
      advanceOrderDays: p.advanceOrderDays || 1,
      cutoffTime: p.cutoffTime || '',
      minOrderQty: p.minOrderQty || 1,
      dailyQuantityLimit: p.dailyQuantityLimit || 0,
      ingredients: p.ingredients || '',
      unavailableDatesText: (p.unavailableDates || []).join(', '),
      images: p.images || [],
      imageUrlInput: '',
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const fd = new FormData();
    files.forEach((f) => fd.append('images', f));
    setUploading(true);
    try {
      const { data } = await api.post('/products/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...(data.images || [])],
      }));
      toast.success('Images uploaded!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const addImageUrl = () => {
    const url = form.imageUrlInput.trim();
    if (!url) return;
    setForm((prev) => ({
      ...prev,
      images: [...prev.images, { url, publicId: '' }],
      imageUrlInput: '',
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const unavailableDates = form.unavailableDatesText
      .split(',')
      .map((s) => s.trim())
      .filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s));

    const payload = {
      name: form.name,
      shortDescription: form.shortDescription,
      description: form.description,
      price: Number(form.price),
      unit: form.unit,
      category: form.category,
      featured: form.featured,
      isAvailable: form.isAvailable,
      isSoldOut: form.isSoldOut,
      orderingEnabled: form.orderingEnabled,
      preparationTime: form.preparationTime,
      advanceOrderRequired: form.advanceOrderRequired,
      advanceOrderDays: form.advanceOrderRequired
        ? Math.max(1, Number(form.advanceOrderDays || 1))
        : 0,
      cutoffTime: form.cutoffTime,
      minOrderQty: Number(form.minOrderQty || 1),
      dailyQuantityLimit: Number(form.dailyQuantityLimit || 0),
      ingredients: form.ingredients,
      unavailableDates,
      images: form.images,
    };

    try {
      if (editingId) {
        await api.put(`/products/${editingId}`, payload);
        toast.success('Product updated!');
      } else {
        await api.post('/products', payload);
        toast.success('Product added to menu!');
      }
      setModalOpen(false);
      loadProducts();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleQuickFlag = async (p, field) => {
    try {
      await api.patch(`/products/${p._id}/availability`, {
        [field]: !p[field],
      });
      toast.success('Updated product');
      loadProducts();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const archiveProduct = async (p) => {
    if (!window.confirm(`Archive "${p.name}" from the storefront?`)) return;
    try {
      await api.delete(`/products/${p._id}`);
      toast.success('Product archived');
      loadProducts();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3E2A20]">
            {t('admin.productsTitle')}
          </h1>
          <p className="text-sm text-[#6E5649]">
            Manage dishes, pricing, advance-order days, and daily batch limits.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C86D44] hover:bg-[#A95430] text-white text-sm font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add New Product
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-[#6E5649] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products by name or category..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#E6DACB] text-sm"
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-[#F2EBE1] animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white border border-[#E6DACB] rounded-2xl p-10 text-center text-sm text-[#6E5649]">
          No products found. Click &ldquo;Add New Product&rdquo; to get started.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {products.map((p) => (
            <div
              key={p._id}
              className="bg-white border border-[#E6DACB] rounded-2xl p-4 flex flex-col gap-3 shadow-2xs"
            >
              <div className="flex gap-3">
                <img
                  src={resolveImageUrl(p.images?.[0]?.url) || FALLBACK_FOOD_IMG}
                  alt={p.name}
                  onError={(e) => {
                    e.currentTarget.src = FALLBACK_FOOD_IMG;
                  }}
                  className="w-20 h-20 rounded-xl object-cover bg-[#F2EBE1] shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-semibold text-[#C86D44]">
                    {p.category}
                  </span>
                  <h3 className="font-display font-bold text-[#3E2A20] truncate">
                    {p.name}
                  </h3>
                  <p className="text-sm font-bold text-[#3E2A20]">
                    {formatCurrency(p.price)}{' '}
                    <span className="text-xs font-normal text-[#6E5649]">
                      / {p.unit}
                    </span>
                  </p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {p.advanceOrderRequired && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-900">
                        {p.advanceOrderDays}d Advance
                      </span>
                    )}
                    {p.dailyQuantityLimit > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F2EBE1] text-[#5C4033]">
                        Limit {p.dailyQuantityLimit}/day
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#F2EBE1]">
                <button
                  type="button"
                  onClick={() => toggleQuickFlag(p, 'isAvailable')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    p.isAvailable
                      ? 'bg-[#EBF2EC] text-[#355E3B]'
                      : 'bg-stone-200 text-stone-700'
                  }`}
                >
                  {p.isAvailable ? 'Available' : 'Hidden'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleQuickFlag(p, 'isSoldOut')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    p.isSoldOut
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-[#FAF7F2] text-[#6E5649] border border-[#E6DACB]'
                  }`}
                >
                  {p.isSoldOut ? 'Sold Out' : 'In Stock'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleQuickFlag(p, 'featured')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer inline-flex items-center gap-1 ${
                    p.featured
                      ? 'bg-[#3E2A20] text-white'
                      : 'bg-[#FAF7F2] text-[#6E5649] border border-[#E6DACB]'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  Featured
                </button>

                <div className="flex-1" />

                <button
                  type="button"
                  onClick={() => openEditModal(p)}
                  className="p-1.5 rounded-lg hover:bg-[#F2EBE1] text-[#3E2A20] cursor-pointer"
                  title="Edit"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => archiveProduct(p)}
                  className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer"
                  title="Archive"
                >
                  <Archive className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#F2EBE1] pb-3">
              <h2 className="font-display text-xl font-bold text-[#3E2A20]">
                {editingId ? 'Edit Product' : 'Add Homemade Product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#F2EBE1] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                    Product Name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                    Category *
                  </label>
                  <input
                    required
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="e.g. Bakery & Brownies"
                    className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                    Price (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                    Unit (e.g. box of 6, 500g, plate)
                  </label>
                  <input
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Short Description
                </label>
                <input
                  value={form.shortDescription}
                  onChange={(e) =>
                    setForm({ ...form, shortDescription: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Full Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Ingredients / Dietary Info
                </label>
                <input
                  value={form.ingredients}
                  onChange={(e) =>
                    setForm({ ...form, ingredients: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
                />
              </div>

              {/* Images */}
              <div className="bg-[#FAF7F2] rounded-2xl p-3.5 border border-[#E6DACB] space-y-2.5">
                <label className="block text-xs font-semibold text-[#5C4033]">
                  Product Photos
                </label>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-dashed border-[#C86D44] text-xs font-semibold text-[#C86D44] cursor-pointer">
                    <Upload className="w-4 h-4" />
                    {uploading ? 'Uploading...' : 'Upload Photo(s)'}
                    <input
                      type="file"
                      multiple
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                  <div className="flex flex-1 gap-1.5 min-w-[200px]">
                    <input
                      value={form.imageUrlInput}
                      onChange={(e) =>
                        setForm({ ...form, imageUrlInput: e.target.value })
                      }
                      placeholder="Or paste image URL..."
                      className="flex-1 px-3 py-1.5 rounded-xl border border-[#E6DACB] bg-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={addImageUrl}
                      className="px-3 py-1.5 rounded-xl bg-[#3E2A20] text-white text-xs font-semibold cursor-pointer"
                    >
                      Add URL
                    </button>
                  </div>
                </div>
                {form.images.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {form.images.map((img, i) => (
                      <div key={i} className="relative w-16 h-16">
                        <img
                          src={resolveImageUrl(img.url)}
                          alt=""
                          className="w-full h-full object-cover rounded-lg border border-[#E6DACB]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              images: prev.images.filter((_, idx) => idx !== i),
                            }))
                          }
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] flex items-center justify-center cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Advance Order & Limits */}
              <div className="bg-amber-50/70 rounded-2xl p-3.5 border border-amber-200 space-y-3">
                <label className="inline-flex items-center gap-2 font-semibold text-[#3E2A20] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.advanceOrderRequired}
                    onChange={(e) =>
                      setForm({ ...form, advanceOrderRequired: e.target.checked })
                    }
                    className="accent-[#C86D44]"
                  />
                  Requires Advance Order
                </label>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {form.advanceOrderRequired && (
                    <div>
                      <label className="block text-[11px] font-semibold text-[#5C4033] mb-1">
                        Advance Days
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="30"
                        value={form.advanceOrderDays}
                        onChange={(e) =>
                          setForm({ ...form, advanceOrderDays: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#E6DACB] bg-white"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-[11px] font-semibold text-[#5C4033] mb-1">
                      Cutoff Time (HH:MM)
                    </label>
                    <input
                      type="time"
                      value={form.cutoffTime}
                      onChange={(e) =>
                        setForm({ ...form, cutoffTime: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E6DACB] bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#5C4033] mb-1">
                      Min Order Qty
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={form.minOrderQty}
                      onChange={(e) =>
                        setForm({ ...form, minOrderQty: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E6DACB] bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#5C4033] mb-1">
                      Max Qty/Day (0=∞)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form.dailyQuantityLimit}
                      onChange={(e) =>
                        setForm({ ...form, dailyQuantityLimit: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E6DACB] bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#5C4033] mb-1">
                      Preparation Time Text
                    </label>
                    <input
                      value={form.preparationTime}
                      onChange={(e) =>
                        setForm({ ...form, preparationTime: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E6DACB] bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#5C4033] mb-1">
                      Unavailable Dates (YYYY-MM-DD, comma-separated)
                    </label>
                    <input
                      value={form.unavailableDatesText}
                      onChange={(e) =>
                        setForm({ ...form, unavailableDatesText: e.target.value })
                      }
                      placeholder="2026-12-25, 2026-12-31"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E6DACB] bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Toggles */}
              <div className="flex flex-wrap gap-4 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={form.isAvailable}
                    onChange={(e) =>
                      setForm({ ...form, isAvailable: e.target.checked })
                    }
                    className="accent-[#C86D44]"
                  />
                  Available
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={form.orderingEnabled}
                    onChange={(e) =>
                      setForm({ ...form, orderingEnabled: e.target.checked })
                    }
                    className="accent-[#C86D44]"
                  />
                  Ordering Enabled
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={form.isSoldOut}
                    onChange={(e) =>
                      setForm({ ...form, isSoldOut: e.target.checked })
                    }
                    className="accent-[#C86D44]"
                  />
                  Mark Sold Out
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) =>
                      setForm({ ...form, featured: e.target.checked })
                    }
                    className="accent-[#C86D44]"
                  />
                  Featured
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#F2EBE1]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E6DACB] text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#C86D44] text-white text-xs font-semibold cursor-pointer"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
