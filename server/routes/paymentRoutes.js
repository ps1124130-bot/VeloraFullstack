import { Router } from 'express';
import * as paymentController from '../controllers/paymentController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { createPaymentOrderValidator, verifyPaymentValidator } from '../validators/bookingValidators.js';

const router = Router();

// Public webhook endpoint authenticated strictly via X-Razorpay-Signature HMAC
router.post('/webhook', paymentController.razorpayWebhook);

router.use(protect);

router.post('/orders', authorize('customer'), createPaymentOrderValidator, validateRequest, paymentController.createOrder);
router.post('/verify', authorize('customer'), verifyPaymentValidator, validateRequest, paymentController.verifyPayment);
router.post('/failed', authorize('customer'), paymentController.markPaymentFailed);

router.get('/transactions', authorize('customer'), paymentController.getMyTransactions);
router.get('/invoices', authorize('customer'), paymentController.getMyInvoices);
router.get('/invoices/:id/pdf', paymentController.downloadInvoicePdf);

export default router;
