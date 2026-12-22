import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  CreditCard,
  Sparkles,
  Wallet,
  XCircle,
} from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatINR } from '../../utils/format';
import { Badge, Button, Card, EmptyState, SkeletonCard } from '../../components/common/UI';

export const CustomerDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get('/bookings/overview')
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[1, 2, 3].map((i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }

  const ov = data?.overview || {};

  const kpis = [
    { label: 'Total Bookings', value: ov.totalBookings ?? 0, icon: Sparkles, accent: 'text-[#3D0E1B]' },
    { label: 'Pending Review', value: ov.pendingBookings ?? 0, icon: Clock, accent: 'text-amber-700' },
    { label: 'Accepted / Active', value: ov.acceptedBookings ?? 0, icon: CheckCircle2, accent: 'text-emerald-700' },
    { label: 'Rejected', value: ov.rejectedBookings ?? 0, icon: XCircle, accent: 'text-rose-700' },
    { label: 'Completed Events', value: ov.completedEvents ?? 0, icon: Calendar, accent: 'text-[#5A1828]' },
    { label: 'Pending Payments', value: ov.pendingPaymentsCount ?? 0, sub: formatINR(ov.pendingBalancePaise || 0), icon: CreditCard, accent: 'text-orange-700' },
    { label: 'Total Amount Paid', value: formatINR(ov.totalPaidPaise || 0), icon: Wallet, accent: 'text-emerald-800' },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <Card className="p-6 sm:p-8 bg-gradient-to-r from-[#3D0E1B] to-[#5A1828] text-[#FAF6F0] border-[#C8A253]/50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs uppercase tracking-[0.2em] text-[#E8D5A3]">
              Welcome Back
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold mt-1">{user?.fullName}</h2>
            <p className="text-sm text-[#FAF6F0]/80 mt-1">
              Track your curated decoration requests, payments, invoices, and upcoming celebrations.
            </p>
          </div>
          <Button variant="secondary" onClick={() => navigate('/customer/book')}>
            <CalendarPlus className="w-4 h-4" /> Book New Event
          </Button>
        </div>
      </Card>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="p-5 flex items-start justify-between gap-3">
              <div>
                <span className="text-xs text-[#6E5A52] font-medium">{item.label}</span>
                <div className={`text-2xl font-bold mt-1 ${item.accent}`}>{item.value}</div>
                {item.sub && <span className="text-xs text-[#6E5A52]">Due: {item.sub}</span>}
              </div>
              <div className="p-2.5 rounded-xl bg-[#FAF6F0] border border-[#EFE7DA] text-[#5A1828]">
                <Icon className="w-5 h-5" />
              </div>
            </Card>
          );
        })}
      </div>

      {/* Upcoming Occasions & Recent Bookings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-serif text-2xl font-bold text-[#3D0E1B]">Upcoming Occasions</h3>
            <Link to="/customer/bookings" className="text-xs font-semibold text-[#5A1828] hover:underline">
              View All
            </Link>
          </div>
          {!data?.upcomingOccasions?.length ? (
            <EmptyState
              icon={Calendar}
              title="No upcoming occasions"
              description="Ready to celebrate? Start designing your next event with VELORA."
              action={<Button size="sm" onClick={() => navigate('/customer/book')}>Start Booking</Button>}
            />
          ) : (
            <div className="space-y-3">
              {data.upcomingOccasions.map((b) => (
                <Link
                  key={b._id}
                  to={`/customer/bookings/${b._id}`}
                  className="block p-4 rounded-xl bg-[#FAF6F0] border border-[#EFE7DA] hover:border-[#C8A253] transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-[#3D0E1B]">{b.occasionName}</span>
                    <Badge status={b.status} />
                  </div>
                  <div className="text-xs text-[#6E5A52] mt-1 flex flex-wrap gap-x-4 gap-y-1">
                    <span>Code: {b.bookingCode}</span>
                    <span>Date: {formatDate(b.eventDate)}</span>
                    <span>Location: {b.eventLocation}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-serif text-2xl font-bold text-[#3D0E1B]">Recent Bookings</h3>
            <Link to="/customer/transactions" className="text-xs font-semibold text-[#5A1828] hover:underline">
              Transactions &amp; Invoices
            </Link>
          </div>
          {!data?.recentBookings?.length ? (
            <p className="text-sm text-[#6E5A52] py-8 text-center">No bookings submitted yet.</p>
          ) : (
            <div className="space-y-3">
              {data.recentBookings.map((b) => (
                <div
                  key={b._id}
                  onClick={() => navigate(`/customer/bookings/${b._id}`)}
                  className="p-4 rounded-xl bg-[#FAF6F0] border border-[#EFE7DA] hover:border-[#C8A253] cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-sm text-[#3D0E1B]">
                        {b.occasionName} — {b.packageSnapshot?.name}
                      </div>
                      <div className="text-xs text-[#6E5A52] mt-0.5">
                        {b.bookingCode} • {formatDate(b.eventDate)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-[#5A1828]">
                        {formatINR(b.pricing?.confirmedTotalPaise)}
                      </div>
                      <Badge status={b.paymentStatus} className="mt-1" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
