import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Download,
  MapPin,
  Users,
  XCircle,
} from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatDateTime, formatINR, resolveAssetUrl } from '../../utils/format';
import { Badge, Button, Card, ConfirmDialog, SkeletonCard } from '../../components/common/UI';
import { RazorpayCheckoutButton } from '../../components/payment/RazorpayCheckoutButton';
import { BookingChatPanel } from '../../components/chat/BookingChatPanel';

export const CustomerBookingDetail = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [respondingProposal, setRespondingProposal] = useState(false);

  const toast = useToast();
  const navigate = useNavigate();

  const fetchBooking = useCallback(() => {
    setLoading(true);
    api
      .get(`/bookings/${id}`)
      .then((res) => setData(res.data))
      .catch((err) => toast.error(extractApiError(err)))
      .finally(() => setLoading(false));
  }, [id, toast]);

  useEffect(() => {
    fetchBooking();
  }, [fetchBooking]);

  const handleDownloadInvoice = async (invoiceId, invoiceNumber) => {
    try {
      const response = await api.get(`/payments/invoices/${invoiceId}/pdf`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${invoiceNumber || 'VELORA-Invoice'}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to download PDF invoice.'));
    }
  };

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await api.patch(`/bookings/${id}/cancel`, { reason: 'Cancelled by customer via portal' });
      toast.success('Booking cancelled.');
      setCancelOpen(false);
      fetchBooking();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setCancelling(false);
    }
  };

  const handleProposalResponse = async (action) => {
    setRespondingProposal(true);
    try {
      await api.patch(`/bookings/${id}/proposal-response`, { action });
      toast.success(`Revised proposal ${action}.`);
      fetchBooking();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setRespondingProposal(false);
    }
  };

  if (loading) return <SkeletonCard />;
  if (!data?.booking) return <Card className="p-8 text-center">Booking not found.</Card>;

  const { booking, history = [], transactions = [], invoices = [] } = data;
  const canPayAdvance =
    !['Rejected', 'Cancelled', 'Not Selected'].includes(booking.status) &&
    booking.pricing.amountPaidPaise < booking.pricing.requiredAdvancePaise;
  const canPayRemaining =
    !['Rejected', 'Cancelled', 'Not Selected'].includes(booking.status) &&
    !canPayAdvance &&
    booking.pricing.remainingBalancePaise > 0;
  const canCancel = !['Completed', 'Cancelled', 'Rejected'].includes(booking.status);

  return (
    <div className="space-y-6 pb-12">
      <button
        onClick={() => navigate('/customer/bookings')}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5A1828] hover:underline cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to My Bookings
      </button>

      {/* Header */}
      <Card className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-[#EFE7DA] text-[#3D0E1B]">
              {booking.bookingCode}
            </span>
            <Badge status={booking.status} />
            <Badge status={booking.paymentStatus} />
          </div>
          <h2 className="font-serif text-3xl font-bold text-[#3D0E1B] mt-2">{booking.occasionName}</h2>
          <div className="flex flex-wrap gap-4 text-xs text-[#6E5A52] mt-2">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#C8A253]" />
              {formatDate(booking.eventDate)} • {booking.eventStartTime}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#C8A253]" />
              {booking.eventLocation} ({booking.venueType})
            </span>
            <span className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#C8A253]" />
              {booking.expectedGuests} Guests
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {canPayAdvance && (
            <RazorpayCheckoutButton
              booking={booking}
              paymentType="advance"
              amountPaise={booking.pricing.requiredAdvancePaise - booking.pricing.amountPaidPaise}
              label="Pay Advance"
              onSuccess={fetchBooking}
            />
          )}
          {canPayRemaining && (
            <RazorpayCheckoutButton
              booking={booking}
              paymentType="remaining"
              amountPaise={booking.pricing.remainingBalancePaise}
              label="Pay Remaining Balance"
              onSuccess={fetchBooking}
            />
          )}
          {canCancel && (
            <Button variant="outline" size="sm" onClick={() => setCancelOpen(true)}>
              Cancel Booking
            </Button>
          )}
        </div>
      </Card>

      {/* Pending Revised Proposal Banner */}
      {booking.revisedProposal?.isPendingCustomerApproval && (
        <Card className="p-6 bg-amber-50 border-amber-300 space-y-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-serif text-2xl font-bold text-[#3D0E1B]">
                Revised Quote &amp; Scope Proposal from VELORA
              </h3>
              <p className="text-sm text-[#2B211E] mt-1">{booking.revisedProposal.reason}</p>
              <div className="mt-3 flex flex-wrap gap-6 text-sm">
                <div>
                  <span className="text-xs text-[#6E5A52] block">Proposed New Total</span>
                  <strong className="text-[#5A1828]">
                    {formatINR(booking.revisedProposal.proposedTotalPaise)}
                  </strong>
                </div>
                <div>
                  <span className="text-xs text-[#6E5A52] block">Required Advance</span>
                  <strong>{formatINR(booking.revisedProposal.proposedAdvancePaise)}</strong>
                </div>
              </div>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <Button
              size="sm"
              loading={respondingProposal}
              onClick={() => handleProposalResponse('approved')}
            >
              <CheckCircle2 className="w-4 h-4" /> Approve Revised Quote
            </Button>
            <Button
              size="sm"
              variant="outline"
              loading={respondingProposal}
              onClick={() => handleProposalResponse('declined')}
            >
              <XCircle className="w-4 h-4" /> Decline Proposal
            </Button>
          </div>
        </Card>
      )}

      {/* Admin Remarks / Rejection Reason */}
      {(booking.adminRemarks || booking.rejectionReason) && (
        <Card className="p-5 bg-[#FAF6F0] border-[#C8A253]/50">
          <h4 className="text-xs uppercase tracking-wider font-bold text-[#5A1828] mb-1">
            VELORA Concierge Note
          </h4>
          <p className="text-sm text-[#2B211E]">{booking.rejectionReason || booking.adminRemarks}</p>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Package, Requirements & Photos */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-6 space-y-4">
            <h3 className="font-serif text-2xl font-bold text-[#3D0E1B]">
              Package &amp; Customization Breakdown
            </h3>
            <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#EFE7DA]">
              <div className="flex justify-between items-center">
                <div>
                  <span className="text-xs text-[#5A1828] font-semibold">
                    {booking.packageSnapshot?.tier} Package
                  </span>
                  <h4 className="font-serif text-xl font-bold text-[#3D0E1B]">
                    {booking.packageSnapshot?.name}
                  </h4>
                </div>
                <span className="font-bold text-[#3D0E1B]">
                  {formatINR(booking.pricing.packagePricePaise)}
                </span>
              </div>
              <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-[#6E5A52]">
                {(booking.packageSnapshot?.inclusions || []).map((inc, i) => (
                  <li key={i} className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#C8A253]" />
                    <span>{inc}</span>
                  </li>
                ))}
              </ul>
            </div>

            {booking.customizations?.length > 0 && (
              <div>
                <h5 className="text-xs font-bold uppercase tracking-wider text-[#6E5A52] mb-2">
                  Selected Customizations
                </h5>
                <div className="space-y-1.5">
                  {booking.customizations.map((c, i) => (
                    <div key={i} className="flex justify-between text-sm py-1 border-b border-[#EFE7DA]">
                      <span>{c.name}</span>
                      <span className="font-semibold">{formatINR(c.pricePaise)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {booking.extraCharges?.length > 0 && (
              <div>
                <h5 className="text-xs font-bold uppercase tracking-wider text-[#6E5A52] mb-2">
                  Additional Concierge Charges
                </h5>
                <div className="space-y-1.5">
                  {booking.extraCharges.map((e, i) => (
                    <div key={i} className="flex justify-between text-sm py-1 border-b border-[#EFE7DA]">
                      <span>{e.label}</span>
                      <span className="font-semibold">{formatINR(e.amountPaise)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-2 space-y-1.5 text-sm">
              <div className="flex justify-between text-[#6E5A52]">
                <span>Subtotal</span>
                <span>{formatINR(booking.pricing.subtotalPaise)}</span>
              </div>
              <div className="flex justify-between text-[#6E5A52]">
                <span>GST ({booking.pricing.taxPercentage}%)</span>
                <span>{formatINR(booking.pricing.taxPaise)}</span>
              </div>
              <div className="flex justify-between font-bold text-base text-[#3D0E1B] pt-1">
                <span>Confirmed Total</span>
                <span>{formatINR(booking.pricing.confirmedTotalPaise)}</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Total Paid</span>
                <span>{formatINR(booking.pricing.amountPaidPaise)}</span>
              </div>
              <div className="flex justify-between text-[#5A1828] font-bold">
                <span>Remaining Balance</span>
                <span>{formatINR(booking.pricing.remainingBalancePaise)}</span>
              </div>
            </div>
          </Card>

          {/* Occasion-specific Details */}
          <Card className="p-6 space-y-4">
            <h3 className="font-serif text-2xl font-bold text-[#3D0E1B]">Submitted Event Brief</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              {Object.entries(booking.occasionDetails || {}).map(([k, v]) => (
                <div key={k} className="p-3 rounded-xl bg-[#FAF6F0] border border-[#EFE7DA]">
                  <span className="text-[11px] uppercase tracking-wider text-[#6E5A52] block">
                    {k.replace(/([A-Z])/g, ' $1').trim()}
                  </span>
                  <span className="font-medium text-[#2B211E]">{String(v || '—')}</span>
                </div>
              ))}
            </div>
            {booking.additionalRequirements && (
              <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#EFE7DA] text-sm">
                <span className="text-[11px] uppercase tracking-wider text-[#6E5A52] block">
                  Additional Notes
                </span>
                <p className="mt-1">{booking.additionalRequirements}</p>
              </div>
            )}
            {booking.referenceImages?.length > 0 && (
              <div>
                <h5 className="text-xs font-bold uppercase tracking-wider text-[#6E5A52] mb-2">
                  Your Reference Photos
                </h5>
                <div className="flex flex-wrap gap-3">
                  {booking.referenceImages.map((img, i) => (
                    <img
                      key={i}
                      src={resolveAssetUrl(img.url)}
                      alt="Reference"
                      className="w-24 h-24 rounded-xl object-cover border border-[#EFE7DA]"
                    />
                  ))}
                </div>
              </div>
            )}
            {booking.eventPhotos?.length > 0 && (
              <div>
                <h5 className="text-xs font-bold uppercase tracking-wider text-[#5A1828] mb-2">
                  Event Photographs (Uploaded by VELORA)
                </h5>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {booking.eventPhotos.map((img, i) => (
                    <img
                      key={i}
                      src={resolveAssetUrl(img.url)}
                      alt={img.caption || 'Event'}
                      className="w-full h-32 rounded-xl object-cover border border-[#C8A253]/50"
                    />
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* Real-time Chat */}
          <BookingChatPanel
            bookingId={booking._id}
            customerId={booking.customer?._id || booking.customer}
            title={`Messages for ${booking.bookingCode}`}
          />
        </div>

        {/* Right: Invoices, Transactions & Status History */}
        <div className="space-y-6">
          <Card className="p-6 space-y-3">
            <h3 className="font-serif text-xl font-bold text-[#3D0E1B]">Verified Invoices</h3>
            {invoices.length === 0 ? (
              <p className="text-xs text-[#6E5A52]">
                Invoices become available automatically after verified payment.
              </p>
            ) : (
              invoices.map((inv) => (
                <div
                  key={inv._id}
                  className="p-3 rounded-xl bg-[#FAF6F0] border border-[#EFE7DA] flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-mono text-xs font-bold text-[#3D0E1B]">{inv.invoiceNumber}</div>
                    <div className="text-[11px] text-[#6E5A52]">
                      Paid: {formatINR(inv.amountPaidInThisTransactionPaise)}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDownloadInvoice(inv._id, inv.invoiceNumber)}
                  >
                    <Download className="w-3.5 h-3.5" /> PDF
                  </Button>
                </div>
              ))
            )}
          </Card>

          <Card className="p-6 space-y-3">
            <h3 className="font-serif text-xl font-bold text-[#3D0E1B]">Transactions</h3>
            {transactions.length === 0 ? (
              <p className="text-xs text-[#6E5A52]">No transactions recorded yet.</p>
            ) : (
              transactions.map((t) => (
                <div key={t._id} className="p-3 rounded-xl bg-[#FAF6F0] border border-[#EFE7DA] text-xs space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-bold text-[#3D0E1B]">{t.transactionCode}</span>
                    <Badge status={t.status} />
                  </div>
                  <div className="flex justify-between text-[#6E5A52]">
                    <span className="capitalize">{t.paymentType}</span>
                    <strong className="text-[#2B211E]">{formatINR(t.amountPaise)}</strong>
                  </div>
                </div>
              ))
            )}
          </Card>

          <Card className="p-6 space-y-3">
            <h3 className="font-serif text-xl font-bold text-[#3D0E1B]">Status Timeline</h3>
            <div className="space-y-3">
              {history.map((h) => (
                <div key={h._id} className="border-l-2 border-[#C8A253] pl-3 text-xs">
                  <div className="font-bold text-[#3D0E1B]">{h.newStatus}</div>
                  <div className="text-[#6E5A52]">{h.remarks}</div>
                  <div className="text-[10px] text-[#6E5A52]/80 mt-0.5">
                    {formatDateTime(h.createdAt)} • {h.changedByName}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={handleCancel}
        loading={cancelling}
        title="Cancel Booking Request"
        message={`Are you sure you want to cancel ${booking.bookingCode}? Our team will be notified immediately.`}
        confirmText="Yes, Cancel Booking"
      />
    </div>
  );
};
