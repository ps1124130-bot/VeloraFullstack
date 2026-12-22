import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { User } from '../models/index.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { issueOtp, verifyOtpToken } from './otpService.js';
import { notifyAdmins, createNotification } from './notificationService.js';

const googleClient = env.googleClientId ? new OAuth2Client(env.googleClientId) : null;

export const signJwt = (user, rememberMe = true) => {
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    env.jwtSecret,
    { expiresIn: rememberMe ? env.jwtExpiresIn : '1d' }
  );
};

export const registerCustomer = async ({ fullName, email, phone, password }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });

  if (existing && existing.isVerified) {
    throw new AppError('An account with this email already exists. Please sign in.', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(password, 12);

  let user;
  if (existing && !existing.isVerified) {
    existing.fullName = fullName.trim();
    existing.phone = phone.trim();
    existing.passwordHash = passwordHash;
    user = await existing.save();
  } else {
    user = await User.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      passwordHash,
      role: 'customer',
      isVerified: false,
    });
  }

  await issueOtp({
    email: normalizedEmail,
    purpose: 'signup_verify',
    fullName: user.fullName,
  });

  return {
    message: 'Registration initiated. Please enter the 6-digit verification OTP sent to your email.',
    email: normalizedEmail,
  };
};

export const verifySignupOtp = async ({ email, otp }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail, role: 'customer' });
  if (!user) {
    throw new AppError('Invalid verification request.', 400, 'INVALID_VERIFICATION');
  }

  await verifyOtpToken({
    email: normalizedEmail,
    purpose: 'signup_verify',
    otp,
  });

  user.isVerified = true;
  user.lastLoginAt = new Date();
  await user.save();

  await createNotification({
    recipientId: user._id,
    recipientRole: 'customer',
    type: 'account_verified',
    title: 'Welcome to VELORA',
    message: 'Your account is verified. Explore our curated decoration packages and begin planning your occasion.',
    link: '/customer/dashboard',
    sendMail: true,
  });

  await notifyAdmins({
    type: 'new_customer',
    title: 'New Customer Registered',
    message: `${user.fullName} (${user.email}) verified their VELORA account.`,
    link: '/admin/customers',
  });

  const token = signJwt(user, true);
  return { user: user.toSafeJSON(), token };
};

export const resendSignupOtp = async ({ email }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });

  if (user && !user.isVerified) {
    await issueOtp({
      email: normalizedEmail,
      purpose: 'signup_verify',
      fullName: user.fullName,
    });
  }

  return {
    message: 'If this account is awaiting verification, a new OTP has been sent.',
  };
};

export const loginWithPassword = async ({ email, password, rememberMe = true, expectedRole = null }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user || !user.passwordHash) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  if (expectedRole && user.role !== expectedRole) {
    throw new AppError(
      expectedRole === 'admin'
        ? 'Access denied. Administrator privileges required.'
        : 'Please use the dedicated Admin Portal to sign in as an administrator.',
      403,
      'ROLE_MISMATCH'
    );
  }

  if (!user.active) {
    throw new AppError('This account has been deactivated.', 403, 'ACCOUNT_INACTIVE');
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  if (!user.isVerified) {
    throw new AppError(
      'Your email is not verified yet. Please verify your account with the OTP sent to your email.',
      403,
      'EMAIL_NOT_VERIFIED'
    );
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signJwt(user, rememberMe);
  return { user: user.toSafeJSON(), token };
};

export const requestLoginOtp = async ({ email }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail, active: true });

  // Strict security requirement: only send login OTP to an already registered & verified email,
  // and never reveal account existence via distinguishable messages.
  if (user && user.isVerified && user.role === 'customer') {
    await issueOtp({
      email: normalizedEmail,
      purpose: 'otp_login',
      fullName: user.fullName,
    });
  }

  return {
    message: 'If a verified customer account matches this email, a sign-in OTP has been sent.',
  };
};

export const verifyLoginOtp = async ({ email, otp, rememberMe = true }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail, active: true });

  if (!user || !user.isVerified || user.role !== 'customer') {
    throw new AppError('Invalid or expired OTP.', 400, 'INVALID_OTP');
  }

  await verifyOtpToken({
    email: normalizedEmail,
    purpose: 'otp_login',
    otp,
  });

  user.lastLoginAt = new Date();
  await user.save();

  const token = signJwt(user, rememberMe);
  return { user: user.toSafeJSON(), token };
};

export const requestPasswordReset = async ({ email }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail, active: true });

  if (user && user.isVerified) {
    await issueOtp({
      email: normalizedEmail,
      purpose: 'password_reset',
      fullName: user.fullName,
    });
  }

  return {
    message: 'If an eligible account exists for this email, a password reset OTP has been sent.',
  };
};

export const resetPasswordWithOtp = async ({ email, otp, newPassword }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail, active: true }).select('+passwordHash');

  if (!user || !user.isVerified) {
    throw new AppError('Invalid or expired OTP.', 400, 'INVALID_OTP');
  }

  await verifyOtpToken({
    email: normalizedEmail,
    purpose: 'password_reset',
    otp,
  });

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();

  return { message: 'Password updated successfully. You may now sign in.' };
};

export const authenticateWithGoogle = async ({ idToken }) => {
  if (!idToken) {
    throw new AppError('Google ID token is required.', 400, 'MISSING_GOOGLE_TOKEN');
  }

  if (!googleClient || !env.googleClientId || env.googleClientId.includes('your_google_client_id')) {
    throw new AppError('Google OAuth is not configured on this server.', 503, 'GOOGLE_AUTH_UNCONFIGURED');
  }

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: env.googleClientId,
    });
    payload = ticket.getPayload();
  } catch {
    throw new AppError('Google authentication failed. Invalid token.', 401, 'INVALID_GOOGLE_TOKEN');
  }

  if (!payload || !payload.email || !payload.email_verified) {
    throw new AppError('Verified Google email is required.', 401, 'UNVERIFIED_GOOGLE_EMAIL');
  }

  const normalizedEmail = payload.email.toLowerCase().trim();
  let user = await User.findOne({ email: normalizedEmail });

  if (user && user.role === 'admin') {
    throw new AppError('Admin accounts must sign in through the Admin Portal.', 403, 'ROLE_MISMATCH');
  }

  if (!user) {
    user = await User.create({
      fullName: payload.name || normalizedEmail.split('@')[0],
      email: normalizedEmail,
      googleId: payload.sub,
      avatar: payload.picture || '',
      role: 'customer',
      isVerified: true,
      lastLoginAt: new Date(),
    });

    await notifyAdmins({
      type: 'new_customer',
      title: 'New Customer Joined via Google',
      message: `${user.fullName} (${user.email}) joined VELORA.`,
      link: '/admin/customers',
    });
  } else {
    if (!user.active) {
      throw new AppError('This account has been deactivated.', 403, 'ACCOUNT_INACTIVE');
    }
    user.googleId = user.googleId || payload.sub;
    user.avatar = user.avatar || payload.picture || '';
    user.isVerified = true;
    user.lastLoginAt = new Date();
    await user.save();
  }

  const token = signJwt(user, true);
  return { user: user.toSafeJSON(), token };
};
