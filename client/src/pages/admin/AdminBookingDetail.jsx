import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Plus,
  Slash,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatDateTime, formatINR, paiseToInr, resolveAssetUrl } from '../../utils/format';
import { Badge, Button, Card, ConfirmDialog, SkeletonCard } from '../../components/common/UI';
import { BookingChatPanel } from '../../components/chat/BookingChatPanel';

export const AdminBookingDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [packages, setPackages] = useState([]);
  const [customizations, setCustomizations] = useState([]);
  const [loading, setLoading] = useState(true);

  const [decisionRemarks, setDecisionRemarks] = useState('');
  const [confirmedTotalInr, setConfirmedTotalInr] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);
  const [deciding, setDeciding] = useState(false);

  // Proposal Revision Form
  const [revPackageId, setRevPackageId] = useState('');
  const [revCustIds, setRevCustIds] = useState([]);
  const [revExtras, setRevExtras] = useState([]);
  const [revTotalInr, setRevTotalInr] = useState('');
  const [revAdvPct, setRevAdvPct] = useState(30);
  const [revReason, setRevReason] = useState('');
  const [revInternalNotes, setRevInternalNotes] = useState('');
  const [sendingProposal, setSendingProposal] = useState(false);

  const [uploadingPhotos, setUploadingPhotos] = useState(false);

  const fetchDetail = useCallback(() => {
    setLoading(true);
    Promise.all([api.get(`/bookings/${id}`), api.get('/public/catalog')])
      .then(([bkRes, catRes]) => {
        setData(bkRes.data);
        const bk = bkRes.data.booking;
        setPackages(
          (catRes.data.packages || []).filter(
            (p) => p.occasion?._id === bk.occasion?._id || p.occasion?._id === bk.occasion
          )
        );
        setCustomizations(catRes.data.customizations || []);
        setRevPackageId(bk.package?._id || bk.package);
        setRevCustIds((bk.customizations || []).map((c) => c.customization).filter(Boolean));
        setRevExtras(
          (bk.extraCharges || []).map((e) => ({ label: e.label, amountInr: paiseToInr(e.amountPaise) }))
        );
        setRevAdvPct(bk.pricing?.advancePercentage ?? 30);
        setRevInternalNotes(bk.internalNotes || '');
      })
      .catch((err) => toast.error(extractApiError(err)))
      .finally(() => setLoading(false));
  }, [id, toast]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const executeDecision = async (decision) => {
    setDeciding(true);
    try {
      const { data: res } = await api.patch(`/admin/bookings/${id}/decision`, {
        decision,
        remarks: decisionRemarks,
        confirmedTotalInr: confirmedTotalInr || undefined,
      });
      toast.success(res.message);
      setConfirmAction(null);
      setDecisionRemarks('');
      fetchDetail();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setDeciding(false);
    }
  };

  const handleSendRevision = async (e) => {
    e.preventDefault();
    setSendingProposal(true);
    try {
      const { data: res } = await api.patch(`/admin/bookings/${id}/proposal`, {
        packageId: revPackageId,
        customizationIds: revCustIds,
        extraCharges: revExtras,
        proposedTotalInr: revTotalInr || undefined,
        advancePercentage: Number(revAdvPct),
        reason: revReason,
        internalNotes: revInternalNotes,
      });
      toast.success(res.message);
      setRevReason('');
      fetchDetail();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSendingProposal(false);
    }
  };

  const handleUploadEventPhotos = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingPhotos(true);
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('images', f));
      await api.post(`/admin/bookings/${id}/event-photos`, fd);
      toast.success('Event photographs uploaded for customer archive.');
      fetchDetail();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setUploadingPhotos(false);
    }
  };

  if (loading) return <SkeletonCard />;
  if (!data?.booking) return <Card className="p-8 text-center">Booking not found.</Card>;

  const { booking, history = [], transactions = [] } = data;

  return (
    <div className="space-y-6 pb-12">
      <button
        onClick={() => navigate('/admin/bookings')}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5A1828] hover:underline cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Bookings
      </button>

      {/* Top Summary */}
      <Card className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-[#EFE7DA] text-[#3D0E1B]">
              {booking.bookingCode}
            </span>
            <Badge status={booking.status} />
            <Badge status={booking.paymentStatus} />
          </div>
          <h2 className="font-serif text-3xl font-bold text-[#3D0E1B] mt-2">
            {booking.occasionName} — {booking.contactInfo?.fullName}
          </h2>
          <p className="text-xs text-[#6E5A52] mt-1">
            Event: {formatDate(booking.eventDate)} at {booking.eventStartTime} • {booking.eventLocation} (
            {booking.venueType}, {booking.expectedGuests} guests)
          </p>
          <p className="text-xs text-[#6E5A52]">
            Contact: {booking.contactInfo?.email} • {booking.contactInfo?.phone}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setConfirmAction('Accepted')}>
            <CheckCircle2 className="w-4 h-4" /> Accept
          </Button>
          <Button size="sm" variant="danger" onClick={() => setConfirmAction('Rejected')}>
            <XCircle className="w-4 h-4" /> Reject
          </Button>
          <Button size="sm" variant="outline" onClick={() => setConfirmAction('Not Selected')}>
            <Slash className="w-4 h-4" /> Not Selected
          </Button>
          <Button size="sm" variant="secondary" onClick={() => executeDecision('In Progress')}>
            Mark In Progress
          </Button>
          <Button size="sm" variant="outline" onClick={() => executeDecision('Completed')}>
            Mark Completed
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left 2 Columns */}
        <div className="xl:col-span-2 space-y-6">
          {/* Complete Submitted Occasion Form */}
          <Card className="p-6 space-y-4">
            <h3 className="font-serif text-2xl font-bold text-[#3D0E1B]">
              Customer Occasion Requirements
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#EFE7DA]">
                <span className="text-[11px] uppercase text-[#6E5A52] block">Selected Package</span>
                <strong>
                  {booking.packageSnapshot?.name} ({booking.packageSnapshot?.tier}) —{' '}
                  {formatINR(booking.pricing.packagePricePaise)}
                </strong>
              </div>
              <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#EFE7DA]">
                <span className="text-[11px] uppercase text-[#6E5A52] block">Customer Target Budget</span>
                <strong>
                  {booking.customerBudgetPaise ? formatINR(booking.customerBudgetPaise) : 'Not specified'}
                </strong>
              </div>
              {Object.entries(booking.occasionDetails || {}).map(([k, v]) => (
                <div key={k} className="p-3 rounded-xl bg-[#FAF6F0] border border-[#EFE7DA]">
                  <span className="text-[11px] uppercase text-[#6E5A52] block">
                    {k.replace(/([A-Z])/g, ' $1').trim()}
                  </span>
                  <span className="font-medium">{String(v || '—')}</span>
                </div>
              ))}
            </div>
            {booking.additionalRequirements && (
              <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#EFE7DA] text-sm">
                <span className="text-[11px] uppercase text-[#6E5A52] block">Additional Notes</span>
                <p className="mt-1">{booking.additionalRequirements}</p>
              </div>
            )}

            {booking.referenceImages?.length > 0 && (
              <div>
                <h5 className="text-xs font-bold uppercase text-[#6E5A52] mb-2">
                  Customer Reference Photos
                </h5>
                <div className="flex flex-wrap gap-3">
                  {booking.referenceImages.map((img, i) => (
                    <img
                      key={i}
                      src={resolveAssetUrl(img.url)}
                      alt="Ref"
                      className="w-24 h-24 rounded-xl object-cover border border-[#EFE7DA]"
                    />
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* Budget Negotiation & Proposal Revision */}
          <Card className="p-6 space-y-4">
            <h3 className="font-serif text-2xl font-bold text-[#3D0E1B]">
              Budget Negotiation &amp; Scope Revision
            </h3>
            <p className="text-xs text-[#6E5A52]">
              Sending a revised quote notifies the customer and requires their explicit approval before updating amounts.
            </p>
            <form onSubmit={handleSendRevision} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Package</label>
                  <select
                    value={revPackageId}
                    onChange={(e) => setRevPackageId(e.target.value)}
                    className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3 py-2 text-xs outline-none"
                  >
                    {packages.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name} ({p.tier}) - {formatINR(p.pricePaise)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">
                    Override Total (INR, optional)
                  </label>
                  <input
                    type="number"
                    value={revTotalInr}
                    onChange={(e) => setRevTotalInr(e.target.value)}
                    placeholder="Auto-calculated if blank"
                    className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3 py-2 text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Advance %</label>
                  <input
                    type="number"
                    min={5}
                    max={100}
                    value={revAdvPct}
                    onChange={(e) => setRevAdvPct(e.target.value)}
                    className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3 py-2 text-xs outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3D0E1B] mb-1.5">
                  Customizations Included
                </label>
                <div className="flex flex-wrap gap-2">
                  {customizations.map((c) => {
                    const checked = revCustIds.includes(c._id);
                    return (
                      <button
                        key={c._id}
                        type="button"
                        onClick={() =>
                          setRevCustIds((prev) =>
                            checked ? prev.filter((x) => x !== c._id) : [...prev, c._id]
                          )
                        }
                        className={`px-2.5 py-1 rounded-full text-[11px] border cursor-pointer ${
                          checked
                            ? 'bg-[#5A1828] text-[#FAF6F0] border-[#C8A253]'
                            : 'bg-[#FAF6F0] text-[#2B211E] border-[#EFE7DA]'
                        }`}
                      >
                        {c.name} ({formatINR(c.pricePaise)})
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#3D0E1B]">Extra Charges</label>
                  <button
                    type="button"
                    onClick={() => setRevExtras((p) => [...p, { label: '', amountInr: 0 }])}
                    className="inline-flex items-center gap-1 text-xs text-[#5A1828] font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Charge
                  </button>
                </div>
                {revExtras.map((ex, idx) => (
                  <div key={idx} className="flex gap-2 mb-2">
                    <input
                      value={ex.label}
                      onChange={(e) =>
                        setRevExtras((p) =>
                          p.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item))
                        )
                      }
                      placeholder="Charge description"
                      className="flex-1 bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      value={ex.amountInr}
                      onChange={(e) =>
                        setRevExtras((p) =>
                          p.map((item, i) => (i === idx ? { ...item, amountInr: e.target.value } : item))
                        )
                      }
                      placeholder="INR"
                      className="w-28 bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setRevExtras((p) => p.filter((_, i) => i !== idx))}
                      className="p-1.5 text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">
                    Proposal Note to Customer *
                  </label>
                  <input
                    required
                    value={revReason}
                    onChange={(e) => setRevReason(e.target.value)}
                    placeholder="Explain scope or pricing adjustments..."
                    className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3 py-2 text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">
                    Internal Staff Notes (Admin Only)
                  </label>
                  <input
                    value={revInternalNotes}
                    onChange={(e) => setRevInternalNotes(e.target.value)}
                    placeholder="Vendor or site notes..."
                    className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3 py-2 text-xs outline-none"
                  />
                </div>
              </div>

              <Button type="submit" loading={sendingProposal}>
                Send Revised Proposal to Customer
              </Button>
            </form>
          </Card>

          {/* Post-Event Photos Upload */}
          <Card className="p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-bold text-[#3D0E1B]">
                Post-Event Photographs
              </h3>
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5A1828] text-[#FAF6F0] text-xs font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploadingPhotos ? 'Uploading...' : 'Upload Event Photos'}
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleUploadEventPhotos}
                  className="hidden"
                />
              </label>
            </div>
            {booking.eventPhotos?.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {booking.eventPhotos.map((p, i) => (
                  <img
                    key={i}
                    src={resolveAssetUrl(p.url)}
                    alt="Event"
                    className="h-28 w-full object-cover rounded-xl border border-[#EFE7DA]"
                  />
                ))}
              </div>
            )}
          </Card>

          <BookingChatPanel
            bookingId={booking._id}
            customerId={booking.customer?._id || booking.customer}
            title={`Direct Chat with ${booking.contactInfo?.fullName}`}
          />
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          <Card className="p-6 space-y-2 text-sm">
            <h3 className="font-serif text-xl font-bold text-[#3D0E1B] mb-2">Financial Summary</h3>
            <div className="flex justify-between text-[#6E5A52]">
              <span>Confirmed Total</span>
              <strong className="text-[#3D0E1B]">{formatINR(booking.pricing.confirmedTotalPaise)}</strong>
            </div>
            <div className="flex justify-between text-[#6E5A52]">
              <span>Required Advance ({booking.pricing.advancePercentage}%)</span>
              <strong>{formatINR(booking.pricing.requiredAdvancePaise)}</strong>
            </div>
            <div className="flex justify-between text-emerald-700">
              <span>Collected Amount</span>
              <strong>{formatINR(booking.pricing.amountPaidPaise)}</strong>
            </div>
            <div className="flex justify-between text-[#5A1828] font-bold pt-2 border-t border-[#EFE7DA]">
              <span>Remaining Balance</span>
              <span>{formatINR(booking.pricing.remainingBalancePaise)}</span>
            </div>
          </Card>

          <Card className="p-6 space-y-3">
            <h3 className="font-serif text-xl font-bold text-[#3D0E1B]">Transactions</h3>
            {transactions.length === 0 ? (
              <p className="text-xs text-[#6E5A52]">No payments recorded yet.</p>
            ) : (
              transactions.map((t) => (
                <div key={t._id} className="p-3 rounded-xl bg-[#FAF6F0] border border-[#EFE7DA] text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="font-mono font-bold">{t.transactionCode}</span>
                    <Badge status={t.status} />
                  </div>
                  <div className="flex justify-between text-[#6E5A52]">
                    <span className="capitalize">{t.paymentType}</span>
                    <strong>{formatINR(t.amountPaise)}</strong>
                  </div>
                </div>
              ))
            )}
          </Card>

          <Card className="p-6 space-y-3">
            <h3 className="font-serif text-xl font-bold text-[#3D0E1B]">Audit History</h3>
            <div className="space-y-3">
              {history.map((h) => (
                <div key={h._id} className="border-l-2 border-[#C8A253] pl-3 text-xs">
                  <div className="font-bold text-[#3D0E1B]">{h.newStatus}</div>
                  <div className="text-[#6E5A52]">{h.remarks}</div>
                  <div className="text-[10px] text-[#6E5A52]/80 mt-0.5">
                    {formatDateTime(h.createdAt)} • {h.changedByName} ({h.changedByRole})
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Decision Dialog */}
      <ConfirmDialog
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => executeDecision(confirmAction)}
        loading={deciding}
        variant={confirmAction === 'Rejected' ? 'danger' : 'primary'}
        title={`${confirmAction} Booking ${booking.bookingCode}`}
        message={
          <div className="space-y-3">
            <p>
              Set booking status to <strong>{confirmAction}</strong> and notify {booking.contactInfo?.fullName}.
            </p>
            <textarea
              rows={3}
              value={decisionRemarks}
              onChange={(e) => setDecisionRemarks(e.target.value)}
              placeholder={
                confirmAction === 'Rejected'
                  ? 'Rejection reason (required)...'
                  : 'Admin remarks for customer...'
              }
              className="w-full bg-white border border-[#EFE7DA] rounded-xl p-3 text-xs outline-none"
            />
            {confirmAction === 'Accepted' && booking.pricing.amountPaidPaise === 0 && (
              <input
                type="number"
                value={confirmedTotalInr}
                onChange={(e) => setConfirmedTotalInr(e.target.value)}
                placeholder="Optional confirmed budget override (INR)"
                className="w-full bg-white border border-[#EFE7DA] rounded-xl px-3 py-2 text-xs outline-none"
              />
            )}
          </div>
        }
        confirmText={`Confirm ${confirmAction}`}
      />
    </div>
  );
};
