import { getMailer, isSmtpConfigured } from '../config/mailer.js';
import { env } from '../config/env.js';
import { renderLuxuryEmail } from '../templates/emailTemplates.js';

// Stored in memory in test/dev mode when SMTP is not configured so tests and local previews can inspect sent mail if needed
export const devEmailOutbox = [];

export const sendEmail = async ({ to, subject, title, preheader, bodyHtml, ctaText, ctaUrl, attachments = [] }) => {
  const html = renderLuxuryEmail({ title: title || subject, preheader, bodyHtml, ctaText, ctaUrl });
  const mailer = getMailer();

  const mailOptions = {
    from: env.emailFrom,
    to,
    subject,
    html,
    attachments,
  };

  try {
    const info = await mailer.sendMail(mailOptions);
    if (!isSmtpConfigured) {
      devEmailOutbox.push({
        to,
        subject,
        html,
        sentAt: new Date().toISOString(),
        messageId: info.messageId,
      });
      if (devEmailOutbox.length > 50) devEmailOutbox.shift();
    }
    return { sent: true, messageId: info.messageId };
  } catch (err) {
    if (env.nodeEnv !== 'test') {
      console.error('Email send error:', err.message);
    }
    return { sent: false, error: err.message };
  }
};
