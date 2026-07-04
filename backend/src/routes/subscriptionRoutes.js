import express from 'express';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import {
    createSubscription,
    getSubscriptions,
    getSubscriptionById,
    updateSubscriptionStatus,
    deleteSubscription,
} from '../controllers/subscriptionController.js';

const router = express.Router();

router.get('/', authenticate, getSubscriptions);
router.get('/:id', authenticate, getSubscriptionById);

// Admin + internal users can manage subscriptions
router.post('/', authenticate, authorize('admin', 'internal'), createSubscription);
router.patch('/:id/status', authenticate, authorize('admin', 'internal'), updateSubscriptionStatus);
router.delete('/:id', authenticate, authorize('admin', 'internal'), deleteSubscription);

export default router;