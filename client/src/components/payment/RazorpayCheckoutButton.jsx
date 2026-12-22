import { useState } from 'react';
import { CreditCard, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatINR } from '../../utils/format';
import { Button, Modal } from '../common/UI';

export const RazorpayCheckoutButton = ({
  booking,
  paymentType = 'advance',
  amountPaise,
  label = 'Pay Advance Now',
  onSuccess,
  onFailure,
  disabled = false,
  className = '',
}) => {
  const [loading, setLoading] = useState(false);
  const [sandboxModal, setSandboxModal] = useState(null);
  const { user } = useAuth();
  const toast = useToast();

  const initiatePayment = async () => {
    if (!booking?._id) return;
    setLoading(true);
    const idempotencyKey = `pay_${booking._id}_${paymentType}_${Date.now()}`;

    try {
      const { data } = await api.post('/payments/orders', {
        bookingId: booking._id,
        paymentType,
        idempotencyKey,
      });

      const { order } = data;

      // If Razorpay live test keys are not configured, open our interactive Razorpay Test Sandbox Modal
      // which verifies via the exact backend HMAC verification endpoint
      if (order.sandboxMode || !window.Razorpay) {
        setSandboxModal({ order });
        setLoading(false);
        return;
      }

      const options = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'VELORA Luxury Events',
        description: `${paymentType === 'advance' ? 'Advance' : 'Balance'} Payment — ${booking.bookingCode}`,
        order_id: order.id,
        prefill: {
          name: booking.contactInfo?.fullName || user?.fullName,
          email: booking.contactInfo?.email || user?.email,
          contact: booking.contactInfo?.phone || user?.phone,
        },
        theme: { color: '#5A1828' },
        handler: async (response) => {
          try {
            setLoading(true);
            const verifyRes = await api.post('/payments/verify', {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            toast.success('Payment verified! Your booking has been updated.');
            onSuccess?.(verifyRes.data);
          } catch (verErr) {
            const msg = extractApiError(verErr, 'Payment signature verification failed.');
            toast.error(msg);
            onFailure?.(msg);
          } finally {
            setLoading(false);
          }
        },
        modal: {
          ondismiss: async () => {
            await api.post('/payments/failed', {
              razorpayOrderId: order.id,
              reason: 'Checkout dismissed by customer',
            }).catch(() => {});
            setLoading(false);
            toast.info('Payment was cancelled. Your booking draft is preserved.');
            onFailure?.('Payment cancelled');
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', async (resp) => {
        await api.post('/payments/failed', {
          razorpayOrderId: order.id,
          reason: resp.error?.description || 'Gateway failure',
        }).catch(() => {});
        toast.error(resp.error?.description || 'Payment failed at gateway.');
        setLoading(false);
        onFailure?.(resp.error?.description);
      });
      rzp.open();
    } catch (err) {
      const msg = extractApiError(err, 'Unable to initiate payment order.');
      toast.error(msg);
      setLoading(false);
      onFailure?.(msg);
    }
  };

  const handleSandboxConfirm = async (succeed) => {
    if (!sandboxModal?.order) return;
    setLoading(true);
    try {
      if (succeed) {
        const { data } = await api.post('/payments/verify', {
          razorpayOrderId: sandboxModal.order.id,
          simulateSandbox: true,
        });
        toast.success('Razorpay Test Payment verified successfully!');
        setSandboxModal(null);
        onSuccess?.(data);
      } else {
        await api.post('/payments/failed', {
          razorpayOrderId: sandboxModal.order.id,
          reason: 'Simulated test payment failure',
        });
        toast.error('Payment failed. Your booking form and draft remain saved.');
        setSandboxModal(null);
        onFailure?.('Simulated failure');
      }
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button
        onClick={initiatePayment}
        loading={loading}
        disabled={disabled || !amountPaise || amountPaise <= 0}
        className={className}
      >
        <CreditCard className="w-4 h-4" />
        {label} ({formatINR(amountPaise)})
      </Button>

      <Modal
        open={Boolean(sandboxModal)}
        onClose={() => setSandboxModal(null)}
        title="Razorpay Test Mode Checkout"
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div className="bg-white rounded-xl p-4 border border-[#EFE7DA]">
            <div className="flex items-center justify-between text-xs text-[#6E5A52] mb-1">
              <span>Booking Reference</span>
              <span className="font-mono font-semibold text-[#3D0E1B]">{booking?.bookingCode}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-[#6E5A52] mb-2">
              <span>Razorpay Order ID</span>
              <span className="font-mono text-[#2B211E]">{sandboxModal?.order?.id}</span>
            </div>
            <div className="pt-2 border-t border-[#EFE7DA] flex items-center justify-between">
              <span className="text-sm font-semibold text-[#3D0E1B]">Payable Amount</span>
              <span className="text-xl font-bold text-[#5A1828]">
                {formatINR(sandboxModal?.order?.amount || amountPaise)}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2.5 text-xs text-[#6E5A52] bg-[#EFE7DA]/60 p-3 rounded-xl">
            <ShieldCheck className="w-4 h-4 text-[#5A1828] shrink-0 mt-0.5" />
            <span>
              {sandboxModal?.order?.gatewayWarning ? (
                <>
                  <strong>Notice:</strong> {sandboxModal.order.gatewayWarning} Update{' '}
                  <code>RAZORPAY_KEY_ID</code> &amp; <code>RAZORPAY_KEY_SECRET</code> in{' '}
                  <code>server/.env</code> to use the live Razorpay popup. Signature is still
                  cryptographically verified on the backend.
                </>
              ) : (
                <>
                  Running in Razorpay Test Sandbox mode (configure <code>RAZORPAY_KEY_ID</code> &amp;{' '}
                  <code>RAZORPAY_KEY_SECRET</code> in <code>server/.env</code> for live Razorpay modal).
                  Signature is cryptographically verified on the backend.
                </>
              )}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <Button
              className="flex-1"
              loading={loading}
              onClick={() => handleSandboxConfirm(true)}
            >
              <CheckCircle2 className="w-4 h-4" /> Complete Test Payment
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              loading={loading}
              onClick={() => handleSandboxConfirm(false)}
            >
              Simulate Failure
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
};
