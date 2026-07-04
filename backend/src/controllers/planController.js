import pool from '../config/db.js';
import { planSchema, planUpdateSchema } from '../utils/planValidation.js';

// ============ CREATE PLAN (Admin only) ============
export const createPlan = async (req, res) => {
    try {
        const parsed = planSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ error: parsed.error.issues[0].message });
        }
        const {
            plan_name,
            price,
            billing_period,
            minimum_quantity,
            start_date,
            end_date,
            auto_close,
            closable,
            pausable,
            renewable,
        } = parsed.data;

        const result = await pool.query(
            `INSERT INTO recurring_plans
                (plan_name, price, billing_period, minimum_quantity, start_date, end_date,
                 auto_close, closable, pausable, renewable)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
             RETURNING *`,
            [
                plan_name,
                price,
                billing_period,
                minimum_quantity || 1,
                start_date || null,
                end_date || null,
                auto_close ?? false,
                closable ?? true,
                pausable ?? true,
                renewable ?? true,
            ]
        );

        res.status(201).json({ message: 'Plan created', plan: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error creating plan' });
    }
};

// ============ GET ALL PLANS ============
export const getPlans = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM recurring_plans ORDER BY created_at DESC');
        res.json({ plans: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching plans' });
    }
};

// ============ GET SINGLE PLAN ============
export const getPlanById = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('SELECT * FROM recurring_plans WHERE id = $1', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Plan not found' });
        }
        res.json({ plan: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching plan' });
    }
};

// ============ UPDATE PLAN (Admin only) ============
export const updatePlan = async (req, res) => {
    try {
        const { id } = req.params;
        const parsed = planUpdateSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ error: parsed.error.issues[0].message });
        }

        const existing = await pool.query('SELECT * FROM recurring_plans WHERE id = $1', [id]);
        if (existing.rows.length === 0) {
            return res.status(404).json({ error: 'Plan not found' });
        }

        const current = existing.rows[0];
        const updated = { ...current, ...parsed.data };

        const result = await pool.query(
            `UPDATE recurring_plans
             SET plan_name=$1, price=$2, billing_period=$3, minimum_quantity=$4,
                 start_date=$5, end_date=$6, auto_close=$7, closable=$8, pausable=$9, renewable=$10
             WHERE id=$11 RETURNING *`,
            [
                updated.plan_name,
                updated.price,
                updated.billing_period,
                updated.minimum_quantity,
                updated.start_date,
                updated.end_date,
                updated.auto_close,
                updated.closable,
                updated.pausable,
                updated.renewable,
                id,
            ]
        );

        res.json({ message: 'Plan updated', plan: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error updating plan' });
    }
};

// ============ DELETE PLAN (Admin only) ============
export const deletePlan = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('DELETE FROM recurring_plans WHERE id = $1 RETURNING id', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Plan not found' });
        }
        res.json({ message: 'Plan deleted' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error deleting plan' });
    }
};