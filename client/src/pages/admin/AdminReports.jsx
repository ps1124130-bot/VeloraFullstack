import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { api } from '../../services/api';
import { formatINR } from '../../utils/format';
import { Button, Card, SkeletonCard } from '../../components/common/UI';

export const AdminReports = () => {
  const [range, setRange] = useState('6m');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get('/admin/analytics', { params: { range } })
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [range]);

  const exportCsv = () => {
    const rows = data?.charts?.monthlySeries || [];
    const header = 'Month,Collected Revenue (INR),Estimated Booking Value (INR),Bookings,Accepted,Rejected,Not Selected,New Customers\n';
    const body = rows
      .map(
        (r) =>
          `${r.month},${r.collectedRevenueInr},${r.estimatedValueInr},${r.bookings},${r.accepted},${r.rejected},${r.notSelected},${r.newCustomers}`
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `VELORA-Analytics-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const k = data?.kpis || {};
  const series = data?.charts?.monthlySeries || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-3xl font-bold text-[#3D0E1B]">Reports &amp; Financial Analytics</h2>
          <p className="text-sm text-[#6E5A52]">
            Compare verified collected revenue against pipeline booking estimates and conversion rates.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {['30d', '6m', 'all'].map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                range === r
                  ? 'bg-[#5A1828] text-[#FAF6F0] border-[#C8A253]'
                  : 'bg-white text-[#3D0E1B] border-[#EFE7DA]'
              }`}
            >
              {r === 'all' ? 'All Time' : r.toUpperCase()}
            </button>
          ))}
          <Button size="sm" variant="outline" onClick={exportCsv}>
            <Download className="w-3.5 h-3.5" /> Export CSV
          </Button>
        </div>
      </div>

      {loading ? (
        <SkeletonCard />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <Card className="p-6">
              <span className="text-xs text-[#6E5A52]">Verified Collected Revenue</span>
              <div className="text-3xl font-bold text-emerald-700 mt-1">
                {formatINR(k.collectedRevenuePaise || 0)}
              </div>
              <p className="text-xs text-[#6E5A52] mt-1">Actual settled Razorpay receipts</p>
            </Card>
            <Card className="p-6">
              <span className="text-xs text-[#6E5A52]">Estimated Active Booking Value</span>
              <div className="text-3xl font-bold text-[#3D0E1B] mt-1">
                {formatINR(k.estimatedBookingValuePaise || 0)}
              </div>
              <p className="text-xs text-[#6E5A52] mt-1">Excludes Rejected, Cancelled &amp; Not Selected</p>
            </Card>
            <Card className="p-6">
              <span className="text-xs text-[#6E5A52]">Outstanding Receivables</span>
              <div className="text-3xl font-bold text-[#5A1828] mt-1">
                {formatINR(k.pendingPaymentsPaise || 0)}
              </div>
              <p className="text-xs text-[#6E5A52] mt-1">Remaining balances across active bookings</p>
            </Card>
          </div>

          <Card className="overflow-hidden">
            <div className="p-5 border-b border-[#EFE7DA]">
              <h3 className="font-serif text-xl font-bold text-[#3D0E1B]">Monthly Performance Breakdown</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#FAF6F0] text-xs uppercase text-[#6E5A52] border-b border-[#EFE7DA]">
                  <tr>
                    <th className="px-4 py-3">Month</th>
                    <th className="px-4 py-3">Collected Revenue</th>
                    <th className="px-4 py-3">Estimated Value</th>
                    <th className="px-4 py-3">Total Bookings</th>
                    <th className="px-4 py-3">Accepted</th>
                    <th className="px-4 py-3">Rejected</th>
                    <th className="px-4 py-3">New Customers</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE7DA]">
                  {series.map((row) => (
                    <tr key={row.monthKey}>
                      <td className="px-4 py-3 font-semibold text-[#3D0E1B]">{row.month}</td>
                      <td className="px-4 py-3 text-emerald-700 font-bold">
                        ₹{row.collectedRevenueInr.toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3">₹{row.estimatedValueInr.toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3">{row.bookings}</td>
                      <td className="px-4 py-3 text-emerald-700">{row.accepted}</td>
                      <td className="px-4 py-3 text-rose-700">{row.rejected}</td>
                      <td className="px-4 py-3">{row.newCustomers}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
};
