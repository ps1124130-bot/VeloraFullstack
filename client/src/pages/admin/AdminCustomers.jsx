import { useEffect, useState } from 'react';
import { Eye, Search, Users } from 'lucide-react';
import { api } from '../../services/api';
import { formatDate, formatINR } from '../../utils/format';
import { Badge, Button, Card, EmptyState, Modal, Pagination, SkeletonCard } from '../../components/common/UI';

export const AdminCustomers = () => {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [selectedDetail, setSelectedDetail] = useState(null);

  useEffect(() => {
    setLoading(true);
    api
      .get('/admin/customers', { params: { search, page, limit: 15 } })
      .then(({ data }) => {
        setItems(data.items || []);
        setPagination(data.pagination || { page: 1, totalPages: 1 });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [search, page]);

  const openCustomerDetail = async (id) => {
    try {
      const { data } = await api.get(`/admin/customers/${id}`);
      setSelectedDetail(data);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-bold text-[#3D0E1B]">Customer Directory</h2>
        <p className="text-sm text-[#6E5A52]">
          Search customers by name, email, or phone and inspect bookings, payments, and pending balances.
        </p>
      </div>

      <Card className="p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#6E5A52] absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by customer name, email, or phone..."
            className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl pl-10 pr-4 py-2 text-sm outline-none focus:border-[#5A1828]"
          />
        </div>
      </Card>

      {loading ? (
        <SkeletonCard />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No customers found"
          description="Registered customers will appear here."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF6F0] text-xs uppercase text-[#6E5A52] border-b border-[#EFE7DA]">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Verified</th>
                  <th className="px-4 py-3">Bookings</th>
                  <th className="px-4 py-3">Total Spent</th>
                  <th className="px-4 py-3">Pending Balance</th>
                  <th className="px-4 py-3 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE7DA]">
                {items.map((c) => (
                  <tr key={c._id} className="hover:bg-[#FAF6F0]/50">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#3D0E1B]">{c.fullName}</div>
                      <div className="text-xs text-[#6E5A52]">{c.email}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">{c.phone || '—'}</td>
                    <td className="px-4 py-3">
                      <Badge status={c.isVerified ? 'Confirmed' : 'Pending'} />
                    </td>
                    <td className="px-4 py-3 font-semibold">{c.bookingsCount}</td>
                    <td className="px-4 py-3 font-semibold text-emerald-700">
                      {formatINR(c.totalSpentPaise)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#5A1828]">
                      {formatINR(c.pendingBalancePaise)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button size="sm" variant="outline" onClick={() => openCustomerDetail(c._id)}>
                        <Eye className="w-3.5 h-3.5" /> View
                      </Button>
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

      <Modal
        open={Boolean(selectedDetail)}
        onClose={() => setSelectedDetail(null)}
        title={selectedDetail?.customer?.fullName || 'Customer Profile'}
        maxWidth="max-w-3xl"
      >
        {selectedDetail && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-white border border-[#EFE7DA]">
                <span className="text-xs text-[#6E5A52]">Total Spent</span>
                <div className="text-lg font-bold text-emerald-700">
                  {formatINR(selectedDetail.summary.totalSpentPaise)}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white border border-[#EFE7DA]">
                <span className="text-xs text-[#6E5A52]">Pending Balance</span>
                <div className="text-lg font-bold text-[#5A1828]">
                  {formatINR(selectedDetail.summary.pendingBalancePaise)}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white border border-[#EFE7DA]">
                <span className="text-xs text-[#6E5A52]">Total Bookings</span>
                <div className="text-lg font-bold text-[#3D0E1B]">
                  {selectedDetail.summary.bookingsCount}
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-serif text-xl font-bold text-[#3D0E1B] mb-2">Booking History</h4>
              {selectedDetail.bookings.length === 0 ? (
                <p className="text-xs text-[#6E5A52]">No bookings yet.</p>
              ) : (
                <div className="space-y-2">
                  {selectedDetail.bookings.map((b) => (
                    <div
                      key={b._id}
                      className="p-3 rounded-xl bg-white border border-[#EFE7DA] flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-mono font-bold text-[#5A1828]">{b.bookingCode}</span> •{' '}
                        <strong>{b.occasionName}</strong> ({formatDate(b.eventDate)})
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge status={b.status} />
                        <strong>{formatINR(b.pricing?.confirmedTotalPaise)}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="font-serif text-xl font-bold text-[#3D0E1B] mb-2">Transaction History</h4>
              {selectedDetail.transactions.length === 0 ? (
                <p className="text-xs text-[#6E5A52]">No transactions yet.</p>
              ) : (
                <div className="space-y-2">
                  {selectedDetail.transactions.map((t) => (
                    <div
                      key={t._id}
                      className="p-3 rounded-xl bg-white border border-[#EFE7DA] flex items-center justify-between text-xs"
                    >
                      <span className="font-mono">{t.transactionCode}</span>
                      <span>{t.booking?.bookingCode}</span>
                      <Badge status={t.status} />
                      <strong>{formatINR(t.amountPaise)}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
