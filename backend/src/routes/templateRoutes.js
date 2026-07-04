import express from 'express';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import {
    createTemplate,
    getTemplates,
    getTemplateById,
    updateTemplate,
    deleteTemplate,
    useTemplateForSubscription,
} from '../controllers/templateController.js';

const router = express.Router();

router.get('/', authenticate, getTemplates);
router.get('/:id', authenticate, getTemplateById);

router.post('/', authenticate, authorize('admin', 'internal'), createTemplate);
router.put('/:id', authenticate, authorize('admin', 'internal'), updateTemplate);
router.delete('/:id', authenticate, authorize('admin', 'internal'), deleteTemplate);

router.post('/:id/use', authenticate, authorize('admin', 'internal'), useTemplateForSubscription);

export default router;