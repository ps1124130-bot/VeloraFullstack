import { useEffect, useState } from 'react';
import { CreditCard, Download } from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, formatINR } from '../../utils/format';
import { Badge, Button, Card, EmptyState, Pagination, SkeletonCard } from '../../components/common/UI';

const FILTERS = ['All', 'Successful', 'Failed', 'Pending', 'Refunded'];

export const TransactionHistory = () => {
  const [status, setStatus] = useState('All');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    setLoading(true);
    api
      .get('/payments/transactions', { params: { status, page, limit: 12 } })
      .then(({ data }) => {
        setItems(data.items || []);
        setPagination(data.pagination || { page: 1, totalPages: 1 });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [status, page]);

  const downloadInvoice = async (invoiceId, invoiceNumber) => {
    try {
      const res = await api.get(`/payments/invoices/${invoiceId}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${invoiceNumber}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-bold text-[#3D0E1B]">Transactions &amp; Invoices</h2>
        <p className="text-sm text-[#6E5A52]">
          Complete Razorpay payment ledger and verified PDF tax invoices.
        </p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => {
              setStatus(f);
              setPage(1);
            }}
            className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
              status === f
                ? 'bg-[#5A1828] text-[#FAF6F0] border-[#C8A253]'
                : 'bg-white text-[#2B211E] border-[#EFE7DA] hover:bg-[#EFE7DA]'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonCard />
      ) : items.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No transactions found"
          description="Your payment attempts and verified receipts will appear here."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF6F0] text-xs uppercase text-[#6E5A52] border-b border-[#EFE7DA]">
                <tr>
                  <th className="px-4 py-3">Transaction ID</th>
                  <th className="px-4 py-3">Booking</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Method / Reference</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE7DA]">
                {items.map((t) => (
                  <tr key={t._id} className="hover:bg-[#FAF6F0]/50">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[#3D0E1B]">
                      {t.transactionCode}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-semibold text-[#3D0E1B]">{t.booking?.bookingCode}</div>
                      <div className="text-[#6E5A52]">{t.booking?.occasionName}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#6E5A52]">
                      {formatDateTime(t.paidAt || t.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="capitalize font-medium">{t.method} ({t.paymentType})</div>
                      <div className="font-mono text-[11px] text-[#6E5A52]">
                        {t.razorpayPaymentId || t.razorpayOrderId}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-bold text-[#3D0E1B]">
                      {formatINR(t.amountPaise)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge status={t.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {t.status === 'Successful' && t.invoice ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => downloadInvoice(t.invoice._id, t.invoice.invoiceNumber)}
                        >
                          <Download className="w-3.5 h-3.5" /> PDF
                        </Button>
                      ) : (
                        <span className="text-xs text-[#6E5A52]">—</span>
                      )}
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
