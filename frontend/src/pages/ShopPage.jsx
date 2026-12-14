import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { api } from '../services/api';
import ProductCard from '../components/ProductCard';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const selectedCategory = searchParams.get('category') || '';
  const selectedSort = searchParams.get('sort') || 'featured';
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedCategory) params.set('category', selectedCategory);
    if (selectedSort) params.set('sort', selectedSort);
    if (searchParams.get('search')) params.set('search', searchParams.get('search'));

    api
      .get(`/products?${params.toString()}`)
      .then((res) => {
        if (mounted) setProducts(res.data.products || []);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [selectedCategory, selectedSort, searchParams]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setSearchParams(next);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateFilter('search', searchInput.trim());
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="text-xs font-bold uppercase tracking-[0.22em] text-gold-700">
          PONPICKLE Storefront
        </span>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-emerald-950 mt-1">
          Artisanal Pickle Collection
        </h1>
        <p className="text-sm sm:text-base text-emerald-800/80 mt-2">
          Choose your favourite variety and jar weight — freshly packed in 100g, 250g, 500g, and
          1kg sizes.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-parchment-200 shadow-sm mb-8 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search className="w-4 h-4 text-emerald-700/60 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                if (!e.target.value.trim() && searchParams.get('search')) {
                  updateFilter('search', '');
                }
              }}
              placeholder="Search fish pickle, prawns, garlic, avakaya, ingredients..."
              className="w-full pl-11 pr-24 py-3 rounded-2xl bg-parchment-50 border border-parchment-300 text-sm text-emerald-950 focus:outline-none focus:border-gold-600"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  updateFilter('search', '');
                }}
                className="absolute right-20 top-1/2 -translate-y-1/2 p-1 text-emerald-700/60 hover:text-emerald-950"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 px-4 py-1.5 rounded-xl bg-emerald-900 text-gold-300 text-xs font-semibold hover:bg-emerald-800"
            >
              Search
            </button>
          </form>

          <div className="flex items-center gap-2 shrink-0">
            <SlidersHorizontal className="w-4 h-4 text-gold-700" />
            <select
              value={selectedSort}
              onChange={(e) => updateFilter('sort', e.target.value)}
              aria-label="Sort pickles"
              className="py-3 px-4 rounded-2xl bg-parchment-50 border border-parchment-300 text-sm font-medium text-emerald-950 focus:outline-none focus:border-gold-600"
            >
              <option value="featured">Featured First</option>
              <option value="bestseller">Best Selling</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="newest">Newest Arrivals</option>
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => updateFilter('category', '')}
            className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-all ${
              !selectedCategory
                ? 'bg-emerald-900 text-gold-300 border-emerald-900 shadow-sm'
                : 'bg-parchment-50 text-emerald-900 border-parchment-300 hover:border-gold-600'
            }`}
          >
            All Pickles
          </button>
          {categories.map((cat) => {
            const active = selectedCategory === cat.slug || selectedCategory === cat._id;
            return (
              <button
                key={cat._id}
                type="button"
                onClick={() => updateFilter('category', cat.slug)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-all ${
                  active
                    ? 'bg-emerald-900 text-gold-300 border-emerald-900 shadow-sm'
                    : 'bg-parchment-50 text-emerald-900 border-parchment-300 hover:border-gold-600'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-96 rounded-3xl bg-parchment-200/60 animate-pulse border border-parchment-200"
            />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-parchment-200">
          <h2 className="font-display text-3xl font-bold text-emerald-950">
            No pickles matched your filter
          </h2>
          <p className="text-sm text-emerald-800/75 mt-2">
            Try clearing your search or selecting another category.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchInput('');
              setSearchParams({});
            }}
            className="mt-5 px-6 py-2.5 rounded-full bg-emerald-900 text-gold-300 text-sm font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
