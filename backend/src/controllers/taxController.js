import pool from '../config/db.js';
import { taxSchema, taxUpdateSchema } from '../utils/taxValidation.js';

// ============ CREATE TAX (Admin only) ============
export const createTax = async (req, res) => {
    try {
        const parsed = taxSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ error: parsed.error.issues[0].message });
        }
        const { tax_name, percentage, tax_type } = parsed.data;

        const result = await pool.query(
            `INSERT INTO taxes (tax_name, percentage, tax_type) VALUES ($1, $2, $3) RETURNING *`,
            [tax_name, percentage, tax_type || null]
        );

        res.status(201).json({ message: 'Tax created', tax: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error creating tax' });
    }
};

// ============ GET ALL TAXES ============
export const getTaxes = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM taxes ORDER BY created_at DESC');
        res.json({ taxes: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching taxes' });
    }
};

// ============ UPDATE TAX (Admin only) ============
export const updateTax = async (req, res) => {
    try {
        const { id } = req.params;
        const parsed = taxUpdateSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ error: parsed.error.issues[0].message });
        }

        const existing = await pool.query('SELECT * FROM taxes WHERE id = $1', [id]);
        if (existing.rows.length === 0) {
            return res.status(404).json({ error: 'Tax not found' });
        }

        const current = existing.rows[0];
        const updated = { ...current, ...parsed.data };

        const result = await pool.query(
            `UPDATE taxes SET tax_name = $1, percentage = $2, tax_type = $3 WHERE id = $4 RETURNING *`,
            [updated.tax_name, updated.percentage, updated.tax_type, id]
        );

        res.json({ message: 'Tax updated', tax: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error updating tax' });
    }
};

// ============ DELETE TAX (Admin only) ============
export const deleteTax = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('DELETE FROM taxes WHERE id = $1 RETURNING id', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Tax not found' });
        }
        res.json({ message: 'Tax deleted' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error deleting tax' });
    }
};