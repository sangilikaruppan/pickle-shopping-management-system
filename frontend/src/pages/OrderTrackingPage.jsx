import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Package,
  Search,
  Truck,
  XCircle,
  Clock,
} from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { formatDateTime, formatINR, resolveImageUrl } from '../utils/format';

const STEPS = ['Order Placed', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

export default function OrderTrackingPage() {
  const [searchParams] = useSearchParams();
  const [orderId, setOrderId] = useState(searchParams.get('orderId') || '');
  const [mobile, setMobile] = useState(searchParams.get('mobile') || '');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchOrder = async (targetOrderId, targetMobile) => {
    if (!targetOrderId.trim() || !targetMobile.trim()) return;
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/orders/track', {
        params: { orderId: targetOrderId.trim(), mobile: targetMobile.trim() },
      });
      setOrder(data.order);
    } catch (err) {
      setOrder(null);
      setError(getErrorMessage(err, 'Order not found.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const qId = searchParams.get('orderId');
    const qMobile = searchParams.get('mobile');
    if (qId && qMobile) {
      fetchOrder(qId, qMobile);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    fetchOrder(orderId, mobile);
  };

  const currentStepIdx = order ? STEPS.indexOf(order.orderStatus) : -1;
  const isCancelled = order?.orderStatus === 'Cancelled';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      <div className="text-center max-w-xl mx-auto">
        <span className="text-xs font-bold uppercase tracking-[0.22em] text-gold-700">
          Live Status
        </span>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-emerald-950 mt-1">
          Track Your PONPICKLE Order
        </h1>
        <p className="text-sm text-emerald-800/80 mt-2">
          Enter your Order ID and Registered Mobile Number to check real-time preparation and
          delivery progress.
        </p>
      </div>

      {/* Search Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl p-5 sm:p-6 border border-parchment-200 shadow-sm grid sm:grid-cols-12 gap-3"
      >
        <div className="sm:col-span-5">
          <label className="block text-xs font-semibold text-emerald-900 mb-1">Order ID *</label>
          <input
            required
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            placeholder="e.g. PP-20261213-1234AB"
            className="w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2.5 text-sm uppercase focus:outline-none focus:border-gold-600"
          />
        </div>
        <div className="sm:col-span-4">
          <label className="block text-xs font-semibold text-emerald-900 mb-1">
            Registered Mobile *
          </label>
          <input
            required
            type="tel"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            placeholder="10-digit mobile number"
            className="w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2.5 text-sm focus:outline-none focus:border-gold-600"
          />
        </div>
        <div className="sm:col-span-3 flex items-end">
          <button
            type="submit"
            disabled={loading}
            className="w-full h-[42px] rounded-xl gold-gradient-bg text-emerald-950 font-bold text-sm shadow-gold hover:brightness-105 disabled:opacity-60 inline-flex items-center justify-center gap-2"
          >
            <Search className="w-4 h-4" />
            {loading ? 'Searching...' : 'Track Order'}
          </button>
        </div>
      </form>

      {error && (
        <div className="rounded-2xl bg-spice-500/10 border border-spice-500/30 p-4 flex items-center gap-3 text-sm text-spice-700">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {order && (
        <div className="bg-white rounded-[2rem] border border-parchment-200 shadow-luxury p-6 sm:p-8 space-y-8 animate-fade-up">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-parchment-200">
            <div>
              <p className="text-xs uppercase tracking-wider text-gold-700 font-bold">Order ID</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-emerald-950">
                {order.orderId}
              </h2>
              <p className="text-xs text-emerald-800/75 mt-0.5">
                Placed on {formatDateTime(order.createdAt)}
              </p>
            </div>
            <div className="text-right">
              <span
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                  isCancelled
                    ? 'bg-spice-500/15 text-spice-700'
                    : order.orderStatus === 'Delivered'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-gold-200 text-emerald-950'
                }`}
              >
                {isCancelled ? (
                  <XCircle className="w-4 h-4" />
                ) : order.orderStatus === 'Shipped' ? (
                  <Truck className="w-4 h-4" />
                ) : (
                  <Package className="w-4 h-4" />
                )}
                {order.orderStatus}
              </span>
              <p className="text-xs text-emerald-800/80 mt-1.5">
                {order.paymentMethod} • Payment: <strong>{order.paymentStatus}</strong>
              </p>
            </div>
          </div>

          {/* Stepper */}
          {isCancelled ? (
            <div className="rounded-2xl bg-spice-500/10 border border-spice-500/30 p-5 flex items-center gap-3 text-spice-700">
              <XCircle className="w-6 h-6 shrink-0" />
              <div>
                <p className="font-bold">This order has been cancelled</p>
                <p className="text-xs mt-0.5">
                  If you paid online, refund updates will be shared to your registered contact.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {STEPS.map((step, idx) => {
                const completed = currentStepIdx >= idx;
                const active = currentStepIdx === idx;
                return (
                  <div
                    key={step}
                    className={`rounded-2xl p-3.5 border text-center transition-all ${
                      completed
                        ? 'bg-emerald-900 text-parchment-50 border-emerald-900 shadow-sm'
                        : 'bg-parchment-50 text-emerald-800/55 border-parchment-200'
                    }`}
                  >
                    <div className="flex justify-center mb-1.5">
                      {completed ? (
                        <CheckCircle2
                          className={`w-5 h-5 ${active ? 'text-gold-300' : 'text-gold-400'}`}
                        />
                      ) : (
                        <Clock className="w-5 h-5 opacity-40" />
                      )}
                    </div>
                    <p className="text-xs font-bold">{step}</p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Items & Total */}
          <div className="grid md:grid-cols-12 gap-6">
            <div className="md:col-span-7 space-y-3">
              <h3 className="font-display text-xl font-bold text-emerald-950">Items in Order</h3>
              {order.items.map((item, idx) => (
                <div
                  key={`${item.product}-${idx}`}
                  className="flex items-center gap-3 p-3 rounded-2xl bg-parchment-50 border border-parchment-200"
                >
                  <img
                    src={resolveImageUrl(item.productImage)}
                    alt={item.productName}
                    className="w-14 h-14 rounded-xl object-cover border border-parchment-200 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm text-emerald-950 truncate">{item.productName}</p>
                    <p className="text-xs text-emerald-800/75">
                      {item.weight} × {item.quantity}
                    </p>
                  </div>
                  <span className="font-bold text-sm text-emerald-950">
                    {formatINR(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="md:col-span-5 space-y-4">
              <div className="rounded-2xl bg-parchment-50 border border-parchment-200 p-4 space-y-1.5 text-sm">
                <h3 className="font-display text-xl font-bold text-emerald-950 mb-2">
                  Summary
                </h3>
                <div className="flex justify-between">
                  <span>Customer</span>
                  <span className="font-semibold">{order.customerInfo?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatINR(order.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery</span>
                  <span>
                    {order.deliveryCharge === 0 ? 'FREE' : formatINR(order.deliveryCharge)}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-base text-emerald-950 pt-2 border-t border-parchment-200">
                  <span>Grand Total</span>
                  <span>{formatINR(order.grandTotal)}</span>
                </div>
              </div>

              {order.statusHistory?.length > 0 && (
                <div className="rounded-2xl bg-parchment-50 border border-parchment-200 p-4 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-gold-700">
                    Status Timeline
                  </p>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {[...order.statusHistory].reverse().map((h, i) => (
                      <div key={i} className="text-xs border-l-2 border-gold-500 pl-2.5">
                        <p className="font-bold text-emerald-950">{h.status}</p>
                        {h.note && <p className="text-emerald-800/75">{h.note}</p>}
                        <p className="text-[11px] text-emerald-800/55">
                          {formatDateTime(h.updatedAt)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
