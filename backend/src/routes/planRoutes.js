import express from 'express';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import {
    createPlan,
    getPlans,
    getPlanById,
    updatePlan,
    deletePlan,
} from '../controllers/planController.js';

const router = express.Router();

router.get('/', authenticate, getPlans);
router.get('/:id', authenticate, getPlanById);

router.post('/', authenticate, authorize('admin'), createPlan);
router.put('/:id', authenticate, authorize('admin'), updatePlan);
router.delete('/:id', authenticate, authorize('admin'), deletePlan);

export default router;