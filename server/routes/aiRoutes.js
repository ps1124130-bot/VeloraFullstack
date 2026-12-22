import { Router } from 'express';
import * as aiController from '../controllers/aiController.js';

const router = Router();

router.post('/chat', aiController.aiChat);
router.post('/booking-summary', aiController.aiBookingSummary);

export default router;
