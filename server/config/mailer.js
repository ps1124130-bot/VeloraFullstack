import nodemailer from 'nodemailer';
import { env } from './env.js';

export const isSmtpConfigured = Boolean(
  env.nodeEnv !== 'test' &&
    env.smtpHost &&
    env.smtpUser &&
    env.smtpPass &&
    !env.smtpUser.includes('your_email') &&
    !env.smtpPass.includes('your_app_password')
);

let transporter = null;

export const getMailer = () => {
  if (transporter) return transporter;

  if (isSmtpConfigured) {
    transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    });
  } else {
    // Safe JSON/stream transport for local development & automated tests without external SMTP
    transporter = nodemailer.createTransport({
      jsonTransport: true,
    });
  }
  return transporter;
};
