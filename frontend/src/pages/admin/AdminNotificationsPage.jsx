import { useEffect, useState } from 'react';
import { Bell, CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDateTime } from '../../utils/format';

export default function AdminNotificationsPage() {
  const { showToast } = useToast();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadLogs = () => {
    setLoading(true);
    api
      .get('/admin/notifications')
      .then((res) => setLogs(res.data.notifications || []))
      .catch((err) => showToast(getErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRetry = async (orderMongoId) => {
    try {
      const { data } = await api.post(`/orders/admin/${orderMongoId}/resend-whatsapp`);
      if (data.whatsappNotification?.sent) {
        showToast('WhatsApp notification delivered!');
      } else {
        showToast(data.whatsappNotification?.error || 'Retry failed', 'error');
      }
      loadLogs();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-emerald-950">
            WhatsApp Owner Notifications
          </h1>
          <p className="text-sm text-emerald-800/75">
            Delivery audit log for official WhatsApp Business Cloud API notifications.
          </p>
        </div>
        <button
          type="button"
          onClick={loadLogs}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-900 text-gold-300 text-xs font-semibold"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Logs
        </button>
      </div>

      {loading ? (
        <div className="p-8 text-emerald-800">Loading WhatsApp delivery logs...</div>
      ) : logs.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 border border-parchment-200 text-center space-y-2">
          <Bell className="w-8 h-8 text-gold-600 mx-auto" />
          <p className="font-display text-2xl font-bold text-emerald-950">
            No Notifications Logged Yet
          </p>
          <p className="text-sm text-emerald-800/75">
            Automatic WhatsApp alerts appear here whenever an order is placed.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {logs.map((n) => (
            <div
              key={n._id}
              className="bg-white rounded-3xl p-5 border border-parchment-200 shadow-sm space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {n.status === 'Sent' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <XCircle className="w-5 h-5 text-spice-600" />
                  )}
                  <div>
                    <p className="font-bold text-emerald-950">
                      Order {n.orderId} → +{n.recipientPhone}
                    </p>
                    <p className="text-xs text-emerald-800/70">
                      Attempts: {n.attempts} • {formatDateTime(n.updatedAt)}
                      {n.providerMessageId ? ` • Message ID: ${n.providerMessageId}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      n.status === 'Sent'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-spice-500/15 text-spice-700'
                    }`}
                  >
                    {n.status}
                  </span>
                  {n.status !== 'Sent' && (
                    <button
                      type="button"
                      onClick={() => handleRetry(n.order)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-900 text-gold-300 text-xs font-semibold"
                    >
                      Retry Send
                    </button>
                  )}
                </div>
              </div>

              {n.errorMessage && (
                <div className="rounded-xl bg-spice-500/10 border border-spice-500/20 px-3.5 py-2 text-xs text-spice-700">
                  Error: {n.errorMessage}
                </div>
              )}

              <pre className="rounded-2xl bg-parchment-50 border border-parchment-200 p-4 text-xs text-emerald-950 whitespace-pre-wrap font-sans leading-relaxed">
                {n.messageBody}
              </pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
