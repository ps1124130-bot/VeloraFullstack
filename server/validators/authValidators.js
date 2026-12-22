import { body } from 'express-validator';

export const registerValidator = [
  body('fullName').trim().isLength({ min: 2, max: 100 }).withMessage('Full name must be 2–100 characters.'),
  body('email').trim().isEmail().normalizeEmail().withMessage('Please provide a valid email address.'),
  body('phone').trim().isLength({ min: 7, max: 20 }).withMessage('Please provide a valid phone number.'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long.'),
  body('confirmPassword').custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error('Passwords do not match.');
    }
    return true;
  }),
];

export const emailOtpVerifyValidator = [
  body('email').trim().isEmail().normalizeEmail().withMessage('Valid email is required.'),
  body('otp').trim().isLength({ min: 6, max: 6 }).isNumeric().withMessage('OTP must be a 6-digit number.'),
];

export const emailOnlyValidator = [
  body('email').trim().isEmail().normalizeEmail().withMessage('Valid email is required.'),
];

export const loginValidator = [
  body('email').trim().isEmail().normalizeEmail().withMessage('Valid email is required.'),
  body('password').notEmpty().withMessage('Password is required.'),
];

export const resetPasswordValidator = [
  body('email').trim().isEmail().normalizeEmail().withMessage('Valid email is required.'),
  body('otp').trim().isLength({ min: 6, max: 6 }).isNumeric().withMessage('OTP must be a 6-digit number.'),
  body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters.'),
];

export const changePasswordValidator = [
  body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters.'),
];
