import express from 'express';
import {
    signup,
    login,
    requestPasswordReset,
    resetPassword,
} from '../controllers/authController.js';

const router = express.Router();

router.post('/signup', signup);
router.post('/login', login);
router.post('/reset-password/request', requestPasswordReset);
router.post('/reset-password/confirm', resetPassword);

export default router;