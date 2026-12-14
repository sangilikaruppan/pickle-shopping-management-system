import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, PackageSearch, ShoppingBag, MapPin, CreditCard } from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { formatDateTime, formatINR, resolveImageUrl } from '../utils/format';

export default function OrderSuccessPage() {
  const { orderId } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!location.state?.order);
  const [error, setError] = useState('');

  useEffect(() => {
    if (order) return;
    api
      .get(`/orders/public/${orderId}`)
      .then((res) => setOrder(res.data.order))
      .catch((err) => setError(getErrorMessage(err, 'Unable to load order details.')))
      .finally(() => setLoading(false));
  }, [orderId, order]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center text-emerald-800">
        Loading your order confirmation...
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-emerald-950">Order Not Found</h1>
        <p className="text-sm text-emerald-800/75">{error}</p>
        <Link
          to="/track-order"
          className="inline-block px-6 py-2.5 rounded-full bg-emerald-900 text-gold-300 font-semibold text-sm"
        >
          Go to Order Tracking
        </Link>
      </div>
    );
  }

  const addr = order.shippingAddress || {};

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="bg-white rounded-[2rem] border border-gold-500/40 shadow-luxury overflow-hidden">
        {/* Top Banner */}
        <div className="emerald-pattern text-parchment-50 px-6 sm:px-10 py-10 text-center border-b border-gold-500/30">
          <div className="w-16 h-16 mx-auto rounded-full bg-gold-500 text-emerald-950 flex items-center justify-center shadow-gold mb-4">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <span className="text-xs font-bold uppercase tracking-[0.22em] text-gold-300">
            Thank You for Choosing PONPICKLE
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold mt-2">
            Order Placed Successfully!
          </h1>
          <p className="text-sm text-parchment-200/85 mt-2">
            Order ID:{' '}
            <strong className="text-gold-300 tracking-wider select-all">{order.orderId}</strong> •{' '}
            {formatDateTime(order.createdAt)}
          </p>
        </div>

        <div className="p-6 sm:p-10 space-y-8">
          {/* Customer & Payment */}
          <div className="grid sm:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-parchment-50 border border-parchment-200 p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-700">
                <MapPin className="w-4 h-4" />
                Customer & Delivery Details
              </div>
              <p className="font-bold text-emerald-950">{order.customerInfo?.name}</p>
              <p className="text-sm text-emerald-800">Mobile: {order.customerInfo?.mobile}</p>
              {order.customerInfo?.email && (
                <p className="text-sm text-emerald-800">Email: {order.customerInfo.email}</p>
              )}
              <p className="text-sm text-emerald-800/85 pt-1 leading-relaxed">
                {[
                  addr.houseName,
                  addr.street,
                  addr.area,
                  addr.city,
                  addr.district,
                  addr.state,
                  addr.pincode ? `PIN: ${addr.pincode}` : '',
                ]
                  .filter(Boolean)
                  .join(', ')}
              </p>
            </div>

            <div className="rounded-2xl bg-parchment-50 border border-parchment-200 p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-700">
                <CreditCard className="w-4 h-4" />
                Payment & Status
              </div>
              <p className="text-sm text-emerald-900">
                Order Status: <strong className="text-emerald-950">{order.orderStatus}</strong>
              </p>
              <p className="text-sm text-emerald-900">
                Payment Method:{' '}
                <strong>
                  {order.paymentMethod === 'ONLINE' ? 'Online (Razorpay)' : 'Cash on Delivery (COD)'}
                </strong>
              </p>
              <p className="text-sm text-emerald-900">
                Payment Status: <strong>{order.paymentStatus}</strong>
              </p>
              <p className="text-xl font-bold text-emerald-950 pt-2">
                Total Amount: {formatINR(order.grandTotal)}
              </p>
            </div>
          </div>

          {/* Items */}
          <div>
            <h2 className="font-display text-2xl font-bold text-emerald-950 mb-4">
              Ordered Pickles
            </h2>
            <div className="divide-y divide-parchment-200 border border-parchment-200 rounded-2xl overflow-hidden">
              {order.items.map((item, idx) => (
                <div
                  key={`${item.product}-${item.weight}-${idx}`}
                  className="p-4 flex items-center gap-4 bg-white"
                >
                  <img
                    src={resolveImageUrl(item.productImage)}
                    alt={item.productName}
                    className="w-16 h-16 rounded-xl object-cover border border-parchment-200 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-emerald-950">{item.productName}</p>
                    <p className="text-xs text-emerald-800/75 mt-0.5">
                      Weight: {item.weight} • Quantity: {item.quantity} • Unit Price:{' '}
                      {formatINR(item.unitPrice)}
                    </p>
                  </div>
                  <span className="font-bold text-emerald-950 shrink-0">
                    {formatINR(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Totals */}
          <div className="rounded-2xl bg-parchment-50 border border-parchment-200 p-5 space-y-2 text-sm max-w-sm ml-auto">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-semibold">{formatINR(order.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Delivery Charges</span>
              <span className="font-semibold">
                {order.deliveryCharge === 0 ? 'FREE' : formatINR(order.deliveryCharge)}
              </span>
            </div>
            <div className="flex justify-between text-base font-bold text-emerald-950 pt-2 border-t border-parchment-200">
              <span>Grand Total</span>
              <span>{formatINR(order.grandTotal)}</span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap justify-center gap-4 pt-2">
            <Link
              to={`/track-order?orderId=${encodeURIComponent(order.orderId)}&mobile=${encodeURIComponent(
                order.customerInfo?.mobile || ''
              )}`}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-emerald-900 text-gold-300 font-semibold text-sm hover:bg-emerald-800"
            >
              <PackageSearch className="w-4 h-4" />
              Track This Order
            </Link>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full gold-gradient-bg text-emerald-950 font-bold text-sm shadow-gold"
            >
              <ShoppingBag className="w-4 h-4" />
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
