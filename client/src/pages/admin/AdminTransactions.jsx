import { useEffect, useState } from 'react';
import { CreditCard, Search } from 'lucide-react';
import { api } from '../../services/api';
import { formatDateTime, formatINR } from '../../utils/format';
import { Badge, Card, EmptyState, Pagination, SkeletonCard } from '../../components/common/UI';

const STATUSES = ['All', 'Successful', 'Failed', 'Pending', 'Refunded'];

export const AdminTransactions = () => {
  const [status, setStatus] = useState('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get('/admin/transactions', { params: { status, search, page, limit: 20 } })
      .then(({ data }) => {
        setItems(data.items || []);
        setPagination(data.pagination || { page: 1, totalPages: 1 });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [status, search, page]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-bold text-[#3D0E1B]">Transactions Ledger</h2>
        <p className="text-sm text-[#6E5A52]">
          Complete Razorpay transaction audit log across all bookings.
        </p>
      </div>

      <Card className="p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#6E5A52] absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by Transaction ID, Razorpay Order ID, or Payment ID..."
            className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl pl-10 pr-4 py-2 text-sm outline-none"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto">
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => {
                setStatus(s);
                setPage(1);
              }}
              className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                status === s
                  ? 'bg-[#5A1828] text-[#FAF6F0] border-[#C8A253]'
                  : 'bg-[#FAF6F0] text-[#2B211E] border-[#EFE7DA]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </Card>

      {loading ? (
        <SkeletonCard />
      ) : items.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No transactions found"
          description="Razorpay payment records will appear here once initiated."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF6F0] text-xs uppercase text-[#6E5A52] border-b border-[#EFE7DA]">
                <tr>
                  <th className="px-4 py-3">Txn Code</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Booking</th>
                  <th className="px-4 py-3">Razorpay Ref</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE7DA]">
                {items.map((t) => (
                  <tr key={t._id} className="hover:bg-[#FAF6F0]/50">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[#3D0E1B]">
                      {t.transactionCode}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-semibold">{t.customer?.fullName}</div>
                      <div className="text-[#6E5A52]">{t.customer?.email}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-mono font-bold text-[#5A1828]">{t.booking?.bookingCode}</div>
                      <div className="text-[#6E5A52]">{t.booking?.occasionName}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#6E5A52]">
                      {t.razorpayPaymentId || t.razorpayOrderId}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#6E5A52]">
                      {formatDateTime(t.paidAt || t.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-bold text-[#3D0E1B]">{formatINR(t.amountPaise)}</td>
                    <td className="px-4 py-3">
                      <Badge status={t.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-4">
            <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />
          </div>
        </Card>
      )}
    </div>
  );
};
