import mongoose from 'mongoose';

const reminderSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      index: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reminderDate: {
      type: Date,
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['event_upcoming', 'payment_deadline', 'admin_internal'],
      default: 'admin_internal',
      index: true,
    },
    intervalDaysBefore: {
      type: Number,
      default: null,
    },
    status: {
      type: String,
      enum: ['pending', 'sent', 'dismissed'],
      default: 'pending',
      index: true,
    },
    sentAt: {
      type: Date,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

export const Reminder = mongoose.model('Reminder', reminderSchema);
