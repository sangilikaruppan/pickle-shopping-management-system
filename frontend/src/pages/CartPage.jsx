import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatINR, resolveImageUrl } from '../utils/format';

export default function CartPage() {
  const {
    items,
    updateQuantity,
    removeFromCart,
    changeItemWeight,
    subtotal,
    deliveryCharge,
    grandTotal,
    validateCartWithBackend,
    validationState,
    storeConfig,
  } = useCart();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (items.length > 0) {
      validateCartWithBackend().catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleProceed = async () => {
    setChecking(true);
    try {
      await validateCartWithBackend();
      navigate('/checkout');
    } catch {
      // error is displayed in validationState.error
    } finally {
      setChecking(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-24 h-24 mx-auto rounded-full bg-parchment-100 border border-parchment-200 flex items-center justify-center">
          <ShoppingBag className="w-10 h-10 text-gold-600" />
        </div>
        <h1 className="font-display text-4xl font-bold text-emerald-950">
          Your Shopping Cart is Empty
        </h1>
        <p className="text-emerald-800/75 max-w-md mx-auto">
          Browse our authentic coastal Fish, Prawn, Chicken, Garlic & Mango pickles to fill your
          basket.
        </p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-7 py-3 rounded-full gold-gradient-bg text-emerald-950 font-bold shadow-gold"
        >
          Continue Shopping
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-emerald-950">
            Your Shopping Cart
          </h1>
          <p className="text-sm text-emerald-800/75 mt-1">
            Review jar weights, quantities, and live availability before checkout.
          </p>
        </div>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-900 hover:text-gold-700"
        >
          <ArrowLeft className="w-4 h-4" />
          Continue Shopping
        </Link>
      </div>

      {validationState.error && (
        <div className="mb-6 rounded-2xl bg-spice-500/10 border border-spice-500/30 p-4 flex items-center gap-3 text-sm text-spice-700">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{validationState.error}</span>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Cart Items */}
        <div className="lg:col-span-8 space-y-4">
          {items.map((item) => {
            const availableWeights = (item.weights || []).filter(
              (w) => w.isAvailable !== false && w.stock > 0
            );
            return (
              <div
                key={`${item.productId}-${item.weight}`}
                className="bg-white rounded-3xl p-4 sm:p-5 border border-parchment-200 shadow-sm flex flex-col sm:flex-row gap-4 sm:items-center"
              >
                <img
                  src={resolveImageUrl(item.image)}
                  alt={item.name}
                  className="w-24 h-24 rounded-2xl object-cover border border-parchment-200 shrink-0"
                />

                <div className="flex-1 min-w-0">
                  <Link
                    to={`/product/${item.slug || item.productId}`}
                    className="font-display text-xl font-bold text-emerald-950 hover:text-gold-700"
                  >
                    {item.name}
                  </Link>
                  <p className="text-xs text-emerald-800/70 mt-0.5">
                    Unit Price: {formatINR(item.price)}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    {availableWeights.length > 0 ? (
                      <select
                        value={item.weight}
                        onChange={(e) =>
                          changeItemWeight(item.productId, item.weight, e.target.value)
                        }
                        aria-label={`Select weight for ${item.name}`}
                        className="text-xs font-semibold bg-parchment-50 border border-parchment-300 rounded-xl px-3 py-2 text-emerald-950 focus:outline-none focus:border-gold-600"
                      >
                        {availableWeights.map((w) => (
                          <option key={w.weight} value={w.weight}>
                            {w.weight} — {formatINR(w.price)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="text-xs font-semibold bg-parchment-100 px-3 py-1.5 rounded-xl">
                        {item.weight}
                      </span>
                    )}

                    <div className="inline-flex items-center border border-parchment-300 rounded-xl bg-parchment-50">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.productId, item.weight, item.quantity - 1)
                        }
                        className="p-2 hover:bg-parchment-200 rounded-l-xl text-emerald-900"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="px-3 text-sm font-bold text-emerald-950">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.productId, item.weight, item.quantity + 1)
                        }
                        className="p-2 hover:bg-parchment-200 rounded-r-xl text-emerald-900"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-parchment-200">
                  <span className="text-xl font-bold text-emerald-950">
                    {formatINR(item.price * item.quantity)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.productId, item.weight)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-spice-600 hover:underline"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary Card */}
        <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-parchment-200 shadow-sm space-y-5 sticky top-28">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-emerald-950">Order Summary</h2>
            <button
              type="button"
              onClick={() => validateCartWithBackend().catch(() => {})}
              className="text-xs font-semibold text-emerald-800 hover:text-gold-700 inline-flex items-center gap-1"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${validationState.loading ? 'animate-spin' : ''}`} />
              Verify Stock
            </button>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between text-emerald-800">
              <span>Subtotal</span>
              <span className="font-semibold">{formatINR(subtotal)}</span>
            </div>
            <div className="flex justify-between text-emerald-800">
              <span>Delivery Charges</span>
              <span className="font-semibold">
                {deliveryCharge === 0 ? (
                  <span className="text-emerald-600">FREE</span>
                ) : (
                  formatINR(deliveryCharge)
                )}
              </span>
            </div>
            {storeConfig.freeDeliveryThreshold > 0 && subtotal < storeConfig.freeDeliveryThreshold && (
              <p className="text-xs text-gold-700 bg-gold-100/70 rounded-xl px-3 py-2">
                Add {formatINR(storeConfig.freeDeliveryThreshold - subtotal)} more for free delivery!
              </p>
            )}
            <div className="flex justify-between text-lg font-bold text-emerald-950 pt-3 border-t border-parchment-200">
              <span>Grand Total</span>
              <span>{formatINR(grandTotal)}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={checking}
            onClick={handleProceed}
            className="w-full py-3.5 px-6 rounded-2xl gold-gradient-bg text-emerald-950 font-bold text-sm shadow-gold hover:brightness-105 disabled:opacity-60 transition-all inline-flex items-center justify-center gap-2"
          >
            {checking ? 'Verifying Prices & Stock...' : 'Proceed to Checkout'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
