import bcrypt from 'bcrypt';
import crypto from 'crypto';
import pool from '../config/db.js';
import { generateToken } from '../utils/jwt.js';
import {
    signupSchema,
    loginSchema,
    resetPasswordRequestSchema,
    resetPasswordSchema,
} from '../utils/validationSchemas.js';

const SALT_ROUNDS = 10;

// ============ SIGNUP ============
export const signup = async (req, res) => {
    try {
        const parsed = signupSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ error: parsed.error.issues[0].message });
        }
        const { name, email, password } = parsed.data;

        // Check unique email
        const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
        if (existing.rows.length > 0) {
            return res.status(409).json({ error: 'Email already registered' });
        }

        const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

        const result = await pool.query(
            `INSERT INTO users (name, email, password_hash, role)
             VALUES ($1, $2, $3, 'portal')
             RETURNING id, name, email, role, created_at`,
            [name, email, passwordHash]
        );

        const user = result.rows[0];
        const token = generateToken({ id: user.id, role: user.role });

        res.status(201).json({ message: 'Signup successful', user, token });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error during signup' });
    }
};

// ============ LOGIN ============
export const login = async (req, res) => {
    try {
        const parsed = loginSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ error: parsed.error.issues[0].message });
        }
        const { email, password } = parsed.data;

        const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const user = result.rows[0];
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const token = generateToken({ id: user.id, role: user.role });

        res.json({
            message: 'Login successful',
            user: { id: user.id, name: user.name, email: user.email, role: user.role },
            token,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error during login' });
    }
};

// ============ REQUEST PASSWORD RESET ============
export const requestPasswordReset = async (req, res) => {
    try {
        const parsed = resetPasswordRequestSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ error: parsed.error.issues[0].message });
        }
        const { email } = parsed.data;

        const result = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
        if (result.rows.length === 0) {
            // Do not reveal whether email exists
            return res.json({ message: 'If that email exists, a reset link has been sent' });
        }

        const userId = result.rows[0].id;
        const token = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + 1000 * 60 * 30); // 30 minutes

        await pool.query(
            'INSERT INTO password_resets (user_id, token, expires_at) VALUES ($1, $2, $3)',
            [userId, token, expiresAt]
        );

        // NOTE: integrate a real email service (e.g. Nodemailer) here.
        // For now, we return the token directly so you can test via Thunder Client.
        console.log(`Password reset link: http://localhost:5173/reset-password?token=${token}`);

        res.json({ message: 'If that email exists, a reset link has been sent', devToken: token });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error during password reset request' });
    }
};

// ============ RESET PASSWORD ============
export const resetPassword = async (req, res) => {
    try {
        const parsed = resetPasswordSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ error: parsed.error.issues[0].message });
        }
        const { token, newPassword } = parsed.data;

        const result = await pool.query(
            'SELECT * FROM password_resets WHERE token = $1 AND expires_at > NOW()',
            [token]
        );
        if (result.rows.length === 0) {
            return res.status(400).json({ error: 'Invalid or expired reset token' });
        }

        const resetRecord = result.rows[0];
        const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);

        await pool.query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [
            passwordHash,
            resetRecord.user_id,
        ]);

        // Invalidate the used token
        await pool.query('DELETE FROM password_resets WHERE id = $1', [resetRecord.id]);

        res.json({ message: 'Password reset successful' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error during password reset' });
    }
};