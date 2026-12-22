import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Download, History } from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatINR, resolveAssetUrl } from '../../utils/format';
import { Badge, Button, Card, EmptyState, SkeletonCard } from '../../components/common/UI';

export const OccasionHistory = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    api
      .get('/bookings/history')
      .then(({ data }) => setHistory(data.history || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const downloadInvoice = async (invoiceId, num) => {
    try {
      const res = await api.get(`/payments/invoices/${invoiceId}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${num}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  if (loading) return <SkeletonCard />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-bold text-[#3D0E1B]">Occasion History</h2>
        <p className="text-sm text-[#6E5A52]">
          Archive of your confirmed &amp; completed VELORA celebrations, payments, photographs, and invoices.
        </p>
      </div>

      {history.length === 0 ? (
        <EmptyState
          icon={History}
          title="No confirmed or past occasions yet"
          description="Once your bookings are accepted and confirmed, they will appear here with event photos and invoices."
        />
      ) : (
        <div className="space-y-5">
          {history.map((item) => (
            <Card key={item._id} className="p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#5A1828]">{item.bookingCode}</span>
                    <Badge status={item.status} />
                  </div>
                  <h3 className="font-serif text-2xl font-bold text-[#3D0E1B] mt-1">
                    {item.occasionName} — {item.packageSnapshot?.name}
                  </h3>
                  <div className="text-xs text-[#6E5A52] flex flex-wrap gap-4 mt-1">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" /> Event: {formatDate(item.eventDate)}
                    </span>
                    <span>Booked on: {formatDate(item.createdAt)}</span>
                    <span>Location: {item.eventLocation}</span>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs text-[#6E5A52]">Total Cost</div>
                  <div className="text-xl font-bold text-[#3D0E1B]">
                    {formatINR(item.pricing?.confirmedTotalPaise)}
                  </div>
                  <div className="text-xs text-emerald-700">
                    Paid: {formatINR(item.pricing?.amountPaidPaise)}
                  </div>
                </div>
              </div>

              {item.eventPhotos?.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                  {item.eventPhotos.map((p, idx) => (
                    <img
                      key={idx}
                      src={resolveAssetUrl(p.url)}
                      alt={p.caption || 'Event photo'}
                      className="h-28 w-full object-cover rounded-xl border border-[#EFE7DA]"
                    />
                  ))}
                </div>
              )}

              <div className="pt-3 border-t border-[#EFE7DA] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {(item.invoices || []).map((inv) => (
                    <Button
                      key={inv._id}
                      size="sm"
                      variant="outline"
                      onClick={() => downloadInvoice(inv._id, inv.invoiceNumber)}
                    >
                      <Download className="w-3.5 h-3.5" /> {inv.invoiceNumber}
                    </Button>
                  ))}
                </div>
                <Link
                  to={`/customer/bookings/${item._id}`}
                  className="text-xs font-semibold text-[#5A1828] hover:underline"
                >
                  View Full Record →
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
