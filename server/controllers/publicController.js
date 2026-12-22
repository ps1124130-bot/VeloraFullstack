import {
  ContactInquiry,
  Customization,
  Gallery,
  MediaFile,
  NewsletterSubscriber,
  Occasion,
  Package,
  Settings,
} from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notifyAdmins } from '../services/notificationService.js';
import { AppError } from '../utils/AppError.js';

export const getPublicCatalog = asyncHandler(async (_req, res) => {
  const [occasions, packages, customizations, settings] = await Promise.all([
    Occasion.find({ active: true }).sort({ displayOrder: 1 }).lean(),
    Package.find({ active: true })
      .populate('occasion', 'name slug')
      .populate('customizationOptions')
      .sort({ pricePaise: 1 })
      .lean(),
    Customization.find({ active: true }).sort({ pricePaise: 1 }).lean(),
    Settings.findOne({ key: 'global' }).lean(),
  ]);

  res.json({
    success: true,
    occasions,
    packages,
    customizations,
    settings: settings || { defaultAdvancePercentage: 30, taxPercentage: 18 },
  });
});

export const getOccasions = asyncHandler(async (_req, res) => {
  const occasions = await Occasion.find({ active: true }).sort({ displayOrder: 1 });
  res.json({ success: true, occasions });
});

export const getPackages = asyncHandler(async (req, res) => {
  const { occasionId, occasionSlug, tier, featured } = req.query;
  const query = { active: true };

  if (occasionId) {
    query.occasion = occasionId;
  } else if (occasionSlug) {
    const occ = await Occasion.findOne({ slug: occasionSlug, active: true });
    if (occ) query.occasion = occ._id;
  }
  if (tier) query.tier = tier;
  if (featured === 'true') query.featured = true;

  const packages = await Package.find(query)
    .populate('occasion', 'name slug image')
    .populate('customizationOptions')
    .sort({ pricePaise: 1 });

  res.json({ success: true, packages });
});

export const getGallery = asyncHandler(async (req, res) => {
  const { category, featured } = req.query;
  const query = { published: true };
  if (category && category !== 'All') query.category = category;
  if (featured === 'true') query.featured = true;

  const items = await Gallery.find(query).sort({ featured: -1, createdAt: -1 });
  res.json({ success: true, items });
});

export const submitContactInquiry = asyncHandler(async (req, res) => {
  const { name, email, phone, occasionType, eventDate, eventLocation, budgetRange, message } = req.body;
  if (!name || !email || !phone || !occasionType || !message) {
    throw new AppError('Name, email, phone, occasion type, and message are required.', 400, 'VALIDATION_ERROR');
  }

  const inquiry = await ContactInquiry.create({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    occasionType: occasionType.trim(),
    eventDate: eventDate ? new Date(eventDate) : undefined,
    eventLocation: eventLocation?.trim() || '',
    budgetRange: budgetRange?.trim() || '',
    message: message.trim(),
  });

  await notifyAdmins({
    type: 'contact_inquiry',
    title: `New Contact Inquiry — ${occasionType}`,
    message: `${name} (${email}) inquired about ${occasionType}.`,
    link: '/admin/messages',
    sendMail: true,
  });

  res.status(201).json({
    success: true,
    message: 'Thank you for reaching out to VELORA. Our concierge will respond shortly.',
    inquiry,
  });
});

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const email = req.body?.email?.trim()?.toLowerCase();
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    throw new AppError('Please provide a valid email address.', 400, 'INVALID_EMAIL');
  }

  await NewsletterSubscriber.findOneAndUpdate(
    { email },
    { $set: { email, active: true } },
    { upsert: true, new: true }
  );

  res.status(201).json({
    success: true,
    message: 'You are subscribed to VELORA seasonal inspirations & styling notes.',
  });
});

export const getMediaFile = asyncHandler(async (req, res) => {
  const file = await MediaFile.findById(req.params.id);
  if (!file) {
    throw new AppError('Media file not found.', 404, 'MEDIA_NOT_FOUND');
  }
  res.setHeader('Content-Type', file.contentType);
  res.setHeader('Cache-Control', 'public, max-age=31536000');
  res.send(file.data);
});
