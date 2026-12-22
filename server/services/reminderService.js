import { Booking, Reminder } from '../models/index.js';
import { createNotification } from './notificationService.js';
import { formatINR } from '../utils/currency.js';

export const dispatchDueReminders = async () => {
  const now = new Date();
  const dueReminders = await Reminder.find({
    status: 'pending',
    reminderDate: { $lte: now },
  }).populate('booking');

  let dispatchedCount = 0;
  for (const reminder of dueReminders) {
    if (reminder.type === 'event_upcoming' && reminder.customer && reminder.booking) {
      await createNotification({
        recipientId: reminder.customer,
        recipientRole: 'customer',
        type: 'event_reminder',
        title: reminder.title,
        message: `Your ${reminder.booking.occasionName} (${reminder.booking.bookingCode}) is scheduled for ${new Date(reminder.booking.eventDate).toLocaleDateString('en-IN')} at ${reminder.booking.eventLocation}.`,
        link: `/customer/bookings/${reminder.booking._id}`,
        relatedBooking: reminder.booking._id,
        sendMail: true,
        emailSubject: `Upcoming Event Reminder: ${reminder.booking.occasionName} (${reminder.booking.bookingCode})`,
      });
    } else if (reminder.type === 'payment_deadline' && reminder.customer && reminder.booking) {
      await createNotification({
        recipientId: reminder.customer,
        recipientRole: 'customer',
        type: 'payment_reminder',
        title: reminder.title,
        message: `Friendly reminder: Remaining balance of ${formatINR(reminder.booking.pricing.remainingBalancePaise)} for ${reminder.booking.bookingCode} is due soon.`,
        link: `/customer/bookings/${reminder.booking._id}`,
        relatedBooking: reminder.booking._id,
        sendMail: true,
        emailSubject: `Payment Reminder: ${reminder.booking.bookingCode}`,
      });
    }

    reminder.status = 'sent';
    reminder.sentAt = new Date();
    await reminder.save();
    dispatchedCount += 1;
  }

  return { dispatchedCount };
};

export const sendPaymentReminderForBooking = async ({ bookingId, admin }) => {
  const booking = await Booking.findById(bookingId).populate('customer', 'fullName email');
  if (!booking) return null;

  await createNotification({
    recipientId: booking.customer._id,
    recipientRole: 'customer',
    type: 'payment_reminder',
    title: `Payment Reminder — ${booking.bookingCode}`,
    message: `A payment of ${formatINR(booking.pricing.remainingBalancePaise)} is pending for your ${booking.occasionName} scheduled on ${new Date(booking.eventDate).toLocaleDateString('en-IN')}.`,
    link: `/customer/bookings/${booking._id}`,
    relatedBooking: booking._id,
    sendMail: true,
    emailSubject: `VELORA Payment Reminder for ${booking.bookingCode}`,
  });

  await Reminder.create({
    title: `Payment reminder sent — ${booking.bookingCode}`,
    description: `Balance due: ${formatINR(booking.pricing.remainingBalancePaise)}`,
    booking: booking._id,
    customer: booking.customer._id,
    reminderDate: new Date(),
    type: 'payment_deadline',
    status: 'sent',
    sentAt: new Date(),
    createdBy: admin._id,
  });

  return booking;
};
