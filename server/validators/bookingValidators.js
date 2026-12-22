import { body } from 'express-validator';

export const createBookingValidator = [
  body('occasionId').isMongoId().withMessage('Valid occasion selection is required.'),
  body('packageId').isMongoId().withMessage('Valid package selection is required.'),
  body('eventDate').isISO8601().withMessage('Valid event date is required.'),
  body('eventStartTime').trim().notEmpty().withMessage('Event start time is required.'),
  body('eventLocation').trim().isLength({ min: 3 }).withMessage('Event location is required.'),
  body('expectedGuests').isInt({ min: 1, max: 50000 }).withMessage('Expected guest count must be at least 1.'),
];

export const createPaymentOrderValidator = [
  body('bookingId').isMongoId().withMessage('Valid booking ID is required.'),
  body('paymentType').isIn(['advance', 'remaining', 'full']).withMessage('Invalid payment type.'),
];

export const verifyPaymentValidator = [
  body('razorpayOrderId').trim().notEmpty().withMessage('Razorpay order ID is required.'),
];
