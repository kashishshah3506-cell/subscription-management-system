import express from 'express';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import {
    createPayment,
    getPayments,
    getPaymentsByInvoice,
} from '../controllers/paymentController.js';

const router = express.Router();

router.get('/', authenticate, getPayments);
router.get('/invoice/:invoiceId', authenticate, getPaymentsByInvoice);
router.post('/', authenticate, authorize('admin', 'internal'), createPayment);

export default router;