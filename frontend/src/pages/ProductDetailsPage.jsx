import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Flame,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Zap,
} from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatINR, resolveImageUrl } from '../utils/format';

export default function ProductDetailsPage() {
  const { idOrSlug } = useParams();
  const navigate = useNavigate();
  const { addToCart, setIsDrawerOpen } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [selectedWeight, setSelectedWeight] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError('');
    api
      .get(`/products/${idOrSlug}`)
      .then((res) => {
        if (!mounted) return;
        const p = res.data.product;
        setProduct(p);
        setActiveImgIdx(0);
        setQuantity(1);
        const preferred =
          (p.weights || []).find((w) => w.isAvailable !== false && w.stock > 0) || p.weights?.[0];
        setSelectedWeight(preferred?.weight || '');
      })
      .catch((err) => {
        if (mounted) setError(getErrorMessage(err, 'Product not found.'));
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [idOrSlug]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-14 grid md:grid-cols-2 gap-10">
        <div className="aspect-square rounded-3xl bg-parchment-200 animate-pulse" />
        <div className="space-y-4">
          <div className="h-10 bg-parchment-200 rounded-xl w-3/4 animate-pulse" />
          <div className="h-24 bg-parchment-200 rounded-xl animate-pulse" />
          <div className="h-16 bg-parchment-200 rounded-xl w-1/2 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-emerald-950">Pickle Not Found</h1>
        <p className="text-emerald-800/75">{error}</p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-emerald-900 text-gold-300 font-semibold text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Shop
        </Link>
      </div>
    );
  }

  const images = product.images?.length
    ? product.images
    : [{ url: '/images/seed/hero-spread.jpg' }];

  const activeWeights = (product.weights || []).filter((w) => w.isAvailable !== false);
  const weightObj =
    activeWeights.find((w) => w.weight === selectedWeight) || activeWeights[0] || product.weights?.[0];

  const isOut =
    product.isOutOfStock || !weightObj || weightObj.stock <= 0 || weightObj.isAvailable === false;
  const maxQty = Math.max(1, weightObj?.stock || 1);

  const handleAdd = () => {
    if (isOut) return;
    addToCart(product, weightObj, quantity);
    showToast(`Added ${quantity} × ${product.name} (${weightObj.weight}) to cart`);
    setIsDrawerOpen(true);
  };

  const handleBuyNow = () => {
    if (isOut) return;
    addToCart(product, weightObj, quantity);
    navigate('/checkout');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <Link
        to="/shop"
        className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800 hover:text-gold-700 mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to All Pickles
      </Link>

      <div className="grid lg:grid-cols-12 gap-10 items-start">
        {/* Image Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative aspect-square rounded-[2rem] overflow-hidden bg-emerald-950 border border-parchment-200 shadow-luxury">
            <img
              src={resolveImageUrl(images[activeImgIdx]?.url)}
              alt={product.name}
              className="w-full h-full object-cover"
            />
            {isOut && (
              <div className="absolute inset-0 bg-emerald-950/60 flex items-center justify-center">
                <span className="px-5 py-2 rounded-full bg-spice-600 text-white text-sm font-bold uppercase tracking-widest">
                  Currently Out of Stock
                </span>
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={`${img.url}-${idx}`}
                  type="button"
                  onClick={() => setActiveImgIdx(idx)}
                  className={`w-20 h-20 rounded-2xl overflow-hidden border-2 shrink-0 transition-all ${
                    idx === activeImgIdx
                      ? 'border-gold-600 shadow-md scale-105'
                      : 'border-parchment-300 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={resolveImageUrl(img.url)}
                    alt={`${product.name} view ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="lg:col-span-6 space-y-6 bg-white rounded-[2rem] p-6 sm:p-8 border border-parchment-200 shadow-sm">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-900 border border-emerald-200 text-xs font-bold uppercase tracking-wider">
                {product.category?.name || 'Traditional Pickle'}
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-spice-500/10 text-spice-600 text-xs font-bold">
                <Flame className="w-3.5 h-3.5" />
                {product.spiceLevel || 'Traditional Spicy'}
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-parchment-100 text-emerald-900 text-xs font-semibold">
                <Clock className="w-3.5 h-3.5 text-gold-700" />
                Shelf Life: {product.shelfLife || '6 Months'}
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-bold text-emerald-950">
              {product.name}
            </h1>
          </div>

          {/* Price & Stock */}
          <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-parchment-200">
            <div>
              <span className="text-3xl sm:text-4xl font-bold text-emerald-950">
                {formatINR(weightObj?.price || 0)}
              </span>
              <span className="text-sm text-emerald-800/70 ml-2">
                for {weightObj?.weight} jar
              </span>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold ${
                isOut
                  ? 'bg-spice-500/15 text-spice-600'
                  : weightObj.stock <= 5
                    ? 'bg-gold-200/70 text-gold-800'
                    : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {isOut
                ? 'Out of Stock'
                : weightObj.stock <= 5
                  ? `Hurry! ${weightObj.stock} left`
                  : `In Stock (${weightObj.stock} available)`}
            </span>
          </div>

          {/* Weight Selector */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-emerald-900 mb-2.5">
              Select Pack Weight
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {activeWeights.map((w) => {
                const active = w.weight === weightObj?.weight;
                const unavailable = w.stock <= 0;
                return (
                  <button
                    key={w.weight}
                    type="button"
                    onClick={() => {
                      setSelectedWeight(w.weight);
                      setQuantity(1);
                    }}
                    className={`p-3 rounded-2xl border text-left transition-all ${
                      active
                        ? 'bg-emerald-900 text-parchment-50 border-emerald-900 shadow-md'
                        : unavailable
                          ? 'bg-parchment-100 text-emerald-900/45 border-parchment-200'
                          : 'bg-parchment-50 text-emerald-950 border-parchment-300 hover:border-gold-600'
                    }`}
                  >
                    <p className="font-bold text-sm">{w.weight}</p>
                    <p className={`text-xs mt-0.5 ${active ? 'text-gold-300' : 'text-emerald-700'}`}>
                      {formatINR(w.price)}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <div className="inline-flex items-center justify-between border border-parchment-300 rounded-2xl bg-parchment-50 px-2 h-12 sm:w-36 shrink-0">
              <button
                type="button"
                disabled={isOut || quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-2 text-emerald-900 disabled:opacity-40"
                aria-label="Decrease quantity"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-bold text-emerald-950">{quantity}</span>
              <button
                type="button"
                disabled={isOut || quantity >= maxQty}
                onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                className="p-2 text-emerald-900 disabled:opacity-40"
                aria-label="Increase quantity"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={isOut}
              onClick={handleAdd}
              className="flex-1 h-12 rounded-2xl border-2 border-emerald-900 text-emerald-900 font-bold text-sm hover:bg-emerald-900 hover:text-gold-300 disabled:opacity-45 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-2"
            >
              <ShoppingBag className="w-4 h-4" />
              Add to Cart
            </button>

            <button
              type="button"
              disabled={isOut}
              onClick={handleBuyNow}
              className="flex-1 h-12 rounded-2xl gold-gradient-bg text-emerald-950 font-bold text-sm shadow-gold hover:brightness-105 disabled:opacity-45 disabled:cursor-not-allowed transition-all inline-flex items-center justify-center gap-2"
            >
              <Zap className="w-4 h-4" />
              Buy Now
            </button>
          </div>

          {/* Description */}
          <div className="pt-4 border-t border-parchment-200 space-y-2">
            <h2 className="font-display text-2xl font-bold text-emerald-950">Taste & Craft</h2>
            <p className="text-sm sm:text-base text-emerald-800/85 leading-relaxed whitespace-pre-line">
              {product.description}
            </p>
          </div>

          {/* Ingredients */}
          {product.ingredients?.length > 0 && (
            <div className="pt-4 border-t border-parchment-200">
              <h2 className="font-display text-2xl font-bold text-emerald-950 mb-3">
                Pure Ingredients
              </h2>
              <div className="flex flex-wrap gap-2">
                {product.ingredients.map((ing) => (
                  <span
                    key={ing}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-parchment-100 border border-parchment-200 text-xs font-medium text-emerald-900"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                    {ing}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-3 text-xs text-emerald-900">
            <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0" />
            <span>
              Prepared fresh with zero artificial preservatives. Keep in a cool, dry place and use
              a clean dry spoon.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
