import express from 'express';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import {
    createDiscount,
    getDiscounts,
    getDiscountById,
    updateDiscount,
    deleteDiscount,
} from '../controllers/discountController.js';

const router = express.Router();

router.get('/', authenticate, getDiscounts);
router.get('/:id', authenticate, getDiscountById);

// Rule: Discounts can be created only by Admin
router.post('/', authenticate, authorize('admin'), createDiscount);
router.put('/:id', authenticate, authorize('admin'), updateDiscount);
router.delete('/:id', authenticate, authorize('admin'), deleteDiscount);

export default router;