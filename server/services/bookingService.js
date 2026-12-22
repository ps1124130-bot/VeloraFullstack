import crypto from 'crypto';
import {
  Booking,
  BookingStatusHistory,
  Customization,
  Occasion,
  Package,
  Reminder,
  Settings,
} from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { calculateBookingPricing, formatINR, inrToPaise } from '../utils/currency.js';
import { createNotification, notifyAdmins } from './notificationService.js';

const generateBookingCode = () => {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `VEL-${year}-${suffix}`;
};

export const getGlobalSettings = async () => {
  let settings = await Settings.findOne({ key: 'global' });
  if (!settings) {
    settings = await Settings.create({ key: 'global' });
  }
  return settings;
};

export const createCustomerBooking = async ({ customer, payload, uploadedReferenceImages = [] }) => {
  const {
    occasionId,
    packageId,
    customizationIds = [],
    contactInfo,
    eventDate,
    eventStartTime,
    eventLocation,
    venueType,
    expectedGuests,
    customerBudgetInr,
    occasionDetails = {},
    additionalRequirements = '',
    idempotencyKey,
  } = payload;

  if (idempotencyKey) {
    const existing = await Booking.findOne({
      customer: customer._id,
      idempotencyKey,
    })
      .populate('occasion', 'name slug')
      .populate('package', 'name tier pricePaise');
    if (existing) {
      return existing;
    }
  }

  const occasion = await Occasion.findById(occasionId);
  if (!occasion || !occasion.active) {
    throw new AppError('Selected occasion is unavailable.', 404, 'OCCASION_NOT_FOUND');
  }

  const pkg = await Package.findOne({ _id: packageId, occasion: occasion._id, active: true });
  if (!pkg) {
    throw new AppError('Selected package is unavailable for this occasion.', 404, 'PACKAGE_NOT_FOUND');
  }

  const uniqueCustIds = [...new Set((Array.isArray(customizationIds) ? customizationIds : []).map(String))];
  const selectedCustomizations = uniqueCustIds.length
    ? await Customization.find({ _id: { $in: uniqueCustIds }, active: true })
    : [];

  const customizationsSnapshot = selectedCustomizations.map((c) => ({
    customization: c._id,
    name: c.name,
    pricePaise: c.pricePaise,
  }));

  const customizationsTotalPaise = customizationsSnapshot.reduce((sum, c) => sum + c.pricePaise, 0);
  const settings = await getGlobalSettings();

  const pricingCalc = calculateBookingPricing({
    packagePricePaise: pkg.pricePaise,
    customizationsTotalPaise,
    taxPercentage: settings.taxPercentage ?? 18,
    advancePercentage: settings.defaultAdvancePercentage ?? 30,
  });

  const parsedEventDate = new Date(eventDate);
  if (Number.isNaN(parsedEventDate.getTime())) {
    throw new AppError('Invalid event date provided.', 400, 'INVALID_EVENT_DATE');
  }

  const deadlineDays = settings.paymentDeadlineDaysBeforeEvent ?? 3;
  const paymentDeadline = new Date(parsedEventDate.getTime() - deadlineDays * 24 * 60 * 60 * 1000);

  const booking = await Booking.create({
    bookingCode: generateBookingCode(),
    customer: customer._id,
    occasion: occasion._id,
    occasionName: occasion.name,
    package: pkg._id,
    packageSnapshot: {
      name: pkg.name,
      tier: pkg.tier,
      pricePaise: pkg.pricePaise,
      inclusions: pkg.inclusions,
    },
    customizations: customizationsSnapshot,
    extraCharges: [],
    contactInfo: {
      fullName: contactInfo?.fullName || customer.fullName,
      email: (contactInfo?.email || customer.email).toLowerCase().trim(),
      phone: contactInfo?.phone || customer.phone || '',
    },
    eventDate: parsedEventDate,
    eventStartTime,
    eventLocation,
    venueType: venueType || 'Indoor',
    expectedGuests: Number(expectedGuests),
    customerBudgetPaise: customerBudgetInr ? inrToPaise(customerBudgetInr) : 0,
    occasionDetails,
    additionalRequirements,
    referenceImages: uploadedReferenceImages,
    pricing: {
      ...pricingCalc,
      extraChargesTotalPaise: 0,
      amountPaidPaise: 0,
      remainingBalancePaise: pricingCalc.confirmedTotalPaise,
    },
    paymentDeadline,
    status: 'Payment Pending',
    paymentStatus: 'Unpaid',
    idempotencyKey: idempotencyKey || undefined,
  });

  await BookingStatusHistory.create({
    booking: booking._id,
    previousStatus: '',
    newStatus: 'Payment Pending',
    changedBy: customer._id,
    changedByName: customer.fullName,
    changedByRole: 'customer',
    remarks: 'Booking draft created awaiting advance payment.',
  });

  return booking;
};

export const getCustomerBookings = async ({ customerId, status, search, page = 1, limit = 12 }) => {
  const query = { customer: customerId };
  if (status && status !== 'All') {
    query.status = status;
  }
  if (search) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [
      { bookingCode: regex },
      { occasionName: regex },
      { eventLocation: regex },
      { 'packageSnapshot.name': regex },
    ];
  }

  const skip = (Math.max(1, Number(page)) - 1) * Number(limit);
  const [items, total] = await Promise.all([
    Booking.find(query)
      .populate('occasion', 'name slug image')
      .populate('package', 'name tier image')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Booking.countDocuments(query),
  ]);

  return {
    items,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.max(1, Math.ceil(total / Number(limit))),
    },
  };
};

export const getBookingByIdForActor = async ({ bookingId, actor }) => {
  const booking = await Booking.findById(bookingId)
    .populate('customer', 'fullName email phone avatar')
    .populate('occasion', 'name slug image')
    .populate('package', 'name tier image inclusions exclusions pricePaise');

  if (!booking) {
    throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');
  }

  if (actor.role !== 'admin' && booking.customer._id.toString() !== actor._id.toString()) {
    throw new AppError('Access denied. You cannot view another customer’s booking.', 403, 'FORBIDDEN');
  }

  const history = await BookingStatusHistory.find({ booking: booking._id }).sort({ createdAt: -1 });
  return { booking, history };
};

export const cancelCustomerBooking = async ({ bookingId, customer, reason = 'Cancelled by customer' }) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');
  }

  if (booking.customer.toString() !== customer._id.toString()) {
    throw new AppError('Access denied.', 403, 'FORBIDDEN');
  }

  if (['Completed', 'Cancelled', 'Rejected'].includes(booking.status)) {
    throw new AppError(`Cannot cancel a booking that is already ${booking.status}.`, 400, 'INVALID_STATUS_TRANSITION');
  }

  const prev = booking.status;
  booking.status = 'Cancelled';
  await booking.save();

  await BookingStatusHistory.create({
    booking: booking._id,
    previousStatus: prev,
    newStatus: 'Cancelled',
    changedBy: customer._id,
    changedByName: customer.fullName,
    changedByRole: 'customer',
    remarks: reason,
  });

  await notifyAdmins({
    type: 'booking_cancelled',
    title: `Booking Cancelled — ${booking.bookingCode}`,
    message: `${customer.fullName} cancelled ${booking.occasionName} (${booking.bookingCode}).`,
    link: `/admin/bookings/${booking._id}`,
    relatedBooking: booking._id,
    sendMail: true,
  });

  return booking;
};

export const adminDecisionOnBooking = async ({
  bookingId,
  admin,
  decision,
  remarks = '',
  confirmedTotalInr = null,
}) => {
  const validDecisions = ['Accepted', 'Rejected', 'Not Selected', 'In Progress', 'Completed', 'Confirmed'];
  if (!validDecisions.includes(decision)) {
    throw new AppError('Invalid booking decision status.', 400, 'INVALID_DECISION');
  }

  const booking = await Booking.findById(bookingId).populate('customer', 'fullName email');
  if (!booking) {
    throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');
  }

  const prevStatus = booking.status;

  if (decision === 'Rejected' && !remarks.trim()) {
    throw new AppError('A rejection reason is required.', 400, 'REJECTION_REASON_REQUIRED');
  }

  if (decision === 'Accepted' && confirmedTotalInr !== null && confirmedTotalInr !== undefined && confirmedTotalInr !== '') {
    const newTotalPaise = inrToPaise(confirmedTotalInr);
    // Do not silently increase price after payment without customer approval!
    if (booking.pricing.amountPaidPaise > 0 && newTotalPaise !== booking.pricing.confirmedTotalPaise) {
      throw new AppError(
        'Cannot silently alter total amount after payment. Send a Revised Proposal for customer approval instead.',
        400,
        'USE_REVISED_PROPOSAL'
      );
    }
    booking.pricing.confirmedTotalPaise = newTotalPaise;
    booking.pricing.requiredAdvancePaise = Math.round((newTotalPaise * booking.pricing.advancePercentage) / 100);
    booking.pricing.remainingBalancePaise = Math.max(0, newTotalPaise - booking.pricing.amountPaidPaise);
  }

  // If accepting and full payment already collected, mark Confirmed
  let targetStatus = decision;
  if (decision === 'Accepted' && booking.pricing.remainingBalancePaise === 0 && booking.pricing.amountPaidPaise > 0) {
    targetStatus = 'Confirmed';
  }

  booking.status = targetStatus;
  if (remarks) {
    booking.adminRemarks = remarks;
  }
  if (decision === 'Rejected') {
    booking.rejectionReason = remarks;
  }
  await booking.save();

  await BookingStatusHistory.create({
    booking: booking._id,
    previousStatus: prevStatus,
    newStatus: targetStatus,
    changedBy: admin._id,
    changedByName: admin.fullName,
    changedByRole: 'admin',
    remarks: remarks || `Status updated to ${targetStatus}`,
  });

  // Schedule automatic 7-day and 1-day upcoming event reminders when Accepted/Confirmed
  if (['Accepted', 'Confirmed'].includes(targetStatus)) {
    const settings = await getGlobalSettings();
    const intervals = settings.reminderIntervalsDays?.length ? settings.reminderIntervalsDays : [7, 1];
    for (const daysBefore of intervals) {
      const rDate = new Date(booking.eventDate.getTime() - daysBefore * 24 * 60 * 60 * 1000);
      if (rDate > new Date()) {
        await Reminder.findOneAndUpdate(
          { booking: booking._id, type: 'event_upcoming', intervalDaysBefore: daysBefore },
          {
            $setOnInsert: {
              title: `${booking.occasionName} in ${daysBefore} day(s) — ${booking.bookingCode}`,
              description: `Upcoming event for ${booking.contactInfo.fullName} at ${booking.eventLocation}`,
              booking: booking._id,
              customer: booking.customer._id,
              reminderDate: rDate,
              type: 'event_upcoming',
              intervalDaysBefore: daysBefore,
              status: 'pending',
              createdBy: admin._id,
            },
          },
          { upsert: true }
        );
      }
    }
  }

  const notifTypeMap = {
    Accepted: 'booking_accepted',
    Confirmed: 'booking_accepted',
    Rejected: 'booking_rejected',
    'Not Selected': 'booking_not_selected',
    'In Progress': 'booking_in_progress',
    Completed: 'booking_completed',
  };

  let extraInfo = '';
  if (decision === 'Rejected' && booking.pricing.amountPaidPaise > 0) {
    extraInfo = ` As per VELORA refund policy, your paid advance of ${formatINR(booking.pricing.amountPaidPaise)} is eligible for full refund processing.`;
  }

  await createNotification({
    recipientId: booking.customer._id,
    recipientRole: 'customer',
    type: notifTypeMap[targetStatus] || 'booking_update',
    title: `Booking ${targetStatus} — ${booking.bookingCode}`,
    message: `Your ${booking.occasionName} request (${booking.bookingCode}) status is now ${targetStatus}.${remarks ? ` Note: ${remarks}` : ''}${extraInfo}`,
    link: `/customer/bookings/${booking._id}`,
    relatedBooking: booking._id,
    sendMail: true,
    emailSubject: `VELORA Booking Update: ${booking.bookingCode} is ${targetStatus}`,
  });

  return booking;
};

export const proposeBookingRevision = async ({
  bookingId,
  admin,
  packageId,
  customizationIds = [],
  extraCharges = [],
  proposedTotalInr,
  advancePercentage,
  reason,
  internalNotes,
}) => {
  const booking = await Booking.findById(bookingId).populate('customer', 'fullName email');
  if (!booking) {
    throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');
  }

  if (internalNotes !== undefined) {
    booking.internalNotes = internalNotes;
  }

  const settings = await getGlobalSettings();
  const targetPkg = packageId ? await Package.findById(packageId) : await Package.findById(booking.package);
  if (!targetPkg) {
    throw new AppError('Package not found.', 404, 'PACKAGE_NOT_FOUND');
  }

  const custDocs = customizationIds?.length
    ? await Customization.find({ _id: { $in: customizationIds } })
    : [];
  const custSnapshot = custDocs.map((c) => ({
    customization: c._id,
    name: c.name,
    pricePaise: c.pricePaise,
  }));
  const custTotal = custSnapshot.reduce((s, c) => s + c.pricePaise, 0);

  const normalizedExtras = (Array.isArray(extraCharges) ? extraCharges : [])
    .filter((e) => e && e.label && Number(e.amountInr) >= 0)
    .map((e) => ({
      label: e.label.trim(),
      amountPaise: inrToPaise(e.amountInr),
    }));
  const extrasTotal = normalizedExtras.reduce((s, e) => s + e.amountPaise, 0);

  const taxPct = booking.pricing.taxPercentage ?? settings.taxPercentage ?? 18;
  const advPct = advancePercentage ? Number(advancePercentage) : booking.pricing.advancePercentage ?? 30;

  let calculatedTotalPaise;
  if (proposedTotalInr !== undefined && proposedTotalInr !== null && proposedTotalInr !== '') {
    calculatedTotalPaise = inrToPaise(proposedTotalInr);
  } else {
    const subtotal = targetPkg.pricePaise + custTotal + extrasTotal;
    calculatedTotalPaise = subtotal + Math.round((subtotal * taxPct) / 100);
  }

  const proposedAdvancePaise = Math.round((calculatedTotalPaise * advPct) / 100);

  booking.revisedProposal = {
    isPendingCustomerApproval: true,
    proposedPackageId: targetPkg._id,
    proposedPackageSnapshot: {
      name: targetPkg.name,
      tier: targetPkg.tier,
      pricePaise: targetPkg.pricePaise,
    },
    proposedCustomizations: custSnapshot,
    proposedExtraCharges: normalizedExtras,
    proposedTotalPaise: calculatedTotalPaise,
    proposedAdvancePaise,
    reason: reason || 'Updated decoration scope and revised budget proposal.',
    proposedAt: new Date(),
    proposedBy: admin._id,
    customerResponse: 'pending',
  };

  await booking.save();

  await BookingStatusHistory.create({
    booking: booking._id,
    previousStatus: booking.status,
    newStatus: booking.status,
    changedBy: admin._id,
    changedByName: admin.fullName,
    changedByRole: 'admin',
    remarks: `Sent revised budget proposal of ${formatINR(calculatedTotalPaise)} for customer approval. Reason: ${booking.revisedProposal.reason}`,
  });

  await createNotification({
    recipientId: booking.customer._id,
    recipientRole: 'customer',
    type: 'budget_revised',
    title: `Revised Proposal Ready — ${booking.bookingCode}`,
    message: `VELORA sent an updated quote (${formatINR(calculatedTotalPaise)}) for ${booking.occasionName}. Please review and approve or decline.`,
    link: `/customer/bookings/${booking._id}`,
    relatedBooking: booking._id,
    sendMail: true,
    emailSubject: `Action Required: Revised Proposal for ${booking.bookingCode}`,
  });

  return booking;
};

export const respondToRevisedProposal = async ({ bookingId, customer, action }) => {
  if (!['approved', 'declined'].includes(action)) {
    throw new AppError('Action must be approved or declined.', 400, 'INVALID_PROPOSAL_ACTION');
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');
  }
  if (booking.customer.toString() !== customer._id.toString()) {
    throw new AppError('Access denied.', 403, 'FORBIDDEN');
  }
  if (!booking.revisedProposal?.isPendingCustomerApproval) {
    throw new AppError('There is no pending revised proposal for this booking.', 400, 'NO_PENDING_PROPOSAL');
  }

  booking.revisedProposal.isPendingCustomerApproval = false;
  booking.revisedProposal.customerResponse = action;
  booking.revisedProposal.respondedAt = new Date();

  if (action === 'approved') {
    if (booking.revisedProposal.proposedPackageId) {
      booking.package = booking.revisedProposal.proposedPackageId;
      const pkg = await Package.findById(booking.revisedProposal.proposedPackageId);
      if (pkg) {
        booking.packageSnapshot = {
          name: pkg.name,
          tier: pkg.tier,
          pricePaise: pkg.pricePaise,
          inclusions: pkg.inclusions,
        };
      }
    }
    booking.customizations = booking.revisedProposal.proposedCustomizations || booking.customizations;
    booking.extraCharges = booking.revisedProposal.proposedExtraCharges || booking.extraCharges;
    booking.pricing.packagePricePaise = booking.revisedProposal.proposedPackageSnapshot?.pricePaise ?? booking.pricing.packagePricePaise;
    booking.pricing.customizationsTotalPaise = (booking.customizations || []).reduce((s, c) => s + c.pricePaise, 0);
    booking.pricing.extraChargesTotalPaise = (booking.extraCharges || []).reduce((s, e) => s + e.amountPaise, 0);
    booking.pricing.subtotalPaise =
      booking.pricing.packagePricePaise + booking.pricing.customizationsTotalPaise + booking.pricing.extraChargesTotalPaise;
    booking.pricing.confirmedTotalPaise = booking.revisedProposal.proposedTotalPaise;
    booking.pricing.estimatedTotalPaise = booking.revisedProposal.proposedTotalPaise;
    booking.pricing.taxPaise = Math.max(0, booking.pricing.confirmedTotalPaise - booking.pricing.subtotalPaise);
    booking.pricing.requiredAdvancePaise = booking.revisedProposal.proposedAdvancePaise;
    booking.pricing.remainingBalancePaise = Math.max(
      0,
      booking.pricing.confirmedTotalPaise - booking.pricing.amountPaidPaise
    );

    if (booking.pricing.remainingBalancePaise === 0 && booking.pricing.amountPaidPaise > 0) {
      booking.paymentStatus = 'Paid';
    } else if (booking.pricing.amountPaidPaise > 0) {
      booking.paymentStatus = 'Partial';
    }
  }

  await booking.save();

  await BookingStatusHistory.create({
    booking: booking._id,
    previousStatus: booking.status,
    newStatus: booking.status,
    changedBy: customer._id,
    changedByName: customer.fullName,
    changedByRole: 'customer',
    remarks: `Customer ${action} the revised proposal (${formatINR(booking.revisedProposal.proposedTotalPaise)}).`,
  });

  await notifyAdmins({
    type: 'proposal_response',
    title: `Proposal ${action === 'approved' ? 'Approved' : 'Declined'} — ${booking.bookingCode}`,
    message: `${customer.fullName} ${action} the revised quote for ${booking.bookingCode}.`,
    link: `/admin/bookings/${booking._id}`,
    relatedBooking: booking._id,
  });

  return booking;
};
