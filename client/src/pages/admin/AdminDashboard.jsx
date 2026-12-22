import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  Calendar,
  ClipboardList,
  CreditCard,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { api } from '../../services/api';
import { formatINR } from '../../utils/format';
import { Card, SkeletonCard } from '../../components/common/UI';

const PIE_COLORS = ['#5A1828', '#C8A253', '#3D0E1B', '#9E7B38', '#7D3244', '#D6B87A'];

export const AdminDashboard = () => {
  const [range, setRange] = useState('6m');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (range === 'custom' && (!startDate || !endDate)) return;
    setLoading(true);
    api
      .get('/admin/analytics', { params: { range, startDate, endDate } })
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [range, startDate, endDate]);

  const k = data?.kpis || {};
  const charts = data?.charts || {
    monthlySeries: [],
    occasionDistribution: [],
    paymentDistribution: [],
  };

  const kpiCards = [
    { label: 'Total Customers', value: k.totalCustomers ?? 0, icon: Users },
    { label: 'Total Booking Requests', value: k.totalBookings ?? 0, icon: ClipboardList },
    { label: 'Completed Occasions', value: k.completedOccasions ?? 0, icon: Sparkles },
    { label: 'Collected Revenue', value: formatINR(k.collectedRevenuePaise || 0), sub: `Est. Value: ${formatINR(k.estimatedBookingValuePaise || 0)}`, icon: Wallet },
    { label: 'Monthly Revenue', value: formatINR(k.monthlyRevenuePaise || 0), icon: TrendingUp },
    { label: 'Upcoming Occasions', value: k.upcomingOccasionsCount ?? 0, icon: Calendar },
    { label: 'Successful Txns', value: k.successfulTransactions ?? 0, icon: CreditCard },
    { label: 'Failed Txns', value: k.failedTransactions ?? 0, icon: AlertCircle },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-3xl font-bold text-[#3D0E1B]">Executive Overview</h2>
          <p className="text-sm text-[#6E5A52]">
            Live revenue vs estimated booking values, conversion metrics, and growth trends.
          </p>
        </div>

        {/* Date Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'today', label: 'Today' },
            { key: '7d', label: 'Last 7 Days' },
            { key: '30d', label: 'Last 30 Days' },
            { key: '6m', label: 'Last 6 Months' },
            { key: 'custom', label: 'Custom Range' },
          ].map((btn) => (
            <button
              key={btn.key}
              onClick={() => setRange(btn.key)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                range === btn.key
                  ? 'bg-[#5A1828] text-[#FAF6F0] border-[#C8A253]'
                  : 'bg-white text-[#2B211E] border-[#EFE7DA] hover:bg-[#EFE7DA]'
              }`}
            >
              {btn.label}
            </button>
          ))}
          {range === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-white border border-[#EFE7DA] rounded-lg px-2.5 py-1 text-xs"
              />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-white border border-[#EFE7DA] rounded-lg px-2.5 py-1 text-xs"
              />
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {kpiCards.map((card) => {
              const Icon = card.icon;
              return (
                <Card key={card.label} className="p-4 flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs text-[#6E5A52] font-medium">{card.label}</span>
                    <div className="text-2xl font-bold text-[#3D0E1B] mt-1">{card.value}</div>
                    {card.sub && <div className="text-[11px] text-[#5A1828] mt-0.5">{card.sub}</div>}
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#FAF6F0] border border-[#EFE7DA] text-[#5A1828]">
                    <Icon className="w-4 h-4" />
                  </div>
                </Card>
              );
            })}
          </div>

          {/* 6 Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 1. Monthly Revenue Growth (Collected vs Estimated) */}
            <Card className="p-5">
              <h3 className="font-serif text-xl font-bold text-[#3D0E1B] mb-4">
                1. Monthly Revenue Growth (Collected vs Estimated INR)
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={charts.monthlySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFE7DA" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Area type="monotone" dataKey="collectedRevenueInr" name="Collected (₹)" stroke="#5A1828" fill="#5A1828" fillOpacity={0.25} />
                    <Area type="monotone" dataKey="estimatedValueInr" name="Estimated Value (₹)" stroke="#C8A253" fill="#C8A253" fillOpacity={0.2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* 2. Booking Growth */}
            <Card className="p-5">
              <h3 className="font-serif text-xl font-bold text-[#3D0E1B] mb-4">
                2. Monthly Booking Growth
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={charts.monthlySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFE7DA" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="bookings" name="Total Bookings" stroke="#5A1828" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* 3. Occasion-wise Booking Distribution */}
            <Card className="p-5">
              <h3 className="font-serif text-xl font-bold text-[#3D0E1B] mb-4">
                3. Occasion-wise Booking Distribution
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.occasionDistribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFE7DA" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Bookings" fill="#5A1828" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* 4. Payment Status Distribution */}
            <Card className="p-5">
              <h3 className="font-serif text-xl font-bold text-[#3D0E1B] mb-4">
                4. Payment Status Distribution
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={charts.paymentDistribution}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={85}
                      label
                    >
                      {charts.paymentDistribution.map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* 5. Monthly Customer Registrations */}
            <Card className="p-5 lg:col-span-2">
              <h3 className="font-serif text-xl font-bold text-[#3D0E1B] mb-4">
                5. Monthly Customer Registrations
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.monthlySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFE7DA" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="newCustomers" name="New Customers" fill="#C8A253" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
};
