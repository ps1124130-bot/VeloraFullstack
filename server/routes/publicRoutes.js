import { Router } from 'express';
import * as publicController from '../controllers/publicController.js';

const router = Router();

router.get('/catalog', publicController.getPublicCatalog);
router.get('/occasions', publicController.getOccasions);
router.get('/packages', publicController.getPackages);
router.get('/gallery', publicController.getGallery);
router.get('/media/:id', publicController.getMediaFile);
router.post('/contact', publicController.submitContactInquiry);
router.post('/newsletter', publicController.subscribeNewsletter);

export default router;
