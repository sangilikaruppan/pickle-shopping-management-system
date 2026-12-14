import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  MessageSquare,
  RefreshCw,
  Search,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, formatINR } from '../../utils/format';

const STATUS_OPTIONS = [
  'Order Placed',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export default function AdminOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [updating, setUpdating] = useState(false);

  const loadOrders = () => {
    setLoading(true);
    api
      .get('/orders/admin/all', {
        params: {
          search: search.trim() || undefined,
          status: statusFilter || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        },
      })
      .then((res) => setOrders(res.data.orders || []))
      .catch((err) => showToast(getErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, startDate, endDate]);

  const handleStatusUpdate = async (orderId, status, note = '') => {
    setUpdating(true);
    try {
      const { data } = await api.patch(`/orders/admin/${orderId}/status`, { status, note });
      showToast(`Order updated to "${status}"`);
      setSelectedOrder(data.order);
      loadOrders();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setUpdating(false);
    }
  };

  const handleResendWhatsApp = async (orderId) => {
    setUpdating(true);
    try {
      const { data } = await api.post(`/orders/admin/${orderId}/resend-whatsapp`);
      setSelectedOrder(data.order);
      if (data.whatsappNotification?.sent) {
        showToast('WhatsApp notification sent to owner!');
      } else {
        showToast(
          data.whatsappNotification?.error || 'WhatsApp delivery failed',
          'error'
        );
      }
      loadOrders();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setUpdating(false);
    }
  };

  const badgeClass = (status) => {
    if (status === 'Cancelled') return 'bg-spice-500/15 text-spice-700';
    if (status === 'Delivered') return 'bg-emerald-100 text-emerald-800';
    if (status === 'Shipped') return 'bg-blue-100 text-blue-800';
    if (status === 'Confirmed' || status === 'Processing') return 'bg-gold-200 text-emerald-950';
    return 'bg-parchment-200 text-emerald-900';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-emerald-950">
          Order Management
        </h1>
        <p className="text-sm text-emerald-800/75">
          Accept, process, ship, deliver, or cancel orders (cancelling automatically restores stock).
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 border border-parchment-200 shadow-sm grid md:grid-cols-12 gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadOrders();
          }}
          className="md:col-span-5 relative"
        >
          <Search className="w-4 h-4 text-emerald-700/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order ID, Mobile, or Customer Name..."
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
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="md:col-span-3 rounded-xl border border-parchment-300 bg-parchment-50 px-3 py-2.5 text-sm"
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="md:col-span-2 rounded-xl border border-parchment-300 bg-parchment-50 px-3 py-2.5 text-sm"
          aria-label="Start date"
        />
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="md:col-span-2 rounded-xl border border-parchment-300 bg-parchment-50 px-3 py-2.5 text-sm"
          aria-label="End date"
        />
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-3xl border border-parchment-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-emerald-800">Loading orders...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="bg-parchment-100/80 border-b border-parchment-200 text-xs uppercase text-emerald-800/80">
                  <th className="py-3.5 px-4">Order ID & Date</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Items</th>
                  <th className="py-3.5 px-4">Total</th>
                  <th className="py-3.5 px-4">Payment</th>
                  <th className="py-3.5 px-4">Order Status</th>
                  <th className="py-3.5 px-4">WhatsApp</th>
                  <th className="py-3.5 px-4 text-right">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-parchment-200">
                {orders.map((o) => (
                  <tr key={o._id} className="hover:bg-parchment-50/70">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-emerald-950">{o.orderId}</p>
                      <p className="text-xs text-emerald-800/70">{formatDateTime(o.createdAt)}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-emerald-950">{o.customerInfo?.name}</p>
                      <p className="text-xs text-emerald-800/75">{o.customerInfo?.mobile}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-emerald-900">
                      {(o.items || []).map((i, idx) => (
                        <div key={idx}>
                          {i.productName} ({i.weight} × {i.quantity})
                        </div>
                      ))}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-emerald-950">
                      {formatINR(o.grandTotal)}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <span className="font-semibold">{o.paymentMethod}</span>
                      <span className="block text-emerald-800/70">{o.paymentStatus}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${badgeClass(
                          o.orderStatus
                        )}`}
                      >
                        {o.orderStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold ${
                          o.whatsappNotificationStatus === 'Sent'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-gold-100 text-gold-800'
                        }`}
                      >
                        {o.whatsappNotificationStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(o)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-900 text-gold-300 text-xs font-semibold hover:bg-emerald-800"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-emerald-800/60">
                      No orders match the current filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Complete Order Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-emerald-950/75 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-[2rem] max-w-3xl w-full p-6 sm:p-8 border border-gold-500/40 shadow-2xl my-8 max-h-[90vh] overflow-y-auto space-y-6">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-parchment-200">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-gold-700">
                  Order Details
                </span>
                <h2 className="font-display text-3xl font-bold text-emerald-950">
                  {selectedOrder.orderId}
                </h2>
                <p className="text-xs text-emerald-800/75">
                  Placed: {formatDateTime(selectedOrder.createdAt)}
                </p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 text-emerald-800 hover:bg-parchment-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Customer & Delivery */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-parchment-50 p-4 border border-parchment-200 space-y-1 text-sm">
                <p className="text-xs font-bold uppercase text-gold-700">Customer & Address</p>
                <p className="font-bold text-emerald-950">{selectedOrder.customerInfo?.name}</p>
                <p>Mobile: {selectedOrder.customerInfo?.mobile}</p>
                {selectedOrder.customerInfo?.email && (
                  <p>Email: {selectedOrder.customerInfo.email}</p>
                )}
                <p className="text-xs text-emerald-800/85 pt-1 leading-relaxed">
                  {[
                    selectedOrder.shippingAddress?.houseName,
                    selectedOrder.shippingAddress?.street,
                    selectedOrder.shippingAddress?.area,
                    selectedOrder.shippingAddress?.city,
                    selectedOrder.shippingAddress?.district,
                    selectedOrder.shippingAddress?.state,
                    selectedOrder.shippingAddress?.pincode,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </p>
                {selectedOrder.shippingAddress?.deliveryInstructions && (
                  <p className="text-xs italic text-emerald-800">
                    Note: {selectedOrder.shippingAddress.deliveryInstructions}
                  </p>
                )}
              </div>

              <div className="rounded-2xl bg-parchment-50 p-4 border border-parchment-200 space-y-1.5 text-sm">
                <p className="text-xs font-bold uppercase text-gold-700">Payment & Notification</p>
                <p>
                  Method: <strong>{selectedOrder.paymentMethod}</strong> ({selectedOrder.paymentStatus})
                </p>
                {selectedOrder.razorpayPaymentId && (
                  <p className="text-xs">Razorpay Payment ID: {selectedOrder.razorpayPaymentId}</p>
                )}
                <p>
                  Order Status: <strong>{selectedOrder.orderStatus}</strong>
                </p>
                <div className="pt-1 flex items-center justify-between gap-2">
                  <span className="text-xs">
                    WhatsApp: <strong>{selectedOrder.whatsappNotificationStatus}</strong>
                  </span>
                  {!selectedOrder.whatsappNotificationSent && (
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => handleResendWhatsApp(selectedOrder._id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-900 text-gold-300 text-xs font-semibold"
                    >
                      <MessageSquare className="w-3 h-3" />
                      Retry WhatsApp
                    </button>
                  )}
                </div>
                {selectedOrder.whatsappLastError && (
                  <p className="text-[11px] text-spice-600">{selectedOrder.whatsappLastError}</p>
                )}
              </div>
            </div>

            {/* Line Items */}
            <div className="border border-parchment-200 rounded-2xl overflow-hidden">
              <table className="w-full text-sm text-left">
                <thead className="bg-parchment-100 text-xs uppercase text-emerald-800">
                  <tr>
                    <th className="py-2.5 px-4">Product</th>
                    <th className="py-2.5 px-4">Weight</th>
                    <th className="py-2.5 px-4">Qty</th>
                    <th className="py-2.5 px-4">Unit Price</th>
                    <th className="py-2.5 px-4 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-parchment-200">
                  {selectedOrder.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 px-4 font-semibold">{item.productName}</td>
                      <td className="py-2.5 px-4">{item.weight}</td>
                      <td className="py-2.5 px-4">{item.quantity}</td>
                      <td className="py-2.5 px-4">{formatINR(item.unitPrice)}</td>
                      <td className="py-2.5 px-4 text-right font-bold">
                        {formatINR(item.lineTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="bg-parchment-50 p-4 border-t border-parchment-200 flex flex-col items-end space-y-1 text-sm">
                <div>Subtotal: {formatINR(selectedOrder.subtotal)}</div>
                <div>Delivery Charge: {formatINR(selectedOrder.deliveryCharge)}</div>
                <div className="text-base font-bold text-emerald-950">
                  Grand Total: {formatINR(selectedOrder.grandTotal)}
                </div>
              </div>
            </div>

            {/* Owner Status Actions */}
            <div className="space-y-2 pt-2 border-t border-parchment-200">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                Owner Order Actions
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={updating || selectedOrder.orderStatus === 'Cancelled'}
                  onClick={() => handleStatusUpdate(selectedOrder._id, 'Confirmed', 'Accepted by owner')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-900 text-gold-300 text-xs font-semibold hover:bg-emerald-800 disabled:opacity-40"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Accept Order
                </button>
                <button
                  type="button"
                  disabled={updating || selectedOrder.orderStatus === 'Cancelled'}
                  onClick={() => handleStatusUpdate(selectedOrder._id, 'Processing')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gold-200 text-emerald-950 text-xs font-semibold hover:bg-gold-300 disabled:opacity-40"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Processing
                </button>
                <button
                  type="button"
                  disabled={updating || selectedOrder.orderStatus === 'Cancelled'}
                  onClick={() => handleStatusUpdate(selectedOrder._id, 'Shipped')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-40"
                >
                  <Truck className="w-3.5 h-3.5" />
                  Mark Shipped
                </button>
                <button
                  type="button"
                  disabled={updating || selectedOrder.orderStatus === 'Cancelled'}
                  onClick={() => handleStatusUpdate(selectedOrder._id, 'Delivered')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-40"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Mark Delivered
                </button>
                <button
                  type="button"
                  disabled={
                    updating ||
                    selectedOrder.orderStatus === 'Cancelled' ||
                    selectedOrder.orderStatus === 'Delivered'
                  }
                  onClick={() =>
                    handleStatusUpdate(selectedOrder._id, 'Cancelled', 'Cancelled/Rejected by owner')
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-spice-600 text-white text-xs font-semibold hover:bg-spice-700 disabled:opacity-40"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Reject / Cancel Order
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
