import express from 'express';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import {
    getDashboardSummary,
    getSubscriptionsReport,
    getRevenueReport,
    getOverdueInvoices,
} from '../controllers/reportController.js';

const router = express.Router();

// Reports are restricted to admin and internal staff (not portal customers)
router.get('/summary', authenticate, authorize('admin', 'internal'), getDashboardSummary);
router.get('/subscriptions', authenticate, authorize('admin', 'internal'), getSubscriptionsReport);
router.get('/revenue', authenticate, authorize('admin', 'internal'), getRevenueReport);
router.get('/overdue-invoices', authenticate, authorize('admin', 'internal'), getOverdueInvoices);

export default router;