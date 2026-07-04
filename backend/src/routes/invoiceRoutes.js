import express from 'express';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import {
    generateInvoice,
    getInvoices,
    getInvoiceById,
    updateInvoiceStatus,
    printInvoice,
} from '../controllers/invoiceController.js';

const router = express.Router();

router.get('/', authenticate, getInvoices);
router.get('/:id', authenticate, getInvoiceById);
router.get('/:id/print', authenticate, printInvoice);

router.post('/generate', authenticate, authorize('admin', 'internal'), generateInvoice);
router.patch('/:id/status', authenticate, authorize('admin', 'internal'), updateInvoiceStatus);

export default router;