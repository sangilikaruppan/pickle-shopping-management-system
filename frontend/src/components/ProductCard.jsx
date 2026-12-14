import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Zap, Flame } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatINR, resolveImageUrl } from '../utils/format';

export default function ProductCard({ product }) {
  const { addToCart, setIsDrawerOpen } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const activeWeights = (product.weights || []).filter((w) => w.isAvailable !== false);
  const defaultWeight =
    activeWeights.find((w) => w.weight === '250g' && w.stock > 0) ||
    activeWeights.find((w) => w.stock > 0) ||
    activeWeights[0] ||
    product.weights?.[0];

  const [selectedWeight, setSelectedWeight] = useState(defaultWeight?.weight || '250g');

  const currentWeightObj =
    (product.weights || []).find((w) => w.weight === selectedWeight) || defaultWeight;

  const isProductOutOfStock =
    product.isOutOfStock ||
    !currentWeightObj ||
    currentWeightObj.stock <= 0 ||
    currentWeightObj.isAvailable === false;

  const handleAddToCart = (e) => {
    e.preventDefault();
    if (isProductOutOfStock) return;
    addToCart(product, currentWeightObj, 1);
    showToast(`Added ${product.name} (${currentWeightObj.weight}) to cart`);
    setIsDrawerOpen(true);
  };

  const handleBuyNow = (e) => {
    e.preventDefault();
    if (isProductOutOfStock) return;
    addToCart(product, currentWeightObj, 1);
    navigate('/checkout');
  };

  return (
    <div className="group bg-white rounded-3xl border border-parchment-200 overflow-hidden shadow-sm hover:shadow-luxury hover:border-gold-500/50 transition-all duration-300 flex flex-col">
      {/* Image */}
      <Link
        to={`/product/${product.slug}`}
        className="relative aspect-[4/3] overflow-hidden bg-emerald-950 block"
      >
        <img
          src={resolveImageUrl(product.images?.[0]?.url)}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/60 via-transparent to-transparent" />

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {product.isBestSeller && (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider gold-gradient-bg text-emerald-950 shadow">
              Best Seller
            </span>
          )}
          {product.isFeatured && !product.isBestSeller && (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-900/90 text-gold-300 border border-gold-500/40">
              Featured
            </span>
          )}
        </div>

        <div className="absolute top-3 right-3">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-950/80 text-parchment-50 backdrop-blur-sm border border-white/10">
            <Flame className="w-3 h-3 text-spice-500" />
            {product.spiceLevel || 'Spicy'}
          </span>
        </div>

        {isProductOutOfStock && (
          <div className="absolute inset-0 bg-emerald-950/65 flex items-center justify-center">
            <span className="px-4 py-1.5 rounded-full bg-spice-600 text-white text-xs font-bold uppercase tracking-widest border border-white/20">
              Out of Stock
            </span>
          </div>
        )}
      </Link>

      {/* Body */}
      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 text-xs text-gold-700 font-semibold uppercase tracking-wider">
          <span>{product.category?.name || 'Traditional Pickle'}</span>
          {currentWeightObj && currentWeightObj.stock > 0 && currentWeightObj.stock <= 5 && (
            <span className="text-spice-600 font-bold normal-case">
              Only {currentWeightObj.stock} left
            </span>
          )}
        </div>

        <Link to={`/product/${product.slug}`} className="mt-1.5 block">
          <h3 className="font-display text-xl font-bold text-emerald-950 group-hover:text-emerald-700 transition-colors line-clamp-1">
            {product.name}
          </h3>
        </Link>

        <p className="text-sm text-emerald-800/75 mt-1.5 line-clamp-2 flex-1">
          {product.shortDescription || product.description}
        </p>

        {/* Weight pills */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {activeWeights.map((w) => {
            const active = w.weight === currentWeightObj?.weight;
            const out = w.stock <= 0;
            return (
              <button
                key={w.weight}
                type="button"
                onClick={() => setSelectedWeight(w.weight)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                  active
                    ? 'bg-emerald-900 text-gold-300 border-emerald-900 shadow-sm'
                    : out
                      ? 'bg-parchment-100 text-emerald-900/40 border-parchment-200 line-through'
                      : 'bg-parchment-50 text-emerald-900 border-parchment-300 hover:border-gold-600'
                }`}
              >
                {w.weight}
              </button>
            );
          })}
        </div>

        {/* Price & Stock */}
        <div className="mt-4 pt-3.5 border-t border-parchment-200 flex items-baseline justify-between">
          <div>
            <span className="text-2xl font-bold text-emerald-950">
              {formatINR(currentWeightObj?.price || 0)}
            </span>
            <span className="text-xs text-emerald-800/70 ml-1.5">
              / {currentWeightObj?.weight}
            </span>
          </div>
          <span
            className={`text-xs font-semibold ${
              isProductOutOfStock ? 'text-spice-600' : 'text-emerald-600'
            }`}
          >
            {isProductOutOfStock ? 'Out of Stock' : 'In Stock'}
          </span>
        </div>

        {/* CTA Buttons */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={isProductOutOfStock}
            onClick={handleAddToCart}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border-2 border-emerald-900 text-emerald-900 font-semibold text-xs sm:text-sm hover:bg-emerald-900 hover:text-gold-300 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
          >
            <ShoppingBag className="w-4 h-4" />
            Add to Cart
          </button>
          <button
            type="button"
            disabled={isProductOutOfStock}
            onClick={handleBuyNow}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl gold-gradient-bg text-emerald-950 font-bold text-xs sm:text-sm shadow-gold hover:brightness-105 disabled:opacity-45 disabled:cursor-not-allowed transition-all"
          >
            <Zap className="w-4 h-4" />
            Buy Now
          </button>
        </div>
      </div>
    </div>
  );
}
