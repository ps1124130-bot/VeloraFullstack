import crypto from 'crypto';
import { Booking, BookingDraft, BookingStatusHistory, Invoice, Transaction } from '../models/index.js';
import { env } from '../config/env.js';
import { getRazorpayClient, isRazorpayConfigured } from '../config/razorpay.js';
import { AppError } from '../utils/AppError.js';
import { formatINR } from '../utils/currency.js';
import { createNotification, notifyAdmins } from './notificationService.js';

const getRazorpayVerificationSecret = () => {
  if (isRazorpayConfigured) return env.razorpayKeySecret;
  // Deterministic test/sandbox secret when real Razorpay credentials aren't configured in dev/test
  return env.razorpayKeySecret && !env.razorpayKeySecret.includes('your_razorpay')
    ? env.razorpayKeySecret
    : 'velora_local_test_rzp_secret';
};

const generateTransactionCode = () => {
  return `TXN-VEL-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
};

const generateInvoiceNumber = () => {
  const yr = new Date().getFullYear();
  return `INV-VEL-${yr}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
};

export const createPaymentOrder = async ({ bookingId, customer, paymentType = 'advance', idempotencyKey }) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');
  }

  if (booking.customer.toString() !== customer._id.toString()) {
    throw new AppError('Access denied. Cannot initiate payment for another customer.', 403, 'FORBIDDEN');
  }

  if (['Rejected', 'Cancelled', 'Not Selected'].includes(booking.status)) {
    throw new AppError(`Payments are disabled for bookings with status ${booking.status}.`, 400, 'BOOKING_CLOSED');
  }

  // Always compute payable amount strictly on the backend!
  let amountPaise = 0;
  if (paymentType === 'advance') {
    if (booking.pricing.amountPaidPaise >= booking.pricing.requiredAdvancePaise) {
      throw new AppError('Advance payment has already been completed.', 400, 'ADVANCE_ALREADY_PAID');
    }
    amountPaise = booking.pricing.requiredAdvancePaise - booking.pricing.amountPaidPaise;
  } else if (paymentType === 'remaining' || paymentType === 'full') {
    if (booking.pricing.remainingBalancePaise <= 0) {
      throw new AppError('No remaining balance is due for this booking.', 400, 'NO_BALANCE_DUE');
    }
    amountPaise = booking.pricing.remainingBalancePaise;
  } else {
    throw new AppError('Invalid payment type.', 400, 'INVALID_PAYMENT_TYPE');
  }

  if (amountPaise <= 0) {
    throw new AppError('Calculated payable amount must be positive.', 400, 'INVALID_AMOUNT');
  }

  if (idempotencyKey) {
    const existingPending = await Transaction.findOne({
      booking: booking._id,
      customer: customer._id,
      idempotencyKey,
    });
    if (existingPending) {
      const isExistingSandbox = existingPending.razorpayOrderId?.startsWith('order_sim_');
      return {
        transaction: existingPending,
        order: {
          id: existingPending.razorpayOrderId,
          amount: existingPending.amountPaise,
          currency: existingPending.currency,
          keyId: !isExistingSandbox && isRazorpayConfigured ? env.razorpayKeyId : 'rzp_test_velora_sandbox',
          sandboxMode: isExistingSandbox || !isRazorpayConfigured,
        },
      };
    }
  }

  let order;
  let usedSandbox = false;
  let gatewayWarning = '';
  const razorpay = getRazorpayClient();

  if (razorpay) {
    try {
      order = await razorpay.orders.create({
        amount: amountPaise,
        currency: 'INR',
        receipt: `${booking.bookingCode}_${paymentType}_${Date.now()}`.slice(0, 40),
        notes: {
          bookingId: booking._id.toString(),
          bookingCode: booking.bookingCode,
          paymentType,
          customerId: customer._id.toString(),
        },
      });
    } catch (rzpErr) {
      const rzpDesc = rzpErr?.error?.description || rzpErr?.message || 'Razorpay order creation failed.';
      if (env.nodeEnv === 'production') {
        throw new AppError(`Payment gateway error: ${rzpDesc}`, 502, 'RAZORPAY_GATEWAY_ERROR');
      }
      // In development/test, fall back cleanly to local HMAC-verified Razorpay Sandbox if keys fail authentication or network is unreachable
      console.warn(`[VELORA Razorpay Fallback] ${rzpDesc} — falling back to Test Sandbox mode.`);
      usedSandbox = true;
      gatewayWarning = `Razorpay live test gateway returned "${rzpDesc}". Using local Test Sandbox mode.`;
      order = {
        id: `order_sim_${crypto.randomBytes(8).toString('hex')}`,
        amount: amountPaise,
        currency: 'INR',
      };
    }
  } else {
    usedSandbox = true;
    order = {
      id: `order_sim_${crypto.randomBytes(8).toString('hex')}`,
      amount: amountPaise,
      currency: 'INR',
    };
  }

  const transaction = await Transaction.create({
    transactionCode: generateTransactionCode(),
    booking: booking._id,
    customer: customer._id,
    amountPaise,
    currency: 'INR',
    paymentType,
    method: 'razorpay',
    status: 'Pending',
    razorpayOrderId: order.id,
    idempotencyKey: idempotencyKey || undefined,
    auditTrail: [
      {
        event: 'ORDER_CREATED',
        details: {
          razorpayOrderId: order.id,
          amountPaise,
          paymentType,
          sandboxMode: usedSandbox,
          ...(gatewayWarning ? { gatewayWarning } : {}),
        },
      },
    ],
  });

  return {
    transaction,
    order: {
      id: order.id,
      amount: amountPaise,
      currency: 'INR',
      keyId: !usedSandbox && isRazorpayConfigured ? env.razorpayKeyId : 'rzp_test_velora_sandbox',
      sandboxMode: usedSandbox,
      ...(gatewayWarning ? { gatewayWarning } : {}),
      bookingCode: booking.bookingCode,
    },
  };
};

export const computeExpectedSignature = (orderId, paymentId) => {
  const secret = getRazorpayVerificationSecret();
  return crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
};

const safeTimingCompare = (a, b) => {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
};

const finalizeSuccessfulPayment = async ({ transaction, razorpayPaymentId, razorpaySignature, viaWebhook = false }) => {
  // Idempotent guard: if already marked Successful, never duplicate balance updates or invoices
  if (transaction.status === 'Successful') {
    const booking = await Booking.findById(transaction.booking);
    const invoice = await Invoice.findOne({ transaction: transaction._id });
    return { transaction, booking, invoice, alreadyProcessed: true };
  }

  transaction.status = 'Successful';
  transaction.razorpayPaymentId = razorpayPaymentId || transaction.razorpayPaymentId;
  if (razorpaySignature) {
    transaction.razorpaySignature = razorpaySignature;
  }
  if (viaWebhook) {
    transaction.webhookVerified = true;
  }
  transaction.paidAt = transaction.paidAt || new Date();
  transaction.auditTrail.push({
    event: viaWebhook ? 'WEBHOOK_PAYMENT_CAPTURED' : 'SIGNATURE_VERIFIED',
    details: {
      razorpayPaymentId: transaction.razorpayPaymentId,
      amountPaise: transaction.amountPaise,
    },
  });
  await transaction.save();

  const booking = await Booking.findById(transaction.booking).populate('customer', 'fullName email');
  if (!booking) {
    throw new AppError('Associated booking missing.', 404, 'BOOKING_NOT_FOUND');
  }

  const prevStatus = booking.status;
  booking.pricing.amountPaidPaise = (booking.pricing.amountPaidPaise || 0) + transaction.amountPaise;
  booking.pricing.remainingBalancePaise = Math.max(
    0,
    booking.pricing.confirmedTotalPaise - booking.pricing.amountPaidPaise
  );

  if (booking.pricing.remainingBalancePaise === 0) {
    booking.paymentStatus = 'Paid';
  } else {
    booking.paymentStatus = 'Partial';
  }

  // Transition booking status cleanly based on lifecycle
  if (booking.status === 'Payment Pending') {
    booking.status = 'Pending';
    booking.submittedAt = booking.submittedAt || new Date();
  } else if (booking.status === 'Accepted' && booking.pricing.remainingBalancePaise === 0) {
    booking.status = 'Confirmed';
  }

  await booking.save();

  // Clear any saved MongoDB booking draft once payment succeeds
  await BookingDraft.deleteOne({ customer: booking.customer._id }).catch(() => {});

  if (prevStatus !== booking.status) {
    await BookingStatusHistory.create({
      booking: booking._id,
      previousStatus: prevStatus,
      newStatus: booking.status,
      changedBy: booking.customer._id,
      changedByName: booking.customer.fullName,
      changedByRole: 'system',
      remarks: `Payment verified (${formatINR(transaction.amountPaise)}). Booking transitioned to ${booking.status}.`,
      metadata: { transactionCode: transaction.transactionCode },
    });
  }

  // Create verified Invoice record (idempotent via unique transaction index)
  let invoice = await Invoice.findOne({ transaction: transaction._id });
  if (!invoice) {
    const lineItems = [
      {
        description: `${booking.occasionName} — ${booking.packageSnapshot?.name || 'Package'} (${booking.packageSnapshot?.tier || 'Standard'})`,
        category: 'Package',
        amountPaise: booking.pricing.packagePricePaise,
      },
      ...(booking.customizations || []).map((c) => ({
        description: c.name,
        category: 'Customization',
        amountPaise: c.pricePaise,
      })),
      ...(booking.extraCharges || []).map((e) => ({
        description: e.label,
        category: 'Additional Service',
        amountPaise: e.amountPaise,
      })),
    ];

    invoice = await Invoice.create({
      invoiceNumber: generateInvoiceNumber(),
      booking: booking._id,
      customer: booking.customer._id,
      transaction: transaction._id,
      lineItems,
      subtotalPaise: booking.pricing.subtotalPaise,
      taxPaise: booking.pricing.taxPaise,
      totalAmountPaise: booking.pricing.confirmedTotalPaise,
      amountPaidInThisTransactionPaise: transaction.amountPaise,
      cumulativeAmountPaidPaise: booking.pricing.amountPaidPaise,
      remainingAmountPaise: booking.pricing.remainingBalancePaise,
      paymentStatus: booking.pricing.remainingBalancePaise === 0 ? 'Paid' : 'Partial',
    });
  }

  await createNotification({
    recipientId: booking.customer._id,
    recipientRole: 'customer',
    type: 'payment_confirmed',
    title: `Payment Confirmed — ${booking.bookingCode}`,
    message: `We received ${formatINR(transaction.amountPaise)} for ${booking.occasionName}. Invoice ${invoice.invoiceNumber} is now available for download.`,
    link: `/customer/bookings/${booking._id}`,
    relatedBooking: booking._id,
    sendMail: true,
    emailSubject: `VELORA Payment Receipt & Invoice ${invoice.invoiceNumber}`,
  });

  await notifyAdmins({
    type: 'payment_received',
    title: `Payment Received (${formatINR(transaction.amountPaise)}) — ${booking.bookingCode}`,
    message: `${booking.contactInfo.fullName} completed a ${transaction.paymentType} payment for ${booking.occasionName}.`,
    link: `/admin/bookings/${booking._id}`,
    relatedBooking: booking._id,
    sendMail: true,
  });

  return { transaction, booking, invoice, alreadyProcessed: false };
};

export const verifyRazorpayPayment = async ({
  customer,
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
  simulateSandbox = false,
}) => {
  const transaction = await Transaction.findOne({ razorpayOrderId });
  if (!transaction) {
    throw new AppError('Payment transaction order not found.', 404, 'TRANSACTION_NOT_FOUND');
  }

  if (customer.role !== 'admin' && transaction.customer.toString() !== customer._id.toString()) {
    throw new AppError('Access denied for this transaction.', 403, 'FORBIDDEN');
  }

  // Idempotency: duplicate payment verification check
  if (transaction.status === 'Successful') {
    const booking = await Booking.findById(transaction.booking);
    const invoice = await Invoice.findOne({ transaction: transaction._id });
    return { transaction, booking, invoice, alreadyProcessed: true };
  }

  // Also ensure same razorpayPaymentId hasn't been used in another transaction
  if (razorpayPaymentId) {
    const dupPayment = await Transaction.findOne({
      razorpayPaymentId,
      _id: { $ne: transaction._id },
      status: 'Successful',
    });
    if (dupPayment) {
      throw new AppError('Duplicate payment reference detected.', 409, 'DUPLICATE_PAYMENT');
    }
  }

  // In sandbox mode when Razorpay keys aren't configured or the order is a local sandbox order,
  // allow client sandbox checkout helper to produce valid HMAC
  let effectiveSignature = razorpaySignature;
  let effectivePaymentId = razorpayPaymentId;
  const isSandboxOrder = razorpayOrderId.startsWith('order_sim_') || !isRazorpayConfigured;
  if (simulateSandbox && isSandboxOrder && env.nodeEnv !== 'production') {
    effectivePaymentId = effectivePaymentId || `pay_sim_${crypto.randomBytes(6).toString('hex')}`;
    effectiveSignature = effectiveSignature || computeExpectedSignature(razorpayOrderId, effectivePaymentId);
  }

  const expectedSignature = computeExpectedSignature(razorpayOrderId, effectivePaymentId);
  if (!safeTimingCompare(expectedSignature, effectiveSignature)) {
    transaction.status = 'Failed';
    transaction.failureReason = 'Invalid Razorpay signature verification.';
    transaction.auditTrail.push({
      event: 'SIGNATURE_VERIFICATION_FAILED',
      details: { razorpayPaymentId: effectivePaymentId },
    });
    await transaction.save();

    await notifyAdmins({
      type: 'payment_failed',
      title: `Payment Verification Failed`,
      message: `Signature verification failed for order ${razorpayOrderId}.`,
      link: '/admin/pending-payments',
      relatedBooking: transaction.booking,
    });

    throw new AppError('Payment signature verification failed.', 400, 'INVALID_PAYMENT_SIGNATURE');
  }

  return finalizeSuccessfulPayment({
    transaction,
    razorpayPaymentId: effectivePaymentId,
    razorpaySignature: effectiveSignature,
    viaWebhook: false,
  });
};

export const recordFailedPayment = async ({ customer, razorpayOrderId, reason = 'Payment cancelled or failed at gateway' }) => {
  const transaction = await Transaction.findOne({ razorpayOrderId });
  if (!transaction) {
    throw new AppError('Transaction not found.', 404, 'TRANSACTION_NOT_FOUND');
  }
  if (transaction.customer.toString() !== customer._id.toString()) {
    throw new AppError('Access denied.', 403, 'FORBIDDEN');
  }
  if (transaction.status === 'Successful') {
    return transaction;
  }

  transaction.status = 'Failed';
  transaction.failureReason = reason;
  transaction.auditTrail.push({
    event: 'PAYMENT_FAILED',
    details: { reason },
  });
  await transaction.save();

  const booking = await Booking.findById(transaction.booking);
  if (booking && booking.pricing.amountPaidPaise === 0) {
    booking.paymentStatus = 'Failed';
    await booking.save();
  }

  await notifyAdmins({
    type: 'payment_failed',
    title: `Failed Payment Attempt — ${booking?.bookingCode || razorpayOrderId}`,
    message: `${customer.fullName} had a failed payment attempt: ${reason}`,
    link: '/admin/pending-payments',
    relatedBooking: booking?._id,
  });

  return transaction;
};

export const processRazorpayWebhook = async ({ rawBody, signature }) => {
  const webhookSecret = env.razorpayWebhookSecret && !env.razorpayWebhookSecret.includes('your_razorpay')
    ? env.razorpayWebhookSecret
    : getRazorpayVerificationSecret();

  const expected = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
  if (!safeTimingCompare(expected, signature)) {
    throw new AppError('Invalid Razorpay webhook signature.', 400, 'INVALID_WEBHOOK_SIGNATURE');
  }

  const eventPayload = typeof rawBody === 'string' || Buffer.isBuffer(rawBody)
    ? JSON.parse(rawBody.toString('utf8'))
    : rawBody;

  const event = eventPayload.event;
  const paymentEntity = eventPayload.payload?.payment?.entity;
  if (!paymentEntity?.order_id) {
    return { handled: false, reason: 'No order_id in payload' };
  }

  const transaction = await Transaction.findOne({ razorpayOrderId: paymentEntity.order_id });
  if (!transaction) {
    return { handled: false, reason: 'Transaction not found' };
  }

  if (event === 'payment.captured' || event === 'order.paid') {
    if (paymentEntity.amount && paymentEntity.amount !== transaction.amountPaise) {
      transaction.auditTrail.push({
        event: 'WEBHOOK_AMOUNT_MISMATCH',
        details: { expected: transaction.amountPaise, received: paymentEntity.amount },
      });
      await transaction.save();
      throw new AppError('Webhook payment amount mismatch.', 400, 'AMOUNT_MISMATCH');
    }
    await finalizeSuccessfulPayment({
      transaction,
      razorpayPaymentId: paymentEntity.id,
      viaWebhook: true,
    });
    return { handled: true, event };
  }

  if (event === 'payment.failed' && transaction.status !== 'Successful') {
    transaction.status = 'Failed';
    transaction.failureReason = paymentEntity.error_description || 'Payment failed via webhook';
    transaction.auditTrail.push({ event: 'WEBHOOK_PAYMENT_FAILED', details: paymentEntity });
    await transaction.save();
    return { handled: true, event };
  }

  return { handled: true, event };
};
