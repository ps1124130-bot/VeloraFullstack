import { asyncHandler } from '../utils/asyncHandler.js';
import * as aiService from '../services/aiService.js';

export const aiChat = asyncHandler(async (req, res) => {
  const { messages = [] } = req.body;
  const response = await aiService.chatWithVeloraAI({ messages });
  res.json({ success: true, ...response });
});

export const aiBookingSummary = asyncHandler(async (req, res) => {
  const result = await aiService.generateBookingRequirementSummary({
    bookingPayload: req.body,
  });
  res.json({ success: true, ...result });
});
