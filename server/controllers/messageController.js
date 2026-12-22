import { Booking, Message, User } from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { createNotification, getSocketIO, notifyAdmins } from '../services/notificationService.js';

const buildConversationKey = (customerId, bookingId = null) => {
  return bookingId ? `cust_${customerId}_bk_${bookingId}` : `cust_${customerId}_general`;
};

export const getConversations = asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const match = isAdmin ? {} : { $or: [{ sender: req.user._id }, { recipient: req.user._id }] };

  const messages = await Message.find(match)
    .populate('sender', 'fullName email role avatar')
    .populate('recipient', 'fullName email role avatar')
    .populate('booking', 'bookingCode occasionName status eventDate')
    .sort({ createdAt: -1 })
    .limit(500);

  const convMap = new Map();
  for (const msg of messages) {
    if (!convMap.has(msg.conversationKey)) {
      const otherParticipant =
        msg.sender._id.toString() === req.user._id.toString() ? msg.recipient : msg.sender;
      convMap.set(msg.conversationKey, {
        conversationKey: msg.conversationKey,
        booking: msg.booking || null,
        participant: otherParticipant,
        lastMessage: msg,
        unreadCount: 0,
      });
    }
    const entry = convMap.get(msg.conversationKey);
    if (!msg.isRead && msg.recipient._id.toString() === req.user._id.toString()) {
      entry.unreadCount += 1;
    }
  }

  res.json({ success: true, conversations: Array.from(convMap.values()) });
});

export const getMessagesForConversation = asyncHandler(async (req, res) => {
  const { conversationKey } = req.params;
  if (req.user.role !== 'admin' && !conversationKey.includes(req.user._id.toString())) {
    throw new AppError('Access denied to this conversation.', 403, 'FORBIDDEN');
  }

  const messages = await Message.find({ conversationKey })
    .populate('sender', 'fullName role avatar')
    .sort({ createdAt: 1 });

  await Message.updateMany(
    { conversationKey, recipient: req.user._id, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );

  res.json({ success: true, messages });
});

export const sendMessage = asyncHandler(async (req, res) => {
  const { bookingId, recipientId, content, messageType = 'text' } = req.body;
  if (!content || !content.trim()) {
    throw new AppError('Message content cannot be empty.', 400, 'EMPTY_MESSAGE');
  }

  let booking = null;
  if (bookingId) {
    booking = await Booking.findById(bookingId);
    if (!booking) throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');
    if (req.user.role !== 'admin' && booking.customer.toString() !== req.user._id.toString()) {
      throw new AppError('Access denied to message on this booking.', 403, 'FORBIDDEN');
    }
  }

  let targetRecipient;
  let customerIdForKey;

  if (req.user.role === 'admin') {
    customerIdForKey = booking ? booking.customer.toString() : recipientId;
    if (!customerIdForKey) {
      throw new AppError('Recipient customer ID or booking ID is required.', 400, 'RECIPIENT_REQUIRED');
    }
    targetRecipient = await User.findById(customerIdForKey);
    if (!targetRecipient) throw new AppError('Recipient user not found.', 404, 'USER_NOT_FOUND');
  } else {
    customerIdForKey = req.user._id.toString();
    targetRecipient = await User.findOne({ role: 'admin', active: true });
    if (!targetRecipient) throw new AppError('No active concierge available.', 500, 'ADMIN_NOT_FOUND');
  }

  const conversationKey = buildConversationKey(customerIdForKey, booking?._id?.toString() || null);

  const msg = await Message.create({
    booking: booking?._id || undefined,
    conversationKey,
    sender: req.user._id,
    senderRole: req.user.role,
    recipient: targetRecipient._id,
    content: content.trim(),
    messageType,
  });

  const populated = await Message.findById(msg._id)
    .populate('sender', 'fullName role avatar')
    .populate('recipient', 'fullName role avatar')
    .populate('booking', 'bookingCode occasionName');

  const io = getSocketIO();
  if (io) {
    io.to(`conv:${conversationKey}`).emit('message:new', populated);
    io.to(`user:${targetRecipient._id}`).emit('message:new', populated);
    if (req.user.role === 'customer') {
      io.to('admins').emit('message:new', populated);
    }
  }

  if (req.user.role === 'admin') {
    await createNotification({
      recipientId: targetRecipient._id,
      recipientRole: 'customer',
      type: 'new_message',
      title: `New Message from VELORA${booking ? ` (${booking.bookingCode})` : ''}`,
      message: content.trim().slice(0, 120),
      link: booking ? `/customer/bookings/${booking._id}` : '/customer/messages',
      relatedBooking: booking?._id || null,
      sendMail: true,
    });
  } else {
    await notifyAdmins({
      type: 'customer_message',
      title: `Message from ${req.user.fullName}${booking ? ` (${booking.bookingCode})` : ''}`,
      message: content.trim().slice(0, 120),
      link: '/admin/messages',
      relatedBooking: booking?._id || null,
    });
  }

  res.status(201).json({ success: true, message: populated });
});
