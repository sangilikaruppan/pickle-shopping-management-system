import { useEffect, useState } from 'react';
import { Eye, Mail, MapPin, Phone, Search, X } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, formatINR } from '../../utils/format';

export default function AdminCustomersPage() {
  const { showToast } = useToast();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedDetail, setSelectedDetail] = useState(null);

  const loadCustomers = () => {
    setLoading(true);
    api
      .get('/admin/customers', { params: { search: search.trim() || undefined } })
      .then((res) => setCustomers(res.data.customers || []))
      .catch((err) => showToast(getErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCustomers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCustomer = async (id) => {
    try {
      const { data } = await api.get(`/admin/customers/${id}`);
      setSelectedDetail(data);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const formatAddr = (a) =>
    a
      ? [a.houseName, a.street, a.area, a.city, a.district, a.state, a.pincode]
          .filter(Boolean)
          .join(', ')
      : '—';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-emerald-950">
          Customer Directory
        </h1>
        <p className="text-sm text-emerald-800/75">
          View customer contact details, delivery addresses, order count, and purchase history.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadCustomers();
        }}
        className="bg-white rounded-2xl p-4 border border-parchment-200 shadow-sm flex gap-3"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-emerald-700/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer name, mobile, or email..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-parchment-50 border border-parchment-300 text-sm"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-emerald-900 text-gold-300 text-sm font-semibold"
        >
          Search
        </button>
      </form>

      <div className="bg-white rounded-3xl border border-parchment-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-emerald-800">Loading customers...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="bg-parchment-100/80 border-b border-parchment-200 text-xs uppercase text-emerald-800/80">
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Delivery Address</th>
                  <th className="py-3.5 px-4">Total Orders</th>
                  <th className="py-3.5 px-4">Total Spent</th>
                  <th className="py-3.5 px-4 text-right">History</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-parchment-200">
                {customers.map((c) => (
                  <tr key={c._id} className="hover:bg-parchment-50/70">
                    <td className="py-3.5 px-4 font-bold text-emerald-950">{c.name}</td>
                    <td className="py-3.5 px-4 text-xs space-y-0.5">
                      <p className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-gold-700" />
                        {c.mobile}
                      </p>
                      {c.email && (
                        <p className="flex items-center gap-1.5 text-emerald-800/75">
                          <Mail className="w-3.5 h-3.5 text-gold-700" />
                          {c.email}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-emerald-800/85 max-w-xs">
                      {formatAddr(c.latestAddress)}
                    </td>
                    <td className="py-3.5 px-4 font-bold">{c.totalOrders}</td>
                    <td className="py-3.5 px-4 font-bold text-emerald-950">
                      {formatINR(c.totalSpent)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openCustomer(c._id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-900 text-gold-300 text-xs font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Orders
                      </button>
                    </td>
                  </tr>
                ))}
                {customers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-emerald-800/60">
                      No customers found yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Customer Orders Modal */}
      {selectedDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-emerald-950/75 backdrop-blur-sm">
          <div className="bg-white rounded-[2rem] max-w-2xl w-full p-6 sm:p-8 border border-gold-500/40 shadow-2xl max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-start justify-between border-b border-parchment-200 pb-4">
              <div>
                <h2 className="font-display text-3xl font-bold text-emerald-950">
                  {selectedDetail.customer.name}
                </h2>
                <p className="text-xs text-emerald-800/75 mt-1">
                  {selectedDetail.customer.mobile}
                  {selectedDetail.customer.email ? ` • ${selectedDetail.customer.email}` : ''}
                </p>
              </div>
              <button onClick={() => setSelectedDetail(null)} className="p-1 text-emerald-800">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-parchment-50 p-4 border border-parchment-200 text-xs flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-gold-700 shrink-0 mt-0.5" />
              <span>{formatAddr(selectedDetail.customer.latestAddress)}</span>
            </div>

            <div className="space-y-3">
              <h3 className="font-display text-xl font-bold text-emerald-950">
                Previous Orders ({selectedDetail.orders.length})
              </h3>
              {selectedDetail.orders.map((o) => (
                <div
                  key={o._id}
                  className="rounded-2xl border border-parchment-200 p-4 flex flex-wrap items-center justify-between gap-3 text-sm"
                >
                  <div>
                    <p className="font-bold text-emerald-950">{o.orderId}</p>
                    <p className="text-xs text-emerald-800/75">{formatDateTime(o.createdAt)}</p>
                    <p className="text-xs text-emerald-900 mt-1">
                      {o.items.map((i) => `${i.productName} (${i.weight} × ${i.quantity})`).join(', ')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{formatINR(o.grandTotal)}</p>
                    <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-parchment-100 text-xs font-semibold">
                      {o.orderStatus}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
