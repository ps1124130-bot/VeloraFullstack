import mongoose from 'mongoose';

const bookingCustomizationItemSchema = new mongoose.Schema(
  {
    customization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customization',
    },
    name: { type: String, required: true },
    pricePaise: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const extraChargeItemSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    amountPaise: { type: Number, required: true },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    occasion: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Occasion',
      required: true,
      index: true,
    },
    occasionName: {
      type: String,
      required: true,
    },
    package: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Package',
      required: true,
    },
    packageSnapshot: {
      name: String,
      tier: String,
      pricePaise: Number,
      inclusions: [String],
    },
    customizations: {
      type: [bookingCustomizationItemSchema],
      default: [],
    },
    extraCharges: {
      type: [extraChargeItemSchema],
      default: [],
    },
    contactInfo: {
      fullName: { type: String, required: true, trim: true },
      email: { type: String, required: true, trim: true, lowercase: true },
      phone: { type: String, required: true, trim: true },
    },
    eventDate: {
      type: Date,
      required: true,
      index: true,
    },
    eventStartTime: {
      type: String,
      required: true,
      trim: true,
    },
    eventLocation: {
      type: String,
      required: true,
      trim: true,
    },
    venueType: {
      type: String,
      enum: ['Indoor', 'Outdoor', 'Banquet Hall', 'Resort / Lawn', 'Home / Private Residence', 'Hotel Ballroom', 'Other'],
      default: 'Indoor',
    },
    expectedGuests: {
      type: Number,
      required: true,
      min: 1,
    },
    customerBudgetPaise: {
      type: Number,
      min: 0,
      default: 0,
    },
    occasionDetails: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    additionalRequirements: {
      type: String,
      trim: true,
      default: '',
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
    eventPhotos: {
      type: [
        {
          url: String,
          publicId: String,
          caption: String,
          uploadedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    pricing: {
      packagePricePaise: { type: Number, required: true, min: 0 },
      customizationsTotalPaise: { type: Number, default: 0, min: 0 },
      extraChargesTotalPaise: { type: Number, default: 0 },
      subtotalPaise: { type: Number, required: true, min: 0 },
      taxPercentage: { type: Number, default: 18 },
      taxPaise: { type: Number, default: 0, min: 0 },
      estimatedTotalPaise: { type: Number, required: true, min: 0 },
      confirmedTotalPaise: { type: Number, required: true, min: 0 },
      advancePercentage: { type: Number, default: 30 },
      requiredAdvancePaise: { type: Number, required: true, min: 0 },
      amountPaidPaise: { type: Number, default: 0, min: 0 },
      remainingBalancePaise: { type: Number, required: true, min: 0 },
    },
    paymentDeadline: {
      type: Date,
    },
    status: {
      type: String,
      enum: [
        'Pending',
        'Accepted',
        'Rejected',
        'Not Selected',
        'Payment Pending',
        'Confirmed',
        'In Progress',
        'Completed',
        'Cancelled',
      ],
      default: 'Payment Pending',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['Unpaid', 'Partial', 'Paid', 'Failed', 'Refunded'],
      default: 'Unpaid',
      index: true,
    },
    adminRemarks: {
      type: String,
      default: '',
    },
    rejectionReason: {
      type: String,
      default: '',
    },
    internalNotes: {
      type: String,
      default: '',
    },
    revisedProposal: {
      isPendingCustomerApproval: { type: Boolean, default: false },
      proposedPackageId: { type: mongoose.Schema.Types.ObjectId, ref: 'Package' },
      proposedPackageSnapshot: {
        name: String,
        tier: String,
        pricePaise: Number,
      },
      proposedCustomizations: [bookingCustomizationItemSchema],
      proposedExtraCharges: [extraChargeItemSchema],
      proposedTotalPaise: Number,
      proposedAdvancePaise: Number,
      reason: String,
      proposedAt: Date,
      proposedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      customerResponse: {
        type: String,
        enum: ['pending', 'approved', 'declined'],
        default: 'pending',
      },
      respondedAt: Date,
    },
    idempotencyKey: {
      type: String,
      sparse: true,
      index: true,
    },
    submittedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

bookingSchema.index({ customer: 1, status: 1, createdAt: -1 });
bookingSchema.index({ eventDate: 1, status: 1 });
bookingSchema.index({ bookingCode: 'text', occasionName: 'text', eventLocation: 'text', 'contactInfo.fullName': 'text' });

export const Booking = mongoose.model('Booking', bookingSchema);
