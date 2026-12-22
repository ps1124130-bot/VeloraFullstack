import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { authLimiter, otpLimiter } from '../middleware/rateLimiter.js';
import { validateRequest } from '../middleware/validate.js';
import {
  registerValidator,
  emailOtpVerifyValidator,
  emailOnlyValidator,
  loginValidator,
  resetPasswordValidator,
  changePasswordValidator,
} from '../validators/authValidators.js';

const router = Router();

router.get('/config', authController.getAuthConfig);

router.post('/register', authLimiter, registerValidator, validateRequest, authController.register);
router.post('/verify-signup', authLimiter, emailOtpVerifyValidator, validateRequest, authController.verifySignup);
router.post('/resend-signup-otp', otpLimiter, emailOnlyValidator, validateRequest, authController.resendSignupOtp);

router.post('/login', authLimiter, loginValidator, validateRequest, authController.loginCustomer);
router.post('/admin/login', authLimiter, loginValidator, validateRequest, authController.loginAdmin);

router.post('/otp/request', otpLimiter, emailOnlyValidator, validateRequest, authController.requestLoginOtp);
router.post('/otp/verify', authLimiter, emailOtpVerifyValidator, validateRequest, authController.verifyLoginOtp);

router.post('/forgot-password', otpLimiter, emailOnlyValidator, validateRequest, authController.forgotPassword);
router.post('/reset-password', authLimiter, resetPasswordValidator, validateRequest, authController.resetPassword);

router.post('/google', authLimiter, authController.googleLogin);
router.post('/logout', authController.logout);

router.get('/me', protect, authController.getMe);
router.patch('/profile', protect, authController.updateProfile);
router.patch('/change-password', protect, changePasswordValidator, validateRequest, authController.changePassword);

export default router;
