import bcrypt from 'bcrypt';
import pool from '../config/db.js';

// ============ GET ALL USERS (for dropdowns, customer selection etc.) ============
export const getUsers = async (req, res) => {
    try {
        const { role } = req.query;
        let query = 'SELECT id, name, email, role, created_at FROM users';
        const params = [];
        if (role) {
            query += ' WHERE role = $1';
            params.push(role);
        }
        query += ' ORDER BY name';

        const result = await pool.query(query, params);
        res.json({ users: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching users' });
    }
};

// ============ CREATE INTERNAL USER (Rule: Only Admin can create Internal Users) ============
export const createInternalUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({ error: 'name, email, and password are required' });
        }

        const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
        if (existing.rows.length > 0) {
            return res.status(409).json({ error: 'Email already registered' });
        }

        const passwordHash = await bcrypt.hash(password, 10);
        const result = await pool.query(
            `INSERT INTO users (name, email, password_hash, role)
             VALUES ($1, $2, $3, 'internal')
             RETURNING id, name, email, role, created_at`,
            [name, email, passwordHash]
        );

        res.status(201).json({ message: 'Internal user created', user: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error creating internal user' });
    }
};