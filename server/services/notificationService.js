import { Notification, User } from '../models/index.js';
import { sendEmail } from './emailService.js';

let ioInstance = null;

export const setSocketIO = (io) => {
  ioInstance = io;
};

export const getSocketIO = () => ioInstance;

export const createNotification = async ({
  recipientId,
  recipientRole = 'customer',
  type,
  title,
  message,
  link = '',
  relatedBooking = null,
  sendMail = false,
  emailSubject = '',
  emailBodyHtml = '',
  emailCtaText = '',
  emailCtaUrl = '',
}) => {
  const notification = await Notification.create({
    recipient: recipientId,
    recipientRole,
    type,
    title,
    message,
    link,
    relatedBooking,
  });

  if (ioInstance) {
    ioInstance.to(`user:${recipientId}`).emit('notification:new', notification);
  }

  if (sendMail) {
    const user = await User.findById(recipientId);
    if (user && user.email) {
      const shouldEmail =
        recipientRole === 'admin' ||
        (type.includes('payment') ? user.emailPreferences?.paymentReminders !== false : user.emailPreferences?.bookingUpdates !== false);

      if (shouldEmail) {
        const res = await sendEmail({
          to: user.email,
          subject: emailSubject || title,
          title,
          preheader: message,
          bodyHtml: emailBodyHtml || `<p>Dear ${user.fullName},</p><p>${message}</p>`,
          ctaText: emailCtaText,
          ctaUrl: emailCtaUrl,
        });
        if (res.sent) {
          notification.emailSent = true;
          await notification.save();
        }
      }
    }
  }

  return notification;
};

export const notifyAdmins = async ({
  type,
  title,
  message,
  link = '',
  relatedBooking = null,
  sendMail = false,
  emailSubject = '',
  emailBodyHtml = '',
}) => {
  const admins = await User.find({ role: 'admin', active: true });
  const results = [];
  for (const admin of admins) {
    const notif = await createNotification({
      recipientId: admin._id,
      recipientRole: 'admin',
      type,
      title,
      message,
      link,
      relatedBooking,
      sendMail,
      emailSubject,
      emailBodyHtml,
    });
    results.push(notif);
  }
  return results;
};
