import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, BellRing } from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatINR } from '../../utils/format';
import { Badge, Button, Card, EmptyState, SkeletonCard } from '../../components/common/UI';

const FILTERS = [
  { key: 'all', label: 'All Pending' },
  { key: 'no_advance', label: 'No Advance Paid' },
  { key: 'failed', label: 'Failed Attempts' },
  { key: 'partial', label: 'Partially Paid' },
  { key: 'remaining_pending', label: 'Remaining Balance Due' },
  { key: 'overdue', label: 'Overdue' },
];

export const AdminPendingPayments = () => {
  const [filter, setFilter] = useState('all');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [remindingId, setRemindingId] = useState(null);
  const toast = useToast();

  const fetchItems = useCallback(() => {
    setLoading(true);
    api
      .get('/admin/pending-payments', { params: { filter } })
      .then(({ data }) => setItems(data.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [filter]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const sendReminder = async (bookingId) => {
    setRemindingId(bookingId);
    try {
      const { data } = await api.post(`/admin/pending-payments/${bookingId}/remind`);
      toast.success(data.message);
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setRemindingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-bold text-[#3D0E1B]">Pending Payments</h2>
        <p className="text-sm text-[#6E5A52]">
          Monitor unpaid advances, partial balances, failed attempts, and overdue deadlines.
        </p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
              filter === f.key
                ? 'bg-[#5A1828] text-[#FAF6F0] border-[#C8A253]'
                : 'bg-white text-[#2B211E] border-[#EFE7DA] hover:bg-[#EFE7DA]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonCard />
      ) : items.length === 0 ? (
        <EmptyState
          icon={AlertCircle}
          title="No pending payments in this category"
          description="All active bookings under this filter are settled."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF6F0] text-xs uppercase text-[#6E5A52] border-b border-[#EFE7DA]">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Booking ID</th>
                  <th className="px-4 py-3">Occasion Date</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Paid</th>
                  <th className="px-4 py-3">Remaining</th>
                  <th className="px-4 py-3">Deadline</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE7DA]">
                {items.map((b) => (
                  <tr key={b._id} className="hover:bg-[#FAF6F0]/50">
                    <td className="px-4 py-3 text-xs">
                      <div className="font-semibold text-[#3D0E1B]">{b.contactInfo?.fullName}</div>
                      <div className="text-[#6E5A52]">{b.contactInfo?.phone}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <Link to={`/admin/bookings/${b._id}`} className="font-mono font-bold text-[#5A1828] hover:underline">
                        {b.bookingCode}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-xs">{formatDate(b.eventDate)}</td>
                    <td className="px-4 py-3 text-xs font-semibold">{formatINR(b.pricing?.confirmedTotalPaise)}</td>
                    <td className="px-4 py-3 text-xs text-emerald-700 font-semibold">
                      {formatINR(b.pricing?.amountPaidPaise)}
                    </td>
                    <td className="px-4 py-3 text-xs font-bold text-[#5A1828]">
                      {formatINR(b.pricing?.remainingBalancePaise)}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className={b.isOverdue ? 'text-rose-700 font-bold' : 'text-[#6E5A52]'}>
                        {formatDate(b.paymentDeadline)} {b.isOverdue ? '(Overdue)' : ''}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge status={b.paymentStatus} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        loading={remindingId === b._id}
                        onClick={() => sendReminder(b._id)}
                      >
                        <BellRing className="w-3.5 h-3.5" /> Remind
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
};
