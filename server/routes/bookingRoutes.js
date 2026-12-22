import { Router } from 'express';
import * as bookingController from '../controllers/bookingController.js';
import { protect, authorize } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';
import { validateRequest } from '../middleware/validate.js';
import { createBookingValidator } from '../validators/bookingValidators.js';

const router = Router();

router.use(protect);

router.get('/overview', authorize('customer'), bookingController.getCustomerDashboardOverview);
router.get('/history', authorize('customer'), bookingController.getOccasionHistory);
router.get('/draft', authorize('customer'), bookingController.getBookingDraft);
router.put('/draft', authorize('customer'), bookingController.saveBookingDraft);
router.delete('/draft', authorize('customer'), bookingController.deleteBookingDraft);
router.post('/upload-references', authorize('customer'), uploadImage.array('images', 5), bookingController.uploadReferenceImagesOnly);

router.get('/', authorize('customer'), bookingController.getMyBookings);
router.post('/', authorize('customer'), createBookingValidator, validateRequest, bookingController.createBooking);
router.post('/multipart', authorize('customer'), uploadImage.array('images', 5), bookingController.createBooking);

router.get('/:id', bookingController.getBookingDetails);
router.patch('/:id/cancel', authorize('customer'), bookingController.cancelBooking);
router.patch('/:id/proposal-response', authorize('customer'), bookingController.respondProposal);

export default router;
