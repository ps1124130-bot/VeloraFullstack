import mongoose from 'mongoose';

const packageSchema = new mongoose.Schema(
  {
    occasion: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Occasion',
      required: true,
      index: true,
    },
    tier: {
      type: String,
      enum: ['Basic', 'Premium', 'Luxury'],
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    pricePaise: {
      type: Number,
      required: true,
      min: 0,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    image: {
      type: String,
      required: true,
    },
    cloudinaryPublicId: {
      type: String,
      default: '',
    },
    inclusions: {
      type: [String],
      default: [],
    },
    exclusions: {
      type: [String],
      default: [],
    },
    customizationOptions: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Customization',
      },
    ],
    featured: {
      type: Boolean,
      default: false,
      index: true,
    },
    active: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

packageSchema.index({ occasion: 1, tier: 1 }, { unique: true });

export const Package = mongoose.model('Package', packageSchema);
