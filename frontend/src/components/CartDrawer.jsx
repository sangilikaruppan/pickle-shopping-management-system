import { Link, useNavigate } from 'react-router-dom';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, Truck } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatINR, resolveImageUrl } from '../utils/format';

export default function CartDrawer() {
  const {
    items,
    isDrawerOpen,
    setIsDrawerOpen,
    updateQuantity,
    removeFromCart,
    changeItemWeight,
    subtotal,
    deliveryCharge,
    grandTotal,
    storeConfig,
  } = useCart();
  const navigate = useNavigate();

  if (!isDrawerOpen) return null;

  const remainingForFree = Math.max(0, (storeConfig.freeDeliveryThreshold || 999) - subtotal);

  return (
    <div className="fixed inset-0 z-[70] flex justify-end">
      <div
        className="fixed inset-0 bg-emerald-950/65 backdrop-blur-sm"
        onClick={() => setIsDrawerOpen(false)}
      />

      <aside className="relative w-full max-w-md bg-parchment-50 text-emerald-950 h-full flex flex-col shadow-2xl border-l border-gold-500/30 animate-fade-up">
        {/* Header */}
        <div className="bg-emerald-900 text-parchment-50 px-5 py-4 flex items-center justify-between border-b border-gold-500/30">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-gold-400" />
            <h2 className="font-display text-xl font-bold tracking-wide">Your Pickle Basket</h2>
          </div>
          <button
            onClick={() => setIsDrawerOpen(false)}
            className="p-1.5 rounded-lg hover:bg-emerald-800 text-parchment-200"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free delivery nudge */}
        {items.length > 0 && (
          <div className="bg-gold-100/80 border-b border-gold-300/60 px-5 py-2.5 text-xs text-emerald-900 flex items-center gap-2">
            <Truck className="w-4 h-4 text-gold-700 shrink-0" />
            {remainingForFree === 0 ? (
              <span className="font-semibold">You unlocked FREE Pan-India Delivery!</span>
            ) : (
              <span>
                Add <strong>{formatINR(remainingForFree)}</strong> more for{' '}
                <strong>FREE Delivery</strong>
              </span>
            )}
          </div>
        )}

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="text-center py-16 space-y-4">
              <div className="w-20 h-20 mx-auto rounded-full bg-parchment-100 border border-parchment-200 flex items-center justify-center">
                <ShoppingBag className="w-9 h-9 text-gold-600" />
              </div>
              <div>
                <h3 className="font-display text-2xl font-semibold text-emerald-900">
                  Your basket is empty
                </h3>
                <p className="text-sm text-emerald-800/70 mt-1">
                  Explore our small-batch Fish, Prawn, Chicken, Garlic & Mango pickles.
                </p>
              </div>
              <Link
                to="/shop"
                onClick={() => setIsDrawerOpen(false)}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-emerald-900 text-gold-300 font-semibold text-sm hover:bg-emerald-800 transition-colors"
              >
                Browse Pickles
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            items.map((item) => {
              const availableWeights = (item.weights || []).filter(
                (w) => w.isAvailable !== false && w.stock > 0
              );
              return (
                <div
                  key={`${item.productId}-${item.weight}`}
                  className="bg-white rounded-2xl p-3.5 border border-parchment-200 shadow-sm flex gap-3.5"
                >
                  <img
                    src={resolveImageUrl(item.image)}
                    alt={item.name}
                    className="w-20 h-20 rounded-xl object-cover shrink-0 border border-parchment-200"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/product/${item.slug || item.productId}`}
                        onClick={() => setIsDrawerOpen(false)}
                        className="font-semibold text-sm text-emerald-950 hover:text-gold-700 line-clamp-1"
                      >
                        {item.name}
                      </Link>
                      <button
                        onClick={() => removeFromCart(item.productId, item.weight)}
                        className="text-emerald-700/60 hover:text-spice-500 p-1"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Weight selector */}
                    <div className="mt-1.5 flex items-center gap-2">
                      {availableWeights.length > 0 ? (
                        <select
                          value={item.weight}
                          onChange={(e) =>
                            changeItemWeight(item.productId, item.weight, e.target.value)
                          }
                          aria-label={`Weight for ${item.name}`}
                          className="text-xs font-medium bg-parchment-100 border border-parchment-300 rounded-lg px-2 py-1 text-emerald-900 focus:outline-none focus:border-gold-600"
                        >
                          {availableWeights.map((w) => (
                            <option key={w.weight} value={w.weight}>
                              {w.weight} — {formatINR(w.price)}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-xs font-medium bg-parchment-100 px-2 py-0.5 rounded-md text-emerald-800">
                          {item.weight}
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="inline-flex items-center border border-parchment-300 rounded-lg bg-parchment-50">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.productId, item.weight, item.quantity - 1)
                          }
                          className="p-1.5 hover:bg-parchment-200 rounded-l-lg text-emerald-900"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-bold text-emerald-950">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.productId, item.weight, item.quantity + 1)
                          }
                          className="p-1.5 hover:bg-parchment-200 rounded-r-lg text-emerald-900"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="font-bold text-sm text-emerald-950">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Summary footer */}
        {items.length > 0 && (
          <div className="border-t border-parchment-200 bg-white p-5 space-y-3">
            <div className="space-y-1.5 text-sm">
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
              <div className="flex justify-between text-base font-bold text-emerald-950 pt-2 border-t border-parchment-200">
                <span>Grand Total</span>
                <span className="text-lg">{formatINR(grandTotal)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setIsDrawerOpen(false);
                  navigate('/cart');
                }}
                className="py-2.5 px-4 rounded-xl border border-emerald-900/20 text-emerald-900 font-semibold text-sm hover:bg-parchment-100 transition-colors"
              >
                View Cart
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsDrawerOpen(false);
                  navigate('/checkout');
                }}
                className="py-2.5 px-4 rounded-xl gold-gradient-bg text-emerald-950 font-bold text-sm shadow-gold hover:brightness-105 transition-all flex items-center justify-center gap-1.5"
              >
                Checkout
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
