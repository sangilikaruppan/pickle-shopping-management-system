import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Edit2,
  ImagePlus,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatINR, resolveImageUrl } from '../../utils/format';

const STANDARD_WEIGHTS = ['100g', '250g', '500g', '1kg'];

const buildDefaultWeights = () =>
  STANDARD_WEIGHTS.map((w) => ({
    weight: w,
    price: w === '100g' ? 149 : w === '250g' ? 299 : w === '500g' ? 549 : 999,
    stock: 20,
    isAvailable: true,
  }));

export default function AdminProductsPage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [stockFilter, setStockFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');

  const [form, setForm] = useState({
    name: '',
    category: '',
    shortDescription: '',
    description: '',
    ingredients: '',
    spiceLevel: 'Traditional Spicy',
    shelfLife: '6 Months',
    images: [],
    weights: buildDefaultWeights(),
    isEnabled: true,
    isFeatured: false,
    isBestSeller: false,
    isOutOfStock: false,
    lowStockThreshold: 5,
  });

  const loadData = () => {
    setLoading(true);
    Promise.all([
      api.get('/products/admin/all', {
        params: {
          search: search.trim() || undefined,
          category: categoryFilter || undefined,
          stockStatus: stockFilter || undefined,
        },
      }),
      api.get('/categories/admin/all'),
    ])
      .then(([prodRes, catRes]) => {
        setProducts(prodRes.data.products || []);
        setCategories(catRes.data.categories || []);
      })
      .catch((err) => showToast(getErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryFilter, stockFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '',
      category: categories[0]?._id || '',
      shortDescription: '',
      description: '',
      ingredients: '',
      spiceLevel: 'Traditional Spicy',
      shelfLife: '6 Months',
      images: [],
      weights: buildDefaultWeights(),
      isEnabled: true,
      isFeatured: false,
      isBestSeller: false,
      isOutOfStock: false,
      lowStockThreshold: 5,
    });
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    // Merge existing weights with the 4 standard slots so owner can toggle any of 100g/250g/500g/1kg
    const existingMap = new Map((p.weights || []).map((w) => [w.weight, w]));
    const mergedWeights = STANDARD_WEIGHTS.map((w) => {
      const found = existingMap.get(w);
      return found
        ? {
            weight: found.weight,
            price: found.price,
            stock: found.stock,
            isAvailable: found.isAvailable !== false,
          }
        : { weight: w, price: 299, stock: 0, isAvailable: false };
    });

    setForm({
      name: p.name,
      category: p.category?._id || p.category || '',
      shortDescription: p.shortDescription || '',
      description: p.description || '',
      ingredients: (p.ingredients || []).join(', '),
      spiceLevel: p.spiceLevel || 'Traditional Spicy',
      shelfLife: p.shelfLife || '6 Months',
      images: p.images || [],
      weights: mergedWeights,
      isEnabled: p.isEnabled !== false,
      isFeatured: Boolean(p.isFeatured),
      isBestSeller: Boolean(p.isBestSeller),
      isOutOfStock: Boolean(p.isOutOfStock),
      lowStockThreshold: p.lowStockThreshold ?? 5,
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
      const { data } = await api.post('/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...(data.images || [])],
      }));
      showToast('Image(s) uploaded successfully');
    } catch (err) {
      showToast(getErrorMessage(err, 'Image upload failed'), 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    if (!imageUrlInput.trim()) return;
    setForm((prev) => ({
      ...prev,
      images: [...prev.images, { url: imageUrlInput.trim(), publicId: '' }],
    }));
    setImageUrlInput('');
  };

  const updateWeightField = (idx, field, value) => {
    setForm((prev) => {
      const next = [...prev.weights];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, weights: next };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const activeWeights = form.weights
      .filter((w) => w.isAvailable || Number(w.price) > 0)
      .filter((w) => w.isAvailable);

    if (activeWeights.length === 0) {
      showToast('Enable at least one weight option (e.g. 250g).', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        weights: form.weights.filter((w) => w.isAvailable),
      };

      if (editing) {
        await api.put(`/products/${editing._id}`, payload);
        showToast('Product updated');
      } else {
        await api.post('/products', payload);
        showToast('Product created');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const quickToggle = async (product, field) => {
    try {
      await api.put(`/products/${product._id}`, { [field]: !product[field] });
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}" permanently?`)) return;
    try {
      await api.delete(`/products/${product._id}`);
      showToast('Product deleted');
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-emerald-950">
            Products & Inventory
          </h1>
          <p className="text-sm text-emerald-800/75">
            Manage pickle varieties, weights (100g–1kg), prices, Cloudinary photos, and live stock.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl gold-gradient-bg text-emerald-950 font-bold text-sm shadow-gold"
        >
          <Plus className="w-4 h-4" />
          Add New Product
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 border border-parchment-200 shadow-sm flex flex-col md:flex-row gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadData();
          }}
          className="relative flex-1"
        >
          <Search className="w-4 h-4 text-emerald-700/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="w-full pl-10 pr-20 py-2.5 rounded-xl bg-parchment-50 border border-parchment-300 text-sm"
          />
          <button
            type="submit"
            className="absolute right-2 top-1/2 -translate-y-1/2 px-3 py-1 rounded-lg bg-emerald-900 text-gold-300 text-xs font-semibold"
          >
            Search
          </button>
        </form>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-parchment-300 bg-parchment-50 px-3 py-2.5 text-sm"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value)}
          className="rounded-xl border border-parchment-300 bg-parchment-50 px-3 py-2.5 text-sm"
        >
          <option value="">All Stock States</option>
          <option value="low">Low Stock Alerts</option>
          <option value="out">Out of Stock</option>
        </select>
      </div>

      {/* Product Table */}
      <div className="bg-white rounded-3xl border border-parchment-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-emerald-800">Loading inventory...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="bg-parchment-100/80 border-b border-parchment-200 text-xs uppercase text-emerald-800/80">
                  <th className="py-3.5 px-4">Product</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Weights & Stock</th>
                  <th className="py-3.5 px-4">Visibility</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-parchment-200">
                {products.map((p) => {
                  const hasLow = p.weights.some(
                    (w) => w.isAvailable !== false && w.stock > 0 && w.stock <= (p.lowStockThreshold ?? 5)
                  );
                  return (
                    <tr key={p._id} className="hover:bg-parchment-50/70">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={resolveImageUrl(p.images?.[0]?.url)}
                            alt={p.name}
                            className="w-12 h-12 rounded-xl object-cover border border-parchment-200 shrink-0"
                          />
                          <div>
                            <p className="font-bold text-emerald-950">{p.name}</p>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              {p.isOutOfStock && (
                                <span className="px-2 py-0.5 rounded-full bg-spice-500/15 text-spice-700 text-[10px] font-bold">
                                  Out of Stock
                                </span>
                              )}
                              {!p.isOutOfStock && hasLow && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gold-200 text-emerald-950 text-[10px] font-bold">
                                  <AlertTriangle className="w-3 h-3" /> Low Stock
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-xs font-medium text-emerald-900">
                        {p.category?.name || '—'}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1.5">
                          {(p.weights || []).map((w) => (
                            <span
                              key={w.weight}
                              className={`px-2 py-0.5 rounded-lg text-xs border ${
                                w.stock === 0
                                  ? 'bg-spice-500/10 border-spice-500/20 text-spice-700'
                                  : 'bg-parchment-50 border-parchment-300 text-emerald-950'
                              }`}
                            >
                              {w.weight}: {formatINR(w.price)} ({w.stock})
                            </span>
                          ))}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => quickToggle(p, 'isEnabled')}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                              p.isEnabled
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-parchment-200 text-emerald-800/70'
                            }`}
                          >
                            {p.isEnabled ? 'Enabled' : 'Disabled'}
                          </button>
                          <button
                            type="button"
                            onClick={() => quickToggle(p, 'isFeatured')}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 ${
                              p.isFeatured
                                ? 'bg-gold-200 text-emerald-950'
                                : 'bg-parchment-100 text-emerald-800/60'
                            }`}
                          >
                            <Star className="w-3 h-3" />
                            Featured
                          </button>
                          <button
                            type="button"
                            onClick={() => quickToggle(p, 'isOutOfStock')}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                              p.isOutOfStock
                                ? 'bg-spice-500/15 text-spice-700'
                                : 'bg-parchment-100 text-emerald-800/70'
                            }`}
                          >
                            {p.isOutOfStock ? 'Marked Out' : 'Mark Out'}
                          </button>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="p-2 rounded-lg text-emerald-900 hover:bg-parchment-100 inline-flex"
                          title="Edit product"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p)}
                          className="p-2 rounded-lg text-spice-600 hover:bg-spice-500/10 inline-flex ml-1"
                          title="Delete product"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {products.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-emerald-800/60">
                      No products found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-emerald-950/75 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-[2rem] max-w-3xl w-full p-6 sm:p-8 border border-gold-500/40 shadow-2xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-parchment-200">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-emerald-950">
                {editing ? `Edit: ${editing.name}` : 'Add New Pickle Product'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="p-1.5 text-emerald-800">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-emerald-900 mb-1">
                    Product Name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Kanyakumari Special Fish Pickle"
                    className="w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-emerald-900 mb-1">
                    Category *
                  </label>
                  <select
                    required
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2.5 text-sm"
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-emerald-900 mb-1">
                    Spice Level
                  </label>
                  <select
                    value={form.spiceLevel}
                    onChange={(e) => setForm({ ...form, spiceLevel: e.target.value })}
                    className="w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2.5 text-sm"
                  >
                    <option value="Mild">Mild</option>
                    <option value="Medium">Medium</option>
                    <option value="Traditional Spicy">Traditional Spicy</option>
                    <option value="Fiery">Fiery</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-emerald-900 mb-1">
                    Shelf Life
                  </label>
                  <input
                    value={form.shelfLife}
                    onChange={(e) => setForm({ ...form, shelfLife: e.target.value })}
                    placeholder="e.g. 6 Months"
                    className="w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-emerald-900 mb-1">
                  Short Summary (for cards)
                </label>
                <input
                  value={form.shortDescription}
                  onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
                  placeholder="Brief 1-line highlight..."
                  className="w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-emerald-900 mb-1">
                  Full Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-emerald-900 mb-1">
                  Ingredients (comma-separated) *
                </label>
                <input
                  required
                  value={form.ingredients}
                  onChange={(e) => setForm({ ...form, ingredients: e.target.value })}
                  placeholder="Boneless Fish, Cold-Pressed Gingelly Oil, Guntur Chilli, Garlic, Curry Leaves"
                  className="w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2.5 text-sm"
                />
              </div>

              {/* Images */}
              <div className="space-y-3 p-4 rounded-2xl bg-parchment-50 border border-parchment-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                    Product Images (Cloudinary Upload or URL)
                  </label>
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-900 text-gold-300 text-xs font-semibold cursor-pointer hover:bg-emerald-800">
                    <Upload className="w-3.5 h-3.5" />
                    {uploading ? 'Uploading...' : 'Upload Images'}
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageUpload}
                      className="hidden"
                      disabled={uploading}
                    />
                  </label>
                </div>

                <div className="flex gap-2">
                  <input
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="Or paste image URL (https://... or /images/seed/fish-pickle.jpg)"
                    className="flex-1 rounded-xl border border-parchment-300 bg-white px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="px-3 py-2 rounded-xl bg-parchment-200 text-emerald-950 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    Add URL
                  </button>
                </div>

                {form.images.length > 0 && (
                  <div className="flex flex-wrap gap-3 pt-1">
                    {form.images.map((img, idx) => (
                      <div key={`${img.url}-${idx}`} className="relative group">
                        <img
                          src={resolveImageUrl(img.url)}
                          alt="Preview"
                          className="w-20 h-20 rounded-xl object-cover border border-parchment-300"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              images: prev.images.filter((_, i) => i !== idx),
                            }))
                          }
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-spice-600 text-white flex items-center justify-center text-xs"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Weight & Price & Stock Matrix */}
              <div className="space-y-2.5 p-4 rounded-2xl bg-parchment-50 border border-parchment-200">
                <label className="block text-xs font-bold uppercase tracking-wider text-emerald-900">
                  Weight Options, Pricing (₹) & Stock Quantity
                </label>
                <div className="space-y-2">
                  {form.weights.map((w, idx) => (
                    <div
                      key={w.weight}
                      className="grid grid-cols-12 gap-2 items-center bg-white p-2.5 rounded-xl border border-parchment-200"
                    >
                      <label className="col-span-3 flex items-center gap-2 text-sm font-bold text-emerald-950">
                        <input
                          type="checkbox"
                          checked={w.isAvailable}
                          onChange={(e) => updateWeightField(idx, 'isAvailable', e.target.checked)}
                        />
                        {w.weight}
                      </label>
                      <div className="col-span-5">
                        <label className="text-[10px] uppercase text-emerald-800/70 block">
                          Price (₹)
                        </label>
                        <input
                          type="number"
                          min={1}
                          disabled={!w.isAvailable}
                          value={w.price}
                          onChange={(e) =>
                            updateWeightField(idx, 'price', Number(e.target.value))
                          }
                          className="w-full rounded-lg border border-parchment-300 px-2.5 py-1 text-sm disabled:opacity-40"
                        />
                      </div>
                      <div className="col-span-4">
                        <label className="text-[10px] uppercase text-emerald-800/70 block">
                          Stock Qty
                        </label>
                        <input
                          type="number"
                          min={0}
                          disabled={!w.isAvailable}
                          value={w.stock}
                          onChange={(e) =>
                            updateWeightField(idx, 'stock', Number(e.target.value))
                          }
                          className="w-full rounded-lg border border-parchment-300 px-2.5 py-1 text-sm disabled:opacity-40"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Toggles */}
              <div className="flex flex-wrap gap-5 text-sm font-medium text-emerald-900">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isEnabled}
                    onChange={(e) => setForm({ ...form, isEnabled: e.target.checked })}
                  />
                  Product Enabled
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                  />
                  Featured
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isBestSeller}
                    onChange={(e) => setForm({ ...form, isBestSeller: e.target.checked })}
                  />
                  Best Seller
                </label>
                <label className="flex items-center gap-2 text-spice-700">
                  <input
                    type="checkbox"
                    checked={form.isOutOfStock}
                    onChange={(e) => setForm({ ...form, isOutOfStock: e.target.checked })}
                  />
                  Mark Out of Stock
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-parchment-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-parchment-300 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl gold-gradient-bg text-emerald-950 font-bold text-sm shadow-gold"
                >
                  {saving ? 'Saving...' : editing ? 'Update Product' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
