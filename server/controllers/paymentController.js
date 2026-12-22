import { Invoice, Transaction } from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as paymentService from '../services/paymentService.js';
import { generateInvoicePdfBuffer } from '../services/invoiceService.js';

export const createOrder = asyncHandler(async (req, res) => {
  const { bookingId, paymentType, idempotencyKey } = req.body;
  const result = await paymentService.createPaymentOrder({
    bookingId,
    customer: req.user,
    paymentType,
    idempotencyKey,
  });

  res.status(201).json({
    success: true,
    ...result,
  });
});

export const verifyPayment = asyncHandler(async (req, res) => {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature, simulateSandbox } = req.body;
  const result = await paymentService.verifyRazorpayPayment({
    customer: req.user,
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    simulateSandbox,
  });

  res.json({
    success: true,
    message: result.alreadyProcessed ? 'Payment already verified.' : 'Payment verified successfully.',
    ...result,
  });
});

export const markPaymentFailed = asyncHandler(async (req, res) => {
  const { razorpayOrderId, reason } = req.body;
  const transaction = await paymentService.recordFailedPayment({
    customer: req.user,
    razorpayOrderId,
    reason,
  });
  res.json({ success: true, transaction });
});

export const razorpayWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  const rawBody = req.rawBody || JSON.stringify(req.body);
  const result = await paymentService.processRazorpayWebhook({ rawBody, signature });
  res.json({ success: true, ...result });
});

export const getMyTransactions = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 15 } = req.query;
  const query = { customer: req.user._id };
  if (status && status !== 'All') {
    query.status = status;
  }

  const skip = (Math.max(1, Number(page)) - 1) * Number(limit);
  const [items, total] = await Promise.all([
    Transaction.find(query)
      .populate('booking', 'bookingCode occasionName eventDate status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Transaction.countDocuments(query),
  ]);

  const invoices = await Invoice.find({ customer: req.user._id }).select('invoiceNumber transaction').lean();
  const invoiceMap = new Map(invoices.map((i) => [i.transaction.toString(), i]));

  const enriched = items.map((txn) => {
    const obj = txn.toObject();
    obj.invoice = invoiceMap.get(txn._id.toString()) || null;
    return obj;
  });

  res.json({
    success: true,
    items: enriched,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.max(1, Math.ceil(total / Number(limit))),
    },
  });
});

export const getMyInvoices = asyncHandler(async (req, res) => {
  const invoices = await Invoice.find({ customer: req.user._id })
    .populate('booking', 'bookingCode occasionName eventDate eventLocation')
    .populate('transaction', 'transactionCode razorpayPaymentId status paidAt')
    .sort({ issuedAt: -1 });
  res.json({ success: true, invoices });
});

export const downloadInvoicePdf = asyncHandler(async (req, res) => {
  const pdfBuffer = await generateInvoicePdfBuffer({
    invoiceId: req.params.id,
    actor: req.user,
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="VELORA-Invoice-${req.params.id}.pdf"`);
  res.send(pdfBuffer);
});
