import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  IndianRupee,
  Package,
  ShoppingBag,
  TrendingUp,
  Users,
  XCircle,
} from 'lucide-react';
import { api } from '../../services/api';
import { formatDateTime, formatINR } from '../../utils/format';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-64 bg-parchment-200 rounded-xl animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-28 bg-parchment-200 rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const series = data?.monthlySeries || [];
  const maxRev = Math.max(1, ...series.map((s) => s.revenue));

  const cards = [
    { label: 'Total Revenue', value: formatINR(kpis.totalRevenue), icon: IndianRupee, accent: 'bg-emerald-900 text-gold-300' },
    { label: 'Monthly Sales', value: formatINR(kpis.monthlySales), icon: TrendingUp, accent: 'bg-gold-500 text-emerald-950' },
    { label: 'Total Orders', value: kpis.totalOrders ?? 0, icon: ShoppingBag, accent: 'bg-emerald-800 text-parchment-50' },
    { label: "Today's Orders", value: kpis.todaysOrders ?? 0, icon: Calendar, accent: 'bg-parchment-200 text-emerald-950' },
    { label: 'Pending Orders', value: kpis.pendingOrders ?? 0, icon: Clock, accent: 'bg-gold-200 text-emerald-950' },
    { label: 'Completed Orders', value: kpis.completedOrders ?? 0, icon: CheckCircle2, accent: 'bg-emerald-100 text-emerald-900' },
    { label: 'Total Products', value: kpis.totalProducts ?? 0, icon: Package, accent: 'bg-parchment-200 text-emerald-950' },
    { label: 'Total Customers', value: kpis.totalCustomers ?? 0, icon: Users, accent: 'bg-emerald-100 text-emerald-900' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-emerald-950">
            Dashboard Overview
          </h1>
          <p className="text-sm text-emerald-800/75">
            Real-time snapshot of PONPICKLE orders, inventory health, and revenue.
          </p>
        </div>
        <Link
          to="/admin/products"
          className="px-5 py-2.5 rounded-xl gold-gradient-bg text-emerald-950 font-bold text-sm shadow-gold"
        >
          + Manage Pickles
        </Link>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl p-5 border border-parchment-200 shadow-sm flex items-start justify-between gap-3"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800/70">
                  {card.label}
                </p>
                <p className="text-2xl sm:text-3xl font-bold text-emerald-950 mt-2">
                  {card.value}
                </p>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.accent}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Sales Chart & Inventory Alerts */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Monthly Revenue Chart */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-parchment-200 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-emerald-950">
                Monthly Sales Trend
              </h2>
              <p className="text-xs text-emerald-800/70">Revenue across recent months</p>
            </div>
            <Link to="/admin/reports" className="text-xs font-semibold text-gold-700 hover:underline">
              Full Reports →
            </Link>
          </div>

          {series.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-sm text-emerald-800/60 bg-parchment-50 rounded-2xl">
              Sales chart will populate automatically as orders arrive.
            </div>
          ) : (
            <div className="h-56 flex items-end gap-4 pt-6 pb-2 px-2 bg-parchment-50/70 rounded-2xl border border-parchment-200">
              {series.map((bar) => {
                const heightPct = Math.max(10, Math.round((bar.revenue / maxRev) * 100));
                return (
                  <div key={bar.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                    <span className="text-[11px] font-bold text-emerald-950">
                      {formatINR(bar.revenue)}
                    </span>
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full max-w-[48px] rounded-t-xl bg-gradient-to-t from-emerald-900 to-gold-500 transition-all"
                      title={`${bar.label}: ${formatINR(bar.revenue)} (${bar.orders} orders)`}
                    />
                    <span className="text-[11px] font-medium text-emerald-800/80 text-center">
                      {bar.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Low Stock & Out of Stock Alerts */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-parchment-200 shadow-sm space-y-5">
          <h2 className="font-display text-2xl font-bold text-emerald-950">Inventory Alerts</h2>

          <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
            {(data?.outOfStockProducts || []).map((p) => (
              <div
                key={p._id}
                className="flex items-start gap-3 p-3 rounded-2xl bg-spice-500/10 border border-spice-500/25 text-xs"
              >
                <XCircle className="w-4 h-4 text-spice-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-spice-700">{p.name} — Out of Stock</p>
                  <p className="text-spice-700/80">{p.category}</p>
                </div>
              </div>
            ))}

            {(data?.lowStockAlerts || []).map((p) => (
              <div
                key={p._id}
                className="flex items-start gap-3 p-3 rounded-2xl bg-gold-100 border border-gold-300 text-xs"
              >
                <AlertTriangle className="w-4 h-4 text-gold-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-emerald-950">{p.name} — Low Stock</p>
                  <p className="text-emerald-800/80">
                    {p.lowWeights.map((w) => `${w.weight}: ${w.stock} left`).join(' • ')}
                  </p>
                </div>
              </div>
            ))}

            {!data?.outOfStockProducts?.length && !data?.lowStockAlerts?.length && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
                All pickle varieties are well-stocked!
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="bg-white rounded-3xl p-6 border border-parchment-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-2xl font-bold text-emerald-950">Recent Orders</h2>
          <Link to="/admin/orders" className="text-xs font-semibold text-gold-700 hover:underline">
            Manage All Orders →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-parchment-200 text-xs uppercase text-emerald-800/70">
                <th className="py-3 pr-4">Order ID</th>
                <th className="py-3 pr-4">Customer</th>
                <th className="py-3 pr-4">Total</th>
                <th className="py-3 pr-4">Payment</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-parchment-200">
              {(data?.recentOrders || []).map((o) => (
                <tr key={o._id} className="hover:bg-parchment-50">
                  <td className="py-3 pr-4 font-bold text-emerald-950">{o.orderId}</td>
                  <td className="py-3 pr-4">
                    <p className="font-medium text-emerald-950">{o.customerInfo?.name}</p>
                    <p className="text-xs text-emerald-800/70">{o.customerInfo?.mobile}</p>
                  </td>
                  <td className="py-3 pr-4 font-bold">{formatINR(o.grandTotal)}</td>
                  <td className="py-3 pr-4 text-xs">
                    {o.paymentMethod} ({o.paymentStatus})
                  </td>
                  <td className="py-3 pr-4">
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-parchment-100 text-emerald-950">
                      {o.orderStatus}
                    </span>
                  </td>
                  <td className="py-3 text-xs text-emerald-800/75">{formatDateTime(o.createdAt)}</td>
                </tr>
              ))}
              {!data?.recentOrders?.length && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-emerald-800/60">
                    No customer orders placed yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
