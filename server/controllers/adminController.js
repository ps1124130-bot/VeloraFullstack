import {
  Booking,
  ContactInquiry,
  Customization,
  Gallery,
  Occasion,
  Package,
  Reminder,
  Transaction,
  User,
} from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { inrToPaise, paiseToInr } from '../utils/currency.js';
import * as bookingService from '../services/bookingService.js';
import { deleteFromStorage, uploadBufferToStorage } from '../services/cloudinaryService.js';
import { dispatchDueReminders, sendPaymentReminderForBooking } from '../services/reminderService.js';

const resolveDateRange = ({ range = '6m', startDate, endDate }) => {
  const now = new Date();
  let start;
  let end = new Date(now);
  end.setHours(23, 59, 59, 999);

  if (range === 'today') {
    start = new Date(now);
    start.setHours(0, 0, 0, 0);
  } else if (range === '7d') {
    start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else if (range === '30d') {
    start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  } else if (range === '6m') {
    start = new Date(now);
    start.setMonth(start.getMonth() - 6);
  } else if (range === 'custom' && startDate) {
    start = new Date(startDate);
    if (endDate) {
      end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
    }
  } else {
    start = new Date(0);
  }

  return { start, end };
};

export const getDashboardAnalytics = asyncHandler(async (req, res) => {
  const { range = '6m', startDate, endDate } = req.query;
  const { start, end } = resolveDateRange({ range, startDate, endDate });
  const dateFilter = { createdAt: { $gte: start, $lte: end } };

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalCustomers,
    bookingsInRange,
    allBookings,
    transactionsInRange,
    customersInRange,
  ] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    Booking.find(dateFilter).lean(),
    Booking.find({}).lean(),
    Transaction.find(dateFilter).lean(),
    User.find({ role: 'customer', ...dateFilter }).lean(),
  ]);

  const kpis = {
    totalCustomers,
    totalBookings: bookingsInRange.length,
    acceptedBookings: bookingsInRange.filter((b) => ['Accepted', 'Confirmed', 'In Progress'].includes(b.status)).length,
    rejectedBookings: bookingsInRange.filter((b) => b.status === 'Rejected').length,
    notSelectedBookings: bookingsInRange.filter((b) => b.status === 'Not Selected').length,
    completedOccasions: bookingsInRange.filter((b) => b.status === 'Completed').length,
    pendingRequests: allBookings.filter((b) => b.status === 'Pending').length,
    collectedRevenuePaise: transactionsInRange
      .filter((t) => t.status === 'Successful')
      .reduce((sum, t) => sum + t.amountPaise, 0),
    estimatedBookingValuePaise: bookingsInRange
      .filter((b) => !['Rejected', 'Cancelled', 'Not Selected'].includes(b.status))
      .reduce((sum, b) => sum + (b.pricing?.confirmedTotalPaise || 0), 0),
    monthlyRevenuePaise: transactionsInRange
      .filter((t) => t.status === 'Successful' && new Date(t.paidAt || t.createdAt) >= monthStart)
      .reduce((sum, t) => sum + t.amountPaise, 0),
    pendingPaymentsPaise: allBookings
      .filter((b) => !['Rejected', 'Cancelled', 'Not Selected'].includes(b.status))
      .reduce((sum, b) => sum + (b.pricing?.remainingBalancePaise || 0), 0),
    upcomingOccasionsCount: allBookings.filter(
      (b) =>
        new Date(b.eventDate) >= now &&
        !['Rejected', 'Cancelled', 'Not Selected', 'Completed'].includes(b.status)
    ).length,
    successfulTransactions: transactionsInRange.filter((t) => t.status === 'Successful').length,
    failedTransactions: transactionsInRange.filter((t) => t.status === 'Failed').length,
  };

  // Monthly grouping helper
  const monthKey = (d) => {
    const dt = new Date(d);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
  };
  const monthLabel = (key) => {
    const [yr, m] = key.split('-');
    return new Date(Number(yr), Number(m) - 1, 1).toLocaleDateString('en-IN', {
      month: 'short',
      year: '2-digit',
    });
  };

  const monthlyMap = new Map();
  const ensureMonth = (k) => {
    if (!monthlyMap.has(k)) {
      monthlyMap.set(k, {
        monthKey: k,
        month: monthLabel(k),
        collectedRevenueInr: 0,
        estimatedValueInr: 0,
        bookings: 0,
        accepted: 0,
        rejected: 0,
        notSelected: 0,
        newCustomers: 0,
      });
    }
    return monthlyMap.get(k);
  };

  for (const t of transactionsInRange) {
    if (t.status === 'Successful') {
      const entry = ensureMonth(monthKey(t.paidAt || t.createdAt));
      entry.collectedRevenueInr += paiseToInr(t.amountPaise);
    }
  }

  for (const b of bookingsInRange) {
    const entry = ensureMonth(monthKey(b.createdAt));
    entry.bookings += 1;
    if (!['Rejected', 'Cancelled', 'Not Selected'].includes(b.status)) {
      entry.estimatedValueInr += paiseToInr(b.pricing?.confirmedTotalPaise || 0);
    }
    if (['Accepted', 'Confirmed', 'In Progress', 'Completed'].includes(b.status)) entry.accepted += 1;
    if (b.status === 'Rejected') entry.rejected += 1;
    if (b.status === 'Not Selected') entry.notSelected += 1;
  }

  for (const c of customersInRange) {
    const entry = ensureMonth(monthKey(c.createdAt));
    entry.newCustomers += 1;
  }

  const monthlySeries = Array.from(monthlyMap.values()).sort((a, b) => a.monthKey.localeCompare(b.monthKey));

  // Occasion-wise booking distribution
  const occasionDistMap = new Map();
  for (const b of bookingsInRange) {
    occasionDistMap.set(b.occasionName, (occasionDistMap.get(b.occasionName) || 0) + 1);
  }
  const occasionDistribution = Array.from(occasionDistMap.entries()).map(([name, count]) => ({
    name,
    count,
  }));

  // Payment status distribution
  const payDistMap = new Map();
  for (const b of bookingsInRange) {
    payDistMap.set(b.paymentStatus, (payDistMap.get(b.paymentStatus) || 0) + 1);
  }
  const paymentDistribution = Array.from(payDistMap.entries()).map(([name, value]) => ({
    name,
    value,
  }));

  res.json({
    success: true,
    kpis,
    charts: {
      monthlySeries,
      occasionDistribution,
      paymentDistribution,
    },
  });
});

export const getCustomers = asyncHandler(async (req, res) => {
  const { search = '', page = 1, limit = 15 } = req.query;
  const query = { role: 'customer' };

  if (search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [{ fullName: regex }, { email: regex }, { phone: regex }];
  }

  const skip = (Math.max(1, Number(page)) - 1) * Number(limit);
  const [customers, total] = await Promise.all([
    User.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)).lean(),
    User.countDocuments(query),
  ]);

  const customerIds = customers.map((c) => c._id);
  const bookings = await Booking.find({ customer: { $in: customerIds } }).lean();

  const enriched = customers.map((c) => {
    const custBookings = bookings.filter((b) => b.customer.toString() === c._id.toString());
    const totalSpentPaise = custBookings.reduce((s, b) => s + (b.pricing?.amountPaidPaise || 0), 0);
    const pendingBalancePaise = custBookings
      .filter((b) => !['Rejected', 'Cancelled', 'Not Selected'].includes(b.status))
      .reduce((s, b) => s + (b.pricing?.remainingBalancePaise || 0), 0);

    return {
      ...c,
      bookingsCount: custBookings.length,
      totalSpentPaise,
      pendingBalancePaise,
    };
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

export const getCustomerDetail = asyncHandler(async (req, res) => {
  const customer = await User.findOne({ _id: req.params.id, role: 'customer' }).lean();
  if (!customer) throw new AppError('Customer not found.', 404, 'CUSTOMER_NOT_FOUND');

  const [bookings, transactions] = await Promise.all([
    Booking.find({ customer: customer._id }).populate('occasion', 'name').sort({ createdAt: -1 }).lean(),
    Transaction.find({ customer: customer._id }).populate('booking', 'bookingCode occasionName').sort({ createdAt: -1 }).lean(),
  ]);

  const totalSpentPaise = transactions
    .filter((t) => t.status === 'Successful')
    .reduce((s, t) => s + t.amountPaise, 0);
  const pendingBalancePaise = bookings
    .filter((b) => !['Rejected', 'Cancelled', 'Not Selected'].includes(b.status))
    .reduce((s, b) => s + (b.pricing?.remainingBalancePaise || 0), 0);

  res.json({
    success: true,
    customer,
    bookings,
    transactions,
    summary: { totalSpentPaise, pendingBalancePaise, bookingsCount: bookings.length },
  });
});

export const getAdminBookings = asyncHandler(async (req, res) => {
  const { status, search = '', page = 1, limit = 15 } = req.query;
  const query = {};

  if (status && status !== 'All') {
    query.status = status;
  }

  if (search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [
      { bookingCode: regex },
      { occasionName: regex },
      { eventLocation: regex },
      { 'contactInfo.fullName': regex },
      { 'contactInfo.email': regex },
    ];
  }

  const skip = (Math.max(1, Number(page)) - 1) * Number(limit);
  const [items, total] = await Promise.all([
    Booking.find(query)
      .populate('customer', 'fullName email phone')
      .populate('occasion', 'name slug')
      .populate('package', 'name tier')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Booking.countDocuments(query),
  ]);

  res.json({
    success: true,
    items,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.max(1, Math.ceil(total / Number(limit))),
    },
  });
});

export const decideBooking = asyncHandler(async (req, res) => {
  const { decision, remarks, confirmedTotalInr } = req.body;
  const booking = await bookingService.adminDecisionOnBooking({
    bookingId: req.params.id,
    admin: req.user,
    decision,
    remarks,
    confirmedTotalInr,
  });
  res.json({ success: true, message: `Booking updated to ${booking.status}.`, booking });
});

export const proposeBookingRevision = asyncHandler(async (req, res) => {
  const booking = await bookingService.proposeBookingRevision({
    bookingId: req.params.id,
    admin: req.user,
    ...req.body,
  });
  res.json({
    success: true,
    message: 'Revised proposal sent to customer for approval.',
    booking,
  });
});

export const uploadBookingEventPhotos = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');

  const uploaded = [];
  if (req.files && Array.isArray(req.files)) {
    for (const file of req.files) {
      const resUpload = await uploadBufferToStorage(file, 'velora/events');
      uploaded.push({
        url: resUpload.url,
        publicId: resUpload.publicId,
        caption: req.body.caption || booking.occasionName,
      });
    }
  }

  booking.eventPhotos.push(...uploaded);
  await booking.save();
  res.json({ success: true, message: 'Event photographs uploaded.', booking });
});

export const getPendingPayments = asyncHandler(async (req, res) => {
  const { filter = 'all' } = req.query;
  const now = new Date();

  const bookings = await Booking.find({
    status: { $nin: ['Rejected', 'Cancelled', 'Not Selected'] },
    $or: [{ 'pricing.remainingBalancePaise': { $gt: 0 } }, { paymentStatus: 'Failed' }],
  })
    .populate('customer', 'fullName email phone')
    .sort({ eventDate: 1 })
    .lean();

  const failedTxns = await Transaction.find({ status: 'Failed' }).distinct('booking');
  const failedSet = new Set(failedTxns.map(String));

  const enriched = bookings.map((b) => {
    const isOverdue = b.paymentDeadline && new Date(b.paymentDeadline) < now && b.pricing.remainingBalancePaise > 0;
    const hasFailedAttempt = failedSet.has(b._id.toString()) || b.paymentStatus === 'Failed';
    const noAdvance = (b.pricing?.amountPaidPaise || 0) === 0;
    const isPartial = b.paymentStatus === 'Partial';
    return {
      ...b,
      isOverdue,
      hasFailedAttempt,
      noAdvance,
      isPartial,
    };
  });

  const filtered = enriched.filter((b) => {
    if (filter === 'no_advance') return b.noAdvance;
    if (filter === 'failed') return b.hasFailedAttempt;
    if (filter === 'partial') return b.isPartial;
    if (filter === 'remaining_pending') return b.pricing.remainingBalancePaise > 0 && !b.noAdvance;
    if (filter === 'overdue') return b.isOverdue;
    return true;
  });

  res.json({ success: true, items: filtered });
});

export const sendPaymentReminder = asyncHandler(async (req, res) => {
  const booking = await sendPaymentReminderForBooking({
    bookingId: req.params.id,
    admin: req.user,
  });
  if (!booking) throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');
  res.json({ success: true, message: 'Payment reminder sent to customer.' });
});

export const getAdminTransactions = asyncHandler(async (req, res) => {
  const { status, search = '', page = 1, limit = 20 } = req.query;
  const query = {};
  if (status && status !== 'All') query.status = status;
  if (search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [
      { transactionCode: regex },
      { razorpayOrderId: regex },
      { razorpayPaymentId: regex },
    ];
  }

  const skip = (Math.max(1, Number(page)) - 1) * Number(limit);
  const [items, total] = await Promise.all([
    Transaction.find(query)
      .populate('customer', 'fullName email phone')
      .populate('booking', 'bookingCode occasionName eventDate status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Transaction.countDocuments(query),
  ]);

  res.json({
    success: true,
    items,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.max(1, Math.ceil(total / Number(limit))),
    },
  });
});

// Package Management
export const getAllPackagesAdmin = asyncHandler(async (_req, res) => {
  const packages = await Package.find({})
    .populate('occasion', 'name slug')
    .populate('customizationOptions', 'name pricePaise')
    .sort({ createdAt: -1 });
  res.json({ success: true, packages });
});

export const createPackageAdmin = asyncHandler(async (req, res) => {
  const {
    occasionId,
    tier,
    name,
    priceInr,
    description,
    image,
    inclusions = [],
    exclusions = [],
    customizationOptions = [],
    featured = false,
    active = true,
  } = req.body;

  let finalImage = image || 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1000&q=80';
  let cloudinaryPublicId = '';
  if (req.file) {
    const uploaded = await uploadBufferToStorage(req.file, 'velora/packages');
    finalImage = uploaded.url;
    cloudinaryPublicId = uploaded.publicId;
  }

  const parsedInclusions = typeof inclusions === 'string' ? JSON.parse(inclusions) : inclusions;
  const parsedExclusions = typeof exclusions === 'string' ? JSON.parse(exclusions) : exclusions;
  const parsedCustoms = typeof customizationOptions === 'string' ? JSON.parse(customizationOptions) : customizationOptions;

  const pkg = await Package.create({
    occasion: occasionId,
    tier,
    name,
    pricePaise: inrToPaise(priceInr),
    description,
    image: finalImage,
    cloudinaryPublicId,
    inclusions: parsedInclusions,
    exclusions: parsedExclusions,
    customizationOptions: parsedCustoms,
    featured: featured === true || featured === 'true',
    active: active === true || active === 'true',
  });

  const populated = await Package.findById(pkg._id).populate('occasion', 'name slug');
  res.status(201).json({ success: true, message: 'Package created.', package: populated });
});

export const updatePackageAdmin = asyncHandler(async (req, res) => {
  const pkg = await Package.findById(req.params.id);
  if (!pkg) throw new AppError('Package not found.', 404, 'PACKAGE_NOT_FOUND');

  const {
    occasionId,
    tier,
    name,
    priceInr,
    description,
    image,
    inclusions,
    exclusions,
    customizationOptions,
    featured,
    active,
  } = req.body;

  if (occasionId) pkg.occasion = occasionId;
  if (tier) pkg.tier = tier;
  if (name) pkg.name = name;
  if (priceInr !== undefined) pkg.pricePaise = inrToPaise(priceInr);
  if (description !== undefined) pkg.description = description;
  if (image) pkg.image = image;
  if (inclusions !== undefined) pkg.inclusions = typeof inclusions === 'string' ? JSON.parse(inclusions) : inclusions;
  if (exclusions !== undefined) pkg.exclusions = typeof exclusions === 'string' ? JSON.parse(exclusions) : exclusions;
  if (customizationOptions !== undefined) {
    pkg.customizationOptions = typeof customizationOptions === 'string' ? JSON.parse(customizationOptions) : customizationOptions;
  }
  if (featured !== undefined) pkg.featured = featured === true || featured === 'true';
  if (active !== undefined) pkg.active = active === true || active === 'true';

  if (req.file) {
    if (pkg.cloudinaryPublicId) await deleteFromStorage(pkg.cloudinaryPublicId);
    const uploaded = await uploadBufferToStorage(req.file, 'velora/packages');
    pkg.image = uploaded.url;
    pkg.cloudinaryPublicId = uploaded.publicId;
  }

  await pkg.save();
  const populated = await Package.findById(pkg._id).populate('occasion', 'name slug');
  res.json({ success: true, message: 'Package updated.', package: populated });
});

export const deletePackageAdmin = asyncHandler(async (req, res) => {
  const pkg = await Package.findById(req.params.id);
  if (!pkg) throw new AppError('Package not found.', 404, 'PACKAGE_NOT_FOUND');
  if (pkg.cloudinaryPublicId) await deleteFromStorage(pkg.cloudinaryPublicId);
  await pkg.deleteOne();
  res.json({ success: true, message: 'Package deleted.' });
});

// Occasion Management
export const getAllOccasionsAdmin = asyncHandler(async (_req, res) => {
  const occasions = await Occasion.find({}).sort({ displayOrder: 1 });
  res.json({ success: true, occasions });
});

export const updateOccasionAdmin = asyncHandler(async (req, res) => {
  const occasion = await Occasion.findById(req.params.id);
  if (!occasion) throw new AppError('Occasion not found.', 404, 'OCCASION_NOT_FOUND');

  const { name, shortTagline, description, startingPriceInr, availableStyles, active, image } = req.body;
  if (name) occasion.name = name;
  if (shortTagline !== undefined) occasion.shortTagline = shortTagline;
  if (description !== undefined) occasion.description = description;
  if (startingPriceInr !== undefined) occasion.startingPricePaise = inrToPaise(startingPriceInr);
  if (availableStyles !== undefined) {
    occasion.availableStyles =
      typeof availableStyles === 'string' ? JSON.parse(availableStyles) : availableStyles;
  }
  if (active !== undefined) occasion.active = active === true || active === 'true';
  if (image) occasion.image = image;

  if (req.file) {
    const uploaded = await uploadBufferToStorage(req.file, 'velora/occasions');
    occasion.image = uploaded.url;
  }

  await occasion.save();
  res.json({ success: true, message: 'Occasion updated.', occasion });
});

export const createOccasionAdmin = asyncHandler(async (req, res) => {
  const { name, shortTagline, description, startingPriceInr, availableStyles = [], image, active = true } = req.body;
  const slug = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-');
  let finalImage =
    image || 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1000&q=80';
  if (req.file) {
    const uploaded = await uploadBufferToStorage(req.file, 'velora/occasions');
    finalImage = uploaded.url;
  }

  const parsedStyles =
    typeof availableStyles === 'string' ? JSON.parse(availableStyles) : availableStyles;

  const occasion = await Occasion.create({
    name,
    slug,
    shortTagline,
    description,
    startingPricePaise: inrToPaise(startingPriceInr || 10000),
    availableStyles: parsedStyles,
    image: finalImage,
    active: active === true || active === 'true',
  });
  res.status(201).json({ success: true, occasion });
});

// Customizations Management
export const createCustomizationAdmin = asyncHandler(async (req, res) => {
  const { name, description, priceInr, category } = req.body;
  const item = await Customization.create({
    name,
    description,
    pricePaise: inrToPaise(priceInr),
    category: category || 'Decor Enhancement',
  });
  res.status(201).json({ success: true, customization: item });
});

export const updateCustomizationAdmin = asyncHandler(async (req, res) => {
  const item = await Customization.findById(req.params.id);
  if (!item) throw new AppError('Customization not found.', 404, 'NOT_FOUND');
  const { name, description, priceInr, category, active } = req.body;
  if (name) item.name = name;
  if (description !== undefined) item.description = description;
  if (priceInr !== undefined) item.pricePaise = inrToPaise(priceInr);
  if (category) item.category = category;
  if (active !== undefined) item.active = Boolean(active);
  await item.save();
  res.json({ success: true, customization: item });
});

// Gallery Management
export const getAllGalleryAdmin = asyncHandler(async (_req, res) => {
  const items = await Gallery.find({}).sort({ createdAt: -1 });
  res.json({ success: true, items });
});

export const uploadGalleryAdmin = asyncHandler(async (req, res) => {
  const { title, description = '', category, tags = '', published = true, featured = false, imageUrl } = req.body;
  const tagList =
    typeof tags === 'string'
      ? tags.split(',').map((t) => t.trim()).filter(Boolean)
      : Array.isArray(tags)
      ? tags
      : [];

  const createdItems = [];
  if (req.files && Array.isArray(req.files) && req.files.length > 0) {
    for (let i = 0; i < req.files.length; i += 1) {
      const file = req.files[i];
      const uploaded = await uploadBufferToStorage(file, 'velora/gallery');
      const item = await Gallery.create({
        title: req.files.length > 1 ? `${title || 'VELORA Event'} #${i + 1}` : title || file.originalname,
        description,
        category,
        tags: tagList,
        imageUrl: uploaded.url,
        cloudinaryPublicId: uploaded.publicId,
        published: published === true || published === 'true',
        featured: featured === true || featured === 'true',
        uploadedBy: req.user._id,
      });
      createdItems.push(item);
    }
  } else if (imageUrl) {
    const item = await Gallery.create({
      title: title || 'VELORA Curated Decor',
      description,
      category,
      tags: tagList,
      imageUrl,
      published: published === true || published === 'true',
      featured: featured === true || featured === 'true',
      uploadedBy: req.user._id,
    });
    createdItems.push(item);
  } else {
    throw new AppError('Please upload at least one image or provide an image URL.', 400, 'IMAGE_REQUIRED');
  }

  res.status(201).json({ success: true, message: `${createdItems.length} gallery image(s) added.`, items: createdItems });
});

export const updateGalleryAdmin = asyncHandler(async (req, res) => {
  const item = await Gallery.findById(req.params.id);
  if (!item) throw new AppError('Gallery item not found.', 404, 'NOT_FOUND');

  const { title, description, category, tags, published, featured, imageUrl } = req.body;
  if (title !== undefined) item.title = title;
  if (description !== undefined) item.description = description;
  if (category !== undefined) item.category = category;
  if (tags !== undefined) {
    item.tags = typeof tags === 'string' ? tags.split(',').map((t) => t.trim()).filter(Boolean) : tags;
  }
  if (published !== undefined) item.published = published === true || published === 'true';
  if (featured !== undefined) item.featured = featured === true || featured === 'true';
  if (imageUrl) item.imageUrl = imageUrl;

  if (req.file) {
    if (item.cloudinaryPublicId) await deleteFromStorage(item.cloudinaryPublicId);
    const uploaded = await uploadBufferToStorage(req.file, 'velora/gallery');
    item.imageUrl = uploaded.url;
    item.cloudinaryPublicId = uploaded.publicId;
  }

  await item.save();
  res.json({ success: true, message: 'Gallery image updated.', item });
});

export const deleteGalleryAdmin = asyncHandler(async (req, res) => {
  const item = await Gallery.findById(req.params.id);
  if (!item) throw new AppError('Gallery item not found.', 404, 'NOT_FOUND');
  if (item.cloudinaryPublicId) await deleteFromStorage(item.cloudinaryPublicId);
  await item.deleteOne();
  res.json({ success: true, message: 'Gallery image deleted.' });
});

// Contact Inquiries
export const getContactInquiries = asyncHandler(async (_req, res) => {
  const inquiries = await ContactInquiry.find({}).sort({ createdAt: -1 });
  res.json({ success: true, inquiries });
});

export const updateContactInquiry = asyncHandler(async (req, res) => {
  const inquiry = await ContactInquiry.findByIdAndUpdate(
    req.params.id,
    { $set: { status: req.body.status, adminNotes: req.body.adminNotes } },
    { new: true }
  );
  if (!inquiry) throw new AppError('Inquiry not found.', 404, 'NOT_FOUND');
  res.json({ success: true, inquiry });
});

// Calendar & Reminders
export const getCalendarAndReminders = asyncHandler(async (_req, res) => {
  const [bookings, reminders] = await Promise.all([
    Booking.find({ status: { $nin: ['Cancelled'] } })
      .populate('customer', 'fullName email phone')
      .select('bookingCode occasionName eventDate eventStartTime eventLocation status paymentStatus paymentDeadline pricing contactInfo')
      .sort({ eventDate: 1 })
      .lean(),
    Reminder.find({})
      .populate('booking', 'bookingCode occasionName eventDate')
      .sort({ reminderDate: 1 })
      .lean(),
  ]);

  res.json({ success: true, bookings, reminders });
});

export const createReminderAdmin = asyncHandler(async (req, res) => {
  const { title, description, bookingId, reminderDate, type = 'admin_internal' } = req.body;
  const reminder = await Reminder.create({
    title,
    description,
    booking: bookingId || undefined,
    reminderDate: new Date(reminderDate),
    type,
    status: 'pending',
    createdBy: req.user._id,
  });
  res.status(201).json({ success: true, reminder });
});

export const updateReminderStatusAdmin = asyncHandler(async (req, res) => {
  const reminder = await Reminder.findByIdAndUpdate(
    req.params.id,
    { $set: { status: req.body.status } },
    { new: true }
  );
  res.json({ success: true, reminder });
});

export const runReminderDispatcherAdmin = asyncHandler(async (_req, res) => {
  const result = await dispatchDueReminders();
  res.json({ success: true, ...result });
});

// Global Settings
export const getSettingsAdmin = asyncHandler(async (_req, res) => {
  const settings = await bookingService.getGlobalSettings();
  const customizations = await Customization.find({}).sort({ pricePaise: 1 });
  res.json({ success: true, settings, customizations });
});

export const updateSettingsAdmin = asyncHandler(async (req, res) => {
  const settings = await bookingService.getGlobalSettings();
  const updatable = [
    'businessName',
    'tagline',
    'businessEmail',
    'businessPhone',
    'whatsappNumber',
    'businessAddress',
    'gstNumber',
    'defaultAdvancePercentage',
    'taxPercentage',
    'reminderIntervalsDays',
    'paymentDeadlineDaysBeforeEvent',
    'refundPolicySummary',
  ];

  for (const field of updatable) {
    if (req.body[field] !== undefined) {
      settings[field] = req.body[field];
    }
  }
  await settings.save();
  res.json({ success: true, message: 'Platform settings saved.', settings });
});
