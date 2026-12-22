import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ClipboardList, Eye, Search } from 'lucide-react';
import { api } from '../../services/api';
import { formatDate, formatINR } from '../../utils/format';
import { Badge, Card, EmptyState, Pagination, SkeletonCard } from '../../components/common/UI';

const STATUS_OPTIONS = [
  'All',
  'Pending',
  'Accepted',
  'Rejected',
  'Not Selected',
  'Payment Pending',
  'Confirmed',
  'In Progress',
  'Completed',
  'Cancelled',
];

export const AdminBookings = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus = searchParams.get('status') || 'All';
  const [status, setStatus] = useState(initialStatus);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const paramStatus = searchParams.get('status') || 'All';
    setStatus(paramStatus);
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    setLoading(true);
    api
      .get('/admin/bookings', { params: { status, search, page, limit: 15 } })
      .then(({ data }) => {
        setItems(data.items || []);
        setPagination(data.pagination || { page: 1, totalPages: 1 });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [status, search, page]);

  const selectStatus = (st) => {
    setStatus(st);
    setPage(1);
    if (st === 'All') setSearchParams({});
    else setSearchParams({ status: st });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-bold text-[#3D0E1B]">
          {status === 'All' ? 'All Bookings' : `${status} Bookings`}
        </h2>
        <p className="text-sm text-[#6E5A52]">
          Review occasion briefs, approve or decline requests, negotiate budgets, and track fulfillment.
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
            placeholder="Search by Booking ID, customer name, email, occasion, or location..."
            className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl pl-10 pr-4 py-2 text-sm outline-none focus:border-[#5A1828]"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {STATUS_OPTIONS.map((st) => (
            <button
              key={st}
              onClick={() => selectStatus(st)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                status === st
                  ? 'bg-[#5A1828] text-[#FAF6F0] border-[#C8A253]'
                  : 'bg-[#FAF6F0] text-[#2B211E] border-[#EFE7DA] hover:bg-[#EFE7DA]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </Card>

      {loading ? (
        <SkeletonCard />
      ) : items.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={`No ${status === 'All' ? '' : status + ' '}bookings found`}
          description="Bookings matching your current status and search filters will appear here."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF6F0] text-xs uppercase text-[#6E5A52] border-b border-[#EFE7DA]">
                <tr>
                  <th className="px-4 py-3">Booking ID</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Occasion &amp; Package</th>
                  <th className="px-4 py-3">Event Date &amp; Location</th>
                  <th className="px-4 py-3">Estimate / Paid</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE7DA]">
                {items.map((b) => (
                  <tr key={b._id} className="hover:bg-[#FAF6F0]/50">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[#3D0E1B]">
                      {b.bookingCode}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-semibold text-[#3D0E1B]">{b.contactInfo?.fullName}</div>
                      <div className="text-[#6E5A52]">{b.contactInfo?.email}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-semibold">{b.occasionName}</div>
                      <div className="text-[#6E5A52]">
                        {b.packageSnapshot?.name} ({b.packageSnapshot?.tier})
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-medium">{formatDate(b.eventDate)}</div>
                      <div className="text-[#6E5A52] truncate max-w-[180px]">{b.eventLocation}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-bold text-[#3D0E1B]">{formatINR(b.pricing?.confirmedTotalPaise)}</div>
                      <div className="text-emerald-700">Paid: {formatINR(b.pricing?.amountPaidPaise)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge status={b.paymentStatus} />
                    </td>
                    <td className="px-4 py-3">
                      <Badge status={b.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/admin/bookings/${b._id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#5A1828] hover:bg-[#3D0E1B] text-[#FAF6F0] text-xs font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" /> Review
                      </Link>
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
