import mongoose from 'mongoose';

const invoiceLineItemSchema = new mongoose.Schema(
  {
    description: { type: String, required: true },
    category: { type: String, default: 'Service' },
    amountPaise: { type: Number, required: true },
  },
  { _id: false }
);

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    transaction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transaction',
      required: true,
      unique: true,
    },
    lineItems: {
      type: [invoiceLineItemSchema],
      default: [],
    },
    subtotalPaise: { type: Number, required: true },
    taxPaise: { type: Number, required: true },
    totalAmountPaise: { type: Number, required: true },
    amountPaidInThisTransactionPaise: { type: Number, required: true },
    cumulativeAmountPaidPaise: { type: Number, required: true },
    remainingAmountPaise: { type: Number, required: true },
    paymentStatus: {
      type: String,
      enum: ['Partial', 'Paid'],
      required: true,
    },
    issuedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

export const Invoice = mongoose.model('Invoice', invoiceSchema);
