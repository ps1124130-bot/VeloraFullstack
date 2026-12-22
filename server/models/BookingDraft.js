import mongoose from 'mongoose';

const bookingDraftSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    occasionId: {
      type: String,
      default: '',
    },
    packageId: {
      type: String,
      default: '',
    },
    selectedCustomizations: {
      type: [String],
      default: [],
    },
    commonFields: {
      fullName: { type: String, default: '' },
      email: { type: String, default: '' },
      phone: { type: String, default: '' },
      eventDate: { type: String, default: '' },
      eventStartTime: { type: String, default: '18:00' },
      eventLocation: { type: String, default: '' },
      venueType: { type: String, default: 'Banquet Hall' },
      expectedGuests: { type: Number, default: 120 },
      customerBudgetInr: { type: String, default: '' },
      additionalRequirements: { type: String, default: '' },
    },
    occasionDetails: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    referenceImages: {
      type: [
        {
          url: String,
          publicId: String,
          originalName: String,
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

export const BookingDraft = mongoose.model('BookingDraft', bookingDraftSchema);
