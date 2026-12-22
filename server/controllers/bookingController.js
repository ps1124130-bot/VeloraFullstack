import { Booking, BookingDraft, Invoice, Transaction } from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as bookingService from '../services/bookingService.js';
import { uploadBufferToStorage } from '../services/cloudinaryService.js';

export const getBookingDraft = asyncHandler(async (req, res) => {
  const draft = await BookingDraft.findOne({ customer: req.user._id }).lean();
  res.json({ success: true, draft: draft || null });
});

export const saveBookingDraft = asyncHandler(async (req, res) => {
  const {
    occasionId = '',
    packageId = '',
    selectedCustomizations = [],
    commonFields = {},
    occasionDetails = {},
    referenceImages = [],
  } = req.body || {};

  const draft = await BookingDraft.findOneAndUpdate(
    { customer: req.user._id },
    {
      $set: {
        customer: req.user._id,
        occasionId,
        packageId,
        selectedCustomizations,
        commonFields,
        occasionDetails,
        referenceImages,
      },
    },
    { upsert: true, new: true }
  );

  res.json({ success: true, draft });
});

export const deleteBookingDraft = asyncHandler(async (req, res) => {
  await BookingDraft.deleteOne({ customer: req.user._id });
  res.json({ success: true, message: 'Booking draft cleared.' });
});

export const createBooking = asyncHandler(async (req, res) => {
  let payload = req.body;
  if (typeof req.body.payload === 'string') {
    payload = JSON.parse(req.body.payload);
  }

  const uploadedReferenceImages = [];
  if (req.files && Array.isArray(req.files) && req.files.length > 0) {
    for (const file of req.files) {
      const uploaded = await uploadBufferToStorage(file, 'velora/references');
      uploadedReferenceImages.push(uploaded);
    }
  } else if (Array.isArray(payload.referenceImages)) {
    uploadedReferenceImages.push(...payload.referenceImages);
  }

  const booking = await bookingService.createCustomerBooking({
    customer: req.user,
    payload,
    uploadedReferenceImages,
  });

  res.status(201).json({
    success: true,
    message: 'Booking created. Please complete the advance payment to submit your request.',
    booking,
  });
});

export const uploadReferenceImagesOnly = asyncHandler(async (req, res) => {
  const uploaded = [];
  if (req.files && Array.isArray(req.files)) {
    for (const file of req.files) {
      uploaded.push(await uploadBufferToStorage(file, 'velora/references'));
    }
  }
  res.status(201).json({ success: true, images: uploaded });
});

export const getMyBookings = asyncHandler(async (req, res) => {
  const { status, search, page, limit } = req.query;
  const result = await bookingService.getCustomerBookings({
    customerId: req.user._id,
    status,
    search,
    page,
    limit,
  });
  res.json({ success: true, ...result });
});

export const getBookingDetails = asyncHandler(async (req, res) => {
  const data = await bookingService.getBookingByIdForActor({
    bookingId: req.params.id,
    actor: req.user,
  });

  const [transactions, invoices] = await Promise.all([
    Transaction.find({ booking: data.booking._id }).sort({ createdAt: -1 }),
    Invoice.find({ booking: data.booking._id }).sort({ createdAt: -1 }),
  ]);

  res.json({ success: true, ...data, transactions, invoices });
});

export const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await bookingService.cancelCustomerBooking({
    bookingId: req.params.id,
    customer: req.user,
    reason: req.body?.reason,
  });
  res.json({ success: true, message: 'Booking cancelled successfully.', booking });
});

export const respondProposal = asyncHandler(async (req, res) => {
  const booking = await bookingService.respondToRevisedProposal({
    bookingId: req.params.id,
    customer: req.user,
    action: req.body?.action,
  });
  res.json({
    success: true,
    message: `Revised proposal ${req.body?.action}.`,
    booking,
  });
});

export const getCustomerDashboardOverview = asyncHandler(async (req, res) => {
  const customerId = req.user._id;
  const bookings = await Booking.find({ customer: customerId })
    .populate('occasion', 'name slug image')
    .sort({ eventDate: 1 });

  const now = new Date();
  const counts = {
    totalBookings: bookings.length,
    pendingBookings: 0,
    acceptedBookings: 0,
    rejectedBookings: 0,
    completedEvents: 0,
    pendingPaymentsCount: 0,
    totalPaidPaise: 0,
    pendingBalancePaise: 0,
  };

  for (const b of bookings) {
    if (['Pending', 'Payment Pending'].includes(b.status)) counts.pendingBookings += 1;
    if (['Accepted', 'Confirmed', 'In Progress'].includes(b.status)) counts.acceptedBookings += 1;
    if (b.status === 'Rejected') counts.rejectedBookings += 1;
    if (b.status === 'Completed') counts.completedEvents += 1;
    if (!['Rejected', 'Cancelled', 'Not Selected'].includes(b.status) && b.pricing.remainingBalancePaise > 0) {
      counts.pendingPaymentsCount += 1;
      counts.pendingBalancePaise += b.pricing.remainingBalancePaise;
    }
    counts.totalPaidPaise += b.pricing.amountPaidPaise || 0;
  }

  const upcomingOccasions = bookings
    .filter(
      (b) =>
        new Date(b.eventDate) >= now &&
        !['Rejected', 'Cancelled', 'Not Selected', 'Completed'].includes(b.status)
    )
    .slice(0, 5);

  const recentBookings = [...bookings]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  res.json({
    success: true,
    overview: counts,
    upcomingOccasions,
    recentBookings,
  });
});

export const getOccasionHistory = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({
    customer: req.user._id,
    status: { $in: ['Completed', 'Confirmed', 'Accepted', 'In Progress'] },
  })
    .populate('occasion', 'name slug image')
    .populate('package', 'name tier image')
    .sort({ eventDate: -1 })
    .lean();

  const bookingIds = bookings.map((b) => b._id);
  const [transactions, invoices] = await Promise.all([
    Transaction.find({ booking: { $in: bookingIds }, status: 'Successful' }).sort({ paidAt: -1 }).lean(),
    Invoice.find({ booking: { $in: bookingIds } }).sort({ issuedAt: -1 }).lean(),
  ]);

  const enriched = bookings.map((b) => ({
    ...b,
    transactions: transactions.filter((t) => t.booking.toString() === b._id.toString()),
    invoices: invoices.filter((i) => i.booking.toString() === b._id.toString()),
  }));

  res.json({ success: true, history: enriched });
});
