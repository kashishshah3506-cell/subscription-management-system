import express from 'express';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import {
    createProduct,
    getProducts,
    getProductById,
    updateProduct,
    deleteProduct,
    addVariant,
    deleteVariant,
} from '../controllers/productController.js';

const router = express.Router();

// Any authenticated user can view
router.get('/', authenticate, getProducts);
router.get('/:id', authenticate, getProductById);

// Admin only: create, update, delete
router.post('/', authenticate, authorize('admin'), createProduct);
router.put('/:id', authenticate, authorize('admin'), updateProduct);
router.delete('/:id', authenticate, authorize('admin'), deleteProduct);

// Variants (Admin only)
router.post('/:id/variants', authenticate, authorize('admin'), addVariant);
router.delete('/variants/:variantId', authenticate, authorize('admin'), deleteVariant);

export default router;