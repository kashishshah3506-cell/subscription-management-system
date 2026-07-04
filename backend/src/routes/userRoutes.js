import express from 'express';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { getUsers, createInternalUser } from '../controllers/userController.js';

const router = express.Router();

router.get('/', authenticate, authorize('admin', 'internal'), getUsers);

// Rule: Only Admin can create Internal Users
router.post('/internal', authenticate, authorize('admin'), createInternalUser);

export default router;