import bcrypt from 'bcryptjs';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { env } from '../config/env.js';
import { clearAuthCookie, setAuthCookie } from '../utils/cookies.js';
import * as authService from '../services/authService.js';

export const getAuthConfig = asyncHandler(async (_req, res) => {
  const clientId = env.googleClientId && !env.googleClientId.includes('your_google_client_id')
    ? env.googleClientId
    : '';
  res.json({
    success: true,
    googleEnabled: Boolean(clientId),
    googleClientId: clientId,
  });
});

export const register = asyncHandler(async (req, res) => {
  const result = await authService.registerCustomer(req.body);
  res.status(201).json({ success: true, ...result });
});

export const verifySignup = asyncHandler(async (req, res) => {
  const { user, token } = await authService.verifySignupOtp(req.body);
  setAuthCookie(res, token, true);
  res.json({ success: true, message: 'Account verified successfully.', user, token });
});

export const resendSignupOtp = asyncHandler(async (req, res) => {
  const result = await authService.resendSignupOtp(req.body);
  res.json({ success: true, ...result });
});

export const loginCustomer = asyncHandler(async (req, res) => {
  const { user, token } = await authService.loginWithPassword({
    ...req.body,
    expectedRole: 'customer',
  });
  setAuthCookie(res, token, req.body.rememberMe !== false);
  res.json({ success: true, message: 'Signed in successfully.', user, token });
});

export const loginAdmin = asyncHandler(async (req, res) => {
  const { user, token } = await authService.loginWithPassword({
    ...req.body,
    expectedRole: 'admin',
  });
  setAuthCookie(res, token, true);
  res.json({ success: true, message: 'Admin authenticated successfully.', user, token });
});

export const requestLoginOtp = asyncHandler(async (req, res) => {
  const result = await authService.requestLoginOtp(req.body);
  res.json({ success: true, ...result });
});

export const verifyLoginOtp = asyncHandler(async (req, res) => {
  const { user, token } = await authService.verifyLoginOtp(req.body);
  setAuthCookie(res, token, req.body.rememberMe !== false);
  res.json({ success: true, message: 'Signed in via OTP successfully.', user, token });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.requestPasswordReset(req.body);
  res.json({ success: true, ...result });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPasswordWithOtp(req.body);
  res.json({ success: true, ...result });
});

export const googleLogin = asyncHandler(async (req, res) => {
  const { user, token } = await authService.authenticateWithGoogle(req.body);
  setAuthCookie(res, token, true);
  res.json({ success: true, message: 'Signed in with Google.', user, token });
});

export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookie(res);
  res.json({ success: true, message: 'Signed out successfully.' });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user.toSafeJSON() });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { fullName, phone, emailPreferences } = req.body;
  if (fullName !== undefined) req.user.fullName = fullName.trim();
  if (phone !== undefined) req.user.phone = phone.trim();
  if (emailPreferences && typeof emailPreferences === 'object') {
    req.user.emailPreferences = {
      bookingUpdates:
        emailPreferences.bookingUpdates !== undefined
          ? Boolean(emailPreferences.bookingUpdates)
          : req.user.emailPreferences?.bookingUpdates ?? true,
      paymentReminders:
        emailPreferences.paymentReminders !== undefined
          ? Boolean(emailPreferences.paymentReminders)
          : req.user.emailPreferences?.paymentReminders ?? true,
      promotionalOffers:
        emailPreferences.promotionalOffers !== undefined
          ? Boolean(emailPreferences.promotionalOffers)
          : req.user.emailPreferences?.promotionalOffers ?? false,
    };
  }
  await req.user.save();
  res.json({ success: true, message: 'Profile updated successfully.', user: req.user.toSafeJSON() });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const userWithPass = await req.user.constructor.findById(req.user._id).select('+passwordHash');

  if (userWithPass.passwordHash) {
    const valid = await bcrypt.compare(currentPassword || '', userWithPass.passwordHash);
    if (!valid) {
      throw new AppError('Current password is incorrect.', 400, 'INVALID_PASSWORD');
    }
  }

  userWithPass.passwordHash = await bcrypt.hash(newPassword, 12);
  await userWithPass.save();
  res.json({ success: true, message: 'Password changed successfully.' });
});
