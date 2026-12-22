import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, Eye, MapPin, Search, Sparkles } from 'lucide-react';
import { api } from '../../services/api';
import { formatDate, formatINR } from '../../utils/format';
import { Badge, Button, Card, EmptyState, Pagination, SkeletonCard } from '../../components/common/UI';

const STATUS_TABS = [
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

export const CustomerBookings = () => {
  const [status, setStatus] = useState('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    api
      .get('/bookings', {
        params: { status, search, page, limit: 9 },
      })
      .then(({ data }) => {
        setBookings(data.items || []);
        setPagination(data.pagination || { page: 1, totalPages: 1 });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [status, search, page]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-3xl font-bold text-[#3D0E1B]">My Bookings</h2>
          <p className="text-sm text-[#6E5A52]">
            Track every occasion across approval, payment, and styling stages.
          </p>
        </div>
        <Button onClick={() => navigate('/customer/book')}>Book New Event</Button>
      </div>

      {/* Search + 9 Status Categories */}
      <Card className="p-4 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#6E5A52] absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by booking ID, occasion, location, or package..."
            className="w-full bg-[#FAF6F0] border border-[#EFE7DA] focus:border-[#5A1828] rounded-xl pl-10 pr-4 py-2 text-sm outline-none"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setStatus(tab);
                setPage(1);
              }}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                status === tab
                  ? 'bg-[#5A1828] text-[#FAF6F0] border-[#C8A253]'
                  : 'bg-[#FAF6F0] text-[#2B211E] border-[#EFE7DA] hover:bg-[#EFE7DA]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </Card>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title={`No ${status === 'All' ? '' : status + ' '}bookings found`}
          description="Try switching status filters or create a new event decoration request."
          action={<Button onClick={() => navigate('/customer/book')}>Create Booking</Button>}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {bookings.map((b) => (
              <Card key={b._id} className="p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold text-[#5A1828]">{b.bookingCode}</span>
                      <h3 className="font-serif text-2xl font-bold text-[#3D0E1B] mt-0.5">
                        {b.occasionName}
                      </h3>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge status={b.status} />
                      <Badge status={b.paymentStatus} />
                    </div>
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs text-[#6E5A52]">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-[#C8A253]" />
                      <span>
                        {formatDate(b.eventDate)} at {b.eventStartTime}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#C8A253]" />
                      <span className="truncate">{b.eventLocation}</span>
                    </div>
                    <div>
                      Package: <strong className="text-[#2B211E]">{b.packageSnapshot?.name}</strong> (
                      {b.packageSnapshot?.tier})
                    </div>
                    {b.customizations?.length > 0 && (
                      <div>
                        Customizations:{' '}
                        <span className="text-[#2B211E]">
                          {b.customizations.map((c) => c.name).join(', ')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#EFE7DA] flex items-center justify-between gap-3">
                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div>
                      <span className="text-[#6E5A52] block">Estimate</span>
                      <strong className="text-[#3D0E1B]">{formatINR(b.pricing?.confirmedTotalPaise)}</strong>
                    </div>
                    <div>
                      <span className="text-[#6E5A52] block">Paid</span>
                      <strong className="text-emerald-700">{formatINR(b.pricing?.amountPaidPaise)}</strong>
                    </div>
                    <div>
                      <span className="text-[#6E5A52] block">Balance</span>
                      <strong className="text-[#5A1828]">{formatINR(b.pricing?.remainingBalancePaise)}</strong>
                    </div>
                  </div>

                  <Link
                    to={`/customer/bookings/${b._id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5A1828] hover:bg-[#3D0E1B] text-[#FAF6F0] text-xs font-semibold shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5" /> View Details
                  </Link>
                </div>
              </Card>
            ))}
          </div>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
};
