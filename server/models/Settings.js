import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'global',
      unique: true,
    },
    businessName: {
      type: String,
      default: 'VELORA Luxury Event Design',
    },
    tagline: {
      type: String,
      default: 'We Design Moments. You Create Memories.',
    },
    businessEmail: {
      type: String,
      default: 'concierge@veloraevents.com',
    },
    businessPhone: {
      type: String,
      default: '+91 98765 43210',
    },
    whatsappNumber: {
      type: String,
      default: '919876543210',
    },
    businessAddress: {
      type: String,
      default: '42 Heritage Courtyard, Jubilee Hills, Hyderabad 500033',
    },
    gstNumber: {
      type: String,
      default: '36AABCV1234F1Z5',
    },
    defaultAdvancePercentage: {
      type: Number,
      default: 30,
      min: 5,
      max: 100,
    },
    taxPercentage: {
      type: Number,
      default: 18,
      min: 0,
      max: 50,
    },
    reminderIntervalsDays: {
      type: [Number],
      default: [7, 1],
    },
    paymentDeadlineDaysBeforeEvent: {
      type: Number,
      default: 3,
    },
    refundPolicySummary: {
      type: String,
      default:
        'Full advance refund if rejected by VELORA. Customer cancellations made 14+ days prior receive 50% advance credit.',
    },
  },
  {
    timestamps: true,
  }
);

export const Settings = mongoose.model('Settings', settingsSchema);
