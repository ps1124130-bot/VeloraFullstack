import { Router } from 'express';
import * as adminController from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';

const router = Router();

// Strictly protected Admin RBAC for every route below
router.use(protect, authorize('admin'));

router.get('/analytics', adminController.getDashboardAnalytics);

router.get('/customers', adminController.getCustomers);
router.get('/customers/:id', adminController.getCustomerDetail);

router.get('/bookings', adminController.getAdminBookings);
router.patch('/bookings/:id/decision', adminController.decideBooking);
router.patch('/bookings/:id/proposal', adminController.proposeBookingRevision);
router.post('/bookings/:id/event-photos', uploadImage.array('images', 10), adminController.uploadBookingEventPhotos);

router.get('/pending-payments', adminController.getPendingPayments);
router.post('/pending-payments/:id/remind', adminController.sendPaymentReminder);
router.get('/transactions', adminController.getAdminTransactions);

router.get('/packages', adminController.getAllPackagesAdmin);
router.post('/packages', uploadImage.single('imageFile'), adminController.createPackageAdmin);
router.patch('/packages/:id', uploadImage.single('imageFile'), adminController.updatePackageAdmin);
router.delete('/packages/:id', adminController.deletePackageAdmin);

router.get('/occasions', adminController.getAllOccasionsAdmin);
router.post('/occasions', uploadImage.single('imageFile'), adminController.createOccasionAdmin);
router.patch('/occasions/:id', uploadImage.single('imageFile'), adminController.updateOccasionAdmin);

router.post('/customizations', adminController.createCustomizationAdmin);
router.patch('/customizations/:id', adminController.updateCustomizationAdmin);

router.get('/gallery', adminController.getAllGalleryAdmin);
router.post('/gallery', uploadImage.array('images', 10), adminController.uploadGalleryAdmin);
router.patch('/gallery/:id', uploadImage.single('imageFile'), adminController.updateGalleryAdmin);
router.delete('/gallery/:id', adminController.deleteGalleryAdmin);

router.get('/inquiries', adminController.getContactInquiries);
router.patch('/inquiries/:id', adminController.updateContactInquiry);

router.get('/calendar', adminController.getCalendarAndReminders);
router.post('/reminders', adminController.createReminderAdmin);
router.patch('/reminders/:id', adminController.updateReminderStatusAdmin);
router.post('/reminders/dispatch', adminController.runReminderDispatcherAdmin);

router.get('/settings', adminController.getSettingsAdmin);
router.patch('/settings', adminController.updateSettingsAdmin);

export default router;
