import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Banknote,
  CreditCard,
  Lock,
  MapPin,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { api, getErrorMessage } from '../services/api';
import { formatINR, resolveImageUrl } from '../utils/format';

const INDIAN_STATES = [
  'Tamil Nadu',
  'Kerala',
  'Karnataka',
  'Andhra Pradesh',
  'Telangana',
  'Maharashtra',
  'Delhi',
  'Gujarat',
  'West Bengal',
  'Rajasthan',
  'Uttar Pradesh',
  'Punjab',
  'Haryana',
  'Madhya Pradesh',
  'Odisha',
  'Bihar',
  'Assam',
  'Goa',
  'Puducherry',
  'Other',
];

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { items, subtotal, deliveryCharge, grandTotal, validateCartWithBackend, clearCart, storeConfig } =
    useCart();
  const { showToast } = useToast();

  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [verifiedSummary, setVerifiedSummary] = useState(null);

  const [form, setForm] = useState({
    name: '',
    mobile: '',
    email: '',
    houseName: '',
    street: '',
    area: '',
    city: '',
    district: '',
    state: 'Tamil Nadu',
    pincode: '',
    deliveryInstructions: '',
  });

  useEffect(() => {
    if (items.length === 0) return;
    validateCartWithBackend()
      .then((summary) => setVerifiedSummary(summary))
      .catch((err) => setError(err.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-emerald-950">No Items to Checkout</h1>
        <p className="text-emerald-800/75 text-sm">
          Add delicious PONPICKLE jars to your basket before proceeding to checkout.
        </p>
        <Link
          to="/shop"
          className="inline-block px-7 py-3 rounded-full gold-gradient-bg text-emerald-950 font-bold text-sm"
        >
          Shop Pickles
        </Link>
      </div>
    );
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const buildPayload = () => ({
    customer: {
      name: form.name.trim(),
      mobile: form.mobile.trim(),
      email: form.email.trim(),
    },
    shippingAddress: {
      houseName: form.houseName.trim(),
      street: form.street.trim(),
      area: form.area.trim(),
      city: form.city.trim(),
      district: form.district.trim(),
      state: form.state.trim(),
      pincode: form.pincode.trim(),
      deliveryInstructions: form.deliveryInstructions.trim(),
    },
    items: items.map((i) => ({
      productId: i.productId,
      weight: i.weight,
      quantity: i.quantity,
    })),
    paymentMethod,
  });

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      // Re-validate cart prices & stock with backend immediately before placing order
      const summary = await validateCartWithBackend();
      setVerifiedSummary(summary);

      const payload = buildPayload();

      if (paymentMethod === 'COD') {
        const { data } = await api.post('/orders/cod', payload);
        clearCart();
        showToast(`Order ${data.order.orderId} placed successfully!`);
        navigate(`/order-success/${data.order.orderId}`, {
          state: { order: data.order },
        });
        return;
      }

      // Online Payment via Razorpay
      const { data: rpInit } = await api.post('/payments/razorpay/create-order', payload);

      if (!window.Razorpay) {
        throw new Error(
          'Razorpay payment script could not load. Please check your internet connection or select Cash on Delivery.'
        );
      }

      const options = {
        key: rpInit.keyId,
        amount: rpInit.amount,
        currency: rpInit.currency,
        name: 'PONPICKLE',
        description: `Order ${rpInit.orderId} — Premium Indian Pickles`,
        image: `${window.location.origin}/ponpickle-logo.jpg`,
        order_id: rpInit.razorpayOrderId,
        prefill: rpInit.prefill,
        theme: { color: '#0B2517' },
        handler: async (response) => {
          try {
            const { data: verifyRes } = await api.post('/payments/razorpay/verify', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            clearCart();
            showToast('Payment verified! Your PONPICKLE order is confirmed.');
            navigate(`/order-success/${verifyRes.order.orderId}`, {
              state: { order: verifyRes.order },
            });
          } catch (verifyErr) {
            setError(getErrorMessage(verifyErr, 'Payment verification failed.'));
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: async () => {
            await api
              .post('/payments/razorpay/fail', {
                razorpay_order_id: rpInit.razorpayOrderId,
                reason: 'Customer closed Razorpay checkout window.',
                cancelled: true,
              })
              .catch(() => {});
            setError('Payment was cancelled. Your cart items are still saved.');
            setSubmitting(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', async (resp) => {
        const reason = resp?.error?.description || 'Razorpay payment failed.';
        await api
          .post('/payments/razorpay/fail', {
            razorpay_order_id: rpInit.razorpayOrderId,
            reason,
            cancelled: false,
          })
          .catch(() => {});
        setError(`Payment failed: ${reason}`);
        setSubmitting(false);
      });

      rzp.open();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not place order. Please review your details.'));
      setSubmitting(false);
    }
  };

  const displaySubtotal = verifiedSummary?.subtotal ?? subtotal;
  const displayDelivery = verifiedSummary?.deliveryCharge ?? deliveryCharge;
  const displayTotal = verifiedSummary?.grandTotal ?? grandTotal;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-[0.22em] text-gold-700">
          Secure Checkout
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-emerald-950 mt-1">
          Delivery & Payment Details
        </h1>
      </div>

      {error && (
        <div className="mb-6 rounded-2xl bg-spice-500/10 border border-spice-500/30 p-4 flex items-center gap-3 text-sm text-spice-700">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handlePlaceOrder} className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left: Form */}
        <div className="lg:col-span-7 space-y-6">
          {/* Customer Info */}
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-parchment-200 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-parchment-200">
              <User className="w-5 h-5 text-gold-700" />
              <h2 className="font-display text-2xl font-bold text-emerald-950">
                Customer Information
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-emerald-900 mb-1.5">
                  Full Name *
                </label>
                <input
                  required
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. Rajesh Kumar"
                  className="w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2.5 text-sm focus:outline-none focus:border-gold-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-emerald-900 mb-1.5">
                  Mobile Number *
                </label>
                <input
                  required
                  type="tel"
                  name="mobile"
                  value={form.mobile}
                  onChange={handleChange}
                  placeholder="10-digit mobile number"
                  className="w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2.5 text-sm focus:outline-none focus:border-gold-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-emerald-900 mb-1.5">
                  Email Address (Optional)
                </label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2.5 text-sm focus:outline-none focus:border-gold-600"
                />
              </div>
            </div>
          </div>

          {/* Delivery Address */}
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-parchment-200 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-parchment-200">
              <MapPin className="w-5 h-5 text-gold-700" />
              <h2 className="font-display text-2xl font-bold text-emerald-950">
                Delivery Address
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-emerald-900 mb-1.5">
                  House / Building Name *
                </label>
                <input
                  required
                  name="houseName"
                  value={form.houseName}
                  onChange={handleChange}
                  placeholder="Flat / House No., Building"
                  className="w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2.5 text-sm focus:outline-none focus:border-gold-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-emerald-900 mb-1.5">
                  Street Name *
                </label>
                <input
                  required
                  name="street"
                  value={form.street}
                  onChange={handleChange}
                  placeholder="Street / Cross / Road"
                  className="w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2.5 text-sm focus:outline-none focus:border-gold-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-emerald-900 mb-1.5">
                  Area / Locality *
                </label>
                <input
                  required
                  name="area"
                  value={form.area}
                  onChange={handleChange}
                  placeholder="Colony / Nagar / Landmark"
                  className="w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2.5 text-sm focus:outline-none focus:border-gold-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-emerald-900 mb-1.5">
                  City / Town *
                </label>
                <input
                  required
                  name="city"
                  value={form.city}
                  onChange={handleChange}
                  placeholder="City"
                  className="w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2.5 text-sm focus:outline-none focus:border-gold-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-emerald-900 mb-1.5">
                  District *
                </label>
                <input
                  required
                  name="district"
                  value={form.district}
                  onChange={handleChange}
                  placeholder="District"
                  className="w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2.5 text-sm focus:outline-none focus:border-gold-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-emerald-900 mb-1.5">
                  State *
                </label>
                <select
                  required
                  name="state"
                  value={form.state}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2.5 text-sm focus:outline-none focus:border-gold-600"
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-emerald-900 mb-1.5">
                  Pincode *
                </label>
                <input
                  required
                  name="pincode"
                  value={form.pincode}
                  onChange={handleChange}
                  maxLength={6}
                  placeholder="6-digit Pincode"
                  className="w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2.5 text-sm focus:outline-none focus:border-gold-600"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-emerald-900 mb-1.5">
                  Delivery Instructions (Optional)
                </label>
                <textarea
                  name="deliveryInstructions"
                  value={form.deliveryInstructions}
                  onChange={handleChange}
                  rows={2}
                  placeholder="Gate code, call on arrival, preferred time..."
                  className="w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2.5 text-sm focus:outline-none focus:border-gold-600"
                />
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-parchment-200 shadow-sm space-y-4">
            <h2 className="font-display text-2xl font-bold text-emerald-950 pb-3 border-b border-parchment-200">
              Preferred Payment Method
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setPaymentMethod('COD')}
                className={`p-4 rounded-2xl border-2 text-left transition-all ${
                  paymentMethod === 'COD'
                    ? 'border-emerald-900 bg-emerald-50/70 shadow-sm'
                    : 'border-parchment-200 hover:border-gold-500'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Banknote className="w-6 h-6 text-emerald-900" />
                  <span
                    className={`w-4 h-4 rounded-full border-2 ${
                      paymentMethod === 'COD'
                        ? 'border-emerald-900 bg-emerald-900'
                        : 'border-parchment-400'
                    }`}
                  />
                </div>
                <p className="font-bold text-sm text-emerald-950 mt-3">Cash on Delivery (COD)</p>
                <p className="text-xs text-emerald-800/75 mt-1">
                  Pay via cash or UPI when your pickle parcel arrives at your doorstep.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('ONLINE')}
                className={`p-4 rounded-2xl border-2 text-left transition-all ${
                  paymentMethod === 'ONLINE'
                    ? 'border-emerald-900 bg-emerald-50/70 shadow-sm'
                    : 'border-parchment-200 hover:border-gold-500'
                }`}
              >
                <div className="flex items-center justify-between">
                  <CreditCard className="w-6 h-6 text-gold-700" />
                  <span
                    className={`w-4 h-4 rounded-full border-2 ${
                      paymentMethod === 'ONLINE'
                        ? 'border-emerald-900 bg-emerald-900'
                        : 'border-parchment-400'
                    }`}
                  />
                </div>
                <p className="font-bold text-sm text-emerald-950 mt-3">
                  Online Payment (Razorpay)
                </p>
                <p className="text-xs text-emerald-800/75 mt-1">
                  UPI, Cards, NetBanking & Wallets secured with Razorpay.
                  {!storeConfig.razorpayEnabled && (
                    <span className="block text-spice-600 font-semibold mt-1">
                      Requires Razorpay keys on server
                    </span>
                  )}
                </p>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Complete Order Summary */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-7 border border-parchment-200 shadow-sm space-y-5 sticky top-28">
          <h2 className="font-display text-2xl font-bold text-emerald-950 pb-3 border-b border-parchment-200">
            Order Summary
          </h2>

          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {items.map((item) => (
              <div
                key={`${item.productId}-${item.weight}`}
                className="flex items-center gap-3 text-sm"
              >
                <img
                  src={resolveImageUrl(item.image)}
                  alt={item.name}
                  className="w-14 h-14 rounded-xl object-cover border border-parchment-200 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-emerald-950 truncate">{item.name}</p>
                  <p className="text-xs text-emerald-800/70">
                    {item.weight} × {item.quantity}
                  </p>
                </div>
                <span className="font-bold text-emerald-950 shrink-0">
                  {formatINR(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-parchment-200 pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-emerald-800">
              <span>Subtotal</span>
              <span className="font-semibold">{formatINR(displaySubtotal)}</span>
            </div>
            <div className="flex justify-between text-emerald-800">
              <span>Delivery Charges</span>
              <span className="font-semibold">
                {displayDelivery === 0 ? 'FREE' : formatINR(displayDelivery)}
              </span>
            </div>
            <div className="flex justify-between text-lg font-bold text-emerald-950 pt-3 border-t border-parchment-200">
              <span>Grand Total</span>
              <span>{formatINR(displayTotal)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 px-6 rounded-2xl gold-gradient-bg text-emerald-950 font-bold text-base shadow-gold hover:brightness-105 disabled:opacity-60 transition-all flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" />
            {submitting
              ? 'Processing Order...'
              : paymentMethod === 'COD'
                ? `Place COD Order (${formatINR(displayTotal)})`
                : `Pay Securely (${formatINR(displayTotal)})`}
          </button>

          <div className="flex items-center justify-center gap-2 text-xs text-emerald-800/70">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <span>Prices & stock are server-verified before order confirmation</span>
          </div>
        </div>
      </form>
    </div>
  );
}
