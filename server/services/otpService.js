import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { OtpToken } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { sendEmail } from './emailService.js';

const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes strictly
const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds cooldown
const MAX_OTP_ATTEMPTS = 5;

const generateNumericOtp = () => {
  return String(crypto.randomInt(100000, 999999));
};

export const issueOtp = async ({ email, purpose, fullName = 'Guest' }) => {
  const normalizedEmail = email.toLowerCase().trim();

  // Check resend cooldown on active unused OTP
  const latestActive = await OtpToken.findOne({
    email: normalizedEmail,
    purpose,
    used: false,
    expiresAt: { $gt: new Date() },
  }).sort({ createdAt: -1 });

  if (latestActive && latestActive.resendAvailableAt > new Date()) {
    const waitSeconds = Math.ceil((latestActive.resendAvailableAt.getTime() - Date.now()) / 1000);
    throw new AppError(
      `Please wait ${waitSeconds} seconds before requesting another OTP.`,
      429,
      'OTP_COOLDOWN'
    );
  }

  // Invalidate prior unused OTPs for this email & purpose
  await OtpToken.updateMany(
    { email: normalizedEmail, purpose, used: false },
    { $set: { used: true } }
  );

  const otp = generateNumericOtp();
  const otpHash = await bcrypt.hash(otp, 10);
  const now = Date.now();

  await OtpToken.create({
    email: normalizedEmail,
    purpose,
    otpHash,
    expiresAt: new Date(now + OTP_EXPIRY_MS),
    resendAvailableAt: new Date(now + RESEND_COOLDOWN_MS),
    attempts: 0,
    used: false,
  });

  const purposeTitles = {
    signup_verify: 'Verify Your VELORA Account',
    otp_login: 'Your VELORA Sign-In OTP',
    password_reset: 'Reset Your VELORA Password',
  };

  await sendEmail({
    to: normalizedEmail,
    subject: `${purposeTitles[purpose] || 'VELORA Verification'} — ${otp}`,
    title: purposeTitles[purpose] || 'Verification Code',
    preheader: `Your single-use verification code is ${otp}. Valid for 5 minutes.`,
    bodyHtml: `
      <p>Dear ${fullName},</p>
      <p>Use the single-use verification code below to complete your request. This code will expire in <strong>5 minutes</strong>.</p>
      <div style="margin:24px 0;padding:18px;background:#FAF6F0;border:1px dashed #C8A253;border-radius:10px;text-align:center;">
        <span style="font-size:32px;letter-spacing:8px;font-weight:bold;color:#3D0E1B;">${otp}</span>
      </div>
      <p style="font-size:13px;color:#6E5A52;">If you did not request this code, please ignore this email.</p>
    `,
  });

  return { otp };
};

export const verifyOtpToken = async ({ email, purpose, otp }) => {
  const normalizedEmail = email.toLowerCase().trim();

  const tokenDoc = await OtpToken.findOne({
    email: normalizedEmail,
    purpose,
    used: false,
  }).sort({ createdAt: -1 });

  if (!tokenDoc) {
    throw new AppError('Invalid or expired OTP.', 400, 'INVALID_OTP');
  }

  if (tokenDoc.expiresAt <= new Date()) {
    tokenDoc.used = true;
    await tokenDoc.save();
    throw new AppError('This OTP has expired. Please request a new one.', 400, 'EXPIRED_OTP');
  }

  if (tokenDoc.attempts >= MAX_OTP_ATTEMPTS) {
    tokenDoc.used = true;
    await tokenDoc.save();
    throw new AppError('Maximum OTP verification attempts exceeded. Request a new OTP.', 429, 'OTP_LOCKED');
  }

  const isMatch = await bcrypt.compare(String(otp).trim(), tokenDoc.otpHash);
  if (!isMatch) {
    tokenDoc.attempts += 1;
    if (tokenDoc.attempts >= MAX_OTP_ATTEMPTS) {
      tokenDoc.used = true;
    }
    await tokenDoc.save();
    throw new AppError('Invalid OTP code. Please check and try again.', 400, 'INVALID_OTP');
  }

  // Single-use enforcement
  tokenDoc.used = true;
  await tokenDoc.save();
  return true;
};
