import { useEffect, useState } from 'react';
import { Award, Calendar, Download, IndianRupee, ShoppingBag, TrendingUp } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatINR } from '../../utils/format';

export default function AdminReportsPage() {
  const { showToast } = useToast();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    api
      .get('/admin/reports')
      .then((res) => setReport(res.data))
      .catch((err) => showToast(getErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const response = await api.get('/admin/reports/export.csv', {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `ponpickle-orders-${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      showToast('Orders CSV report downloaded');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to export CSV'), 'error');
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-emerald-800">Generating PONPICKLE sales reports...</div>;
  }

  const s = report?.summary || {};
  const best = report?.bestSellingProducts || [];
  const daily = report?.dailyBreakdown || [];

  const cards = [
    { label: 'Daily Sales (Today)', value: formatINR(s.dailySales), sub: `${s.dailyOrders || 0} orders`, icon: Calendar },
    { label: 'Weekly Sales (7 Days)', value: formatINR(s.weeklySales), sub: `${s.weeklyOrders || 0} orders`, icon: TrendingUp },
    { label: 'Monthly Sales', value: formatINR(s.monthlySales), sub: `${s.monthlyOrders || 0} orders`, icon: IndianRupee },
    { label: 'Total Revenue', value: formatINR(s.totalRevenue), sub: `${s.totalOrders || 0} total orders`, icon: ShoppingBag },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-emerald-950">
            Sales & Revenue Reports
          </h1>
          <p className="text-sm text-emerald-800/75">
            Track daily, weekly, and monthly sales, best-selling pickles, and download CSV exports.
          </p>
        </div>

        <button
          type="button"
          disabled={exporting}
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl gold-gradient-bg text-emerald-950 font-bold text-sm shadow-gold hover:brightness-105 disabled:opacity-60"
        >
          <Download className="w-4 h-4" />
          {exporting ? 'Exporting...' : 'Export Orders CSV'}
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="bg-white rounded-2xl p-5 border border-parchment-200 shadow-sm space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800/70">
                  {c.label}
                </span>
                <Icon className="w-4 h-4 text-gold-700" />
              </div>
              <p className="text-2xl sm:text-3xl font-bold text-emerald-950">{c.value}</p>
              <p className="text-xs text-emerald-700 font-medium">{c.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Best-Selling Products */}
        <div className="lg:col-span-6 bg-white rounded-3xl p-6 border border-parchment-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-gold-600" />
            <h2 className="font-display text-2xl font-bold text-emerald-950">
              Best-Selling Pickles
            </h2>
          </div>

          {best.length === 0 ? (
            <p className="text-sm text-emerald-800/60 py-6">No product sales recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {best.map((item, idx) => (
                <div
                  key={item._id || idx}
                  className="p-3.5 rounded-2xl bg-parchment-50 border border-parchment-200 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-bold text-sm text-emerald-950">
                      #{idx + 1} {item.productName}
                    </p>
                    <p className="text-xs text-emerald-800/75">{item.unitsSold} jar(s) sold</p>
                  </div>
                  <span className="font-bold text-emerald-950">{formatINR(item.revenue)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Daily Breakdown */}
        <div className="lg:col-span-6 bg-white rounded-3xl p-6 border border-parchment-200 shadow-sm space-y-4">
          <h2 className="font-display text-2xl font-bold text-emerald-950">
            Last 30 Days Breakdown
          </h2>

          {daily.length === 0 ? (
            <p className="text-sm text-emerald-800/60 py-6">No recent daily sales yet.</p>
          ) : (
            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-parchment-200 text-xs uppercase text-emerald-800/70">
                    <th className="py-2.5 pr-4">Date</th>
                    <th className="py-2.5 pr-4">Orders</th>
                    <th className="py-2.5 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-parchment-200">
                  {daily.map((d) => (
                    <tr key={d.date}>
                      <td className="py-2.5 pr-4 font-medium">{d.date}</td>
                      <td className="py-2.5 pr-4">{d.orders}</td>
                      <td className="py-2.5 text-right font-bold">{formatINR(d.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
