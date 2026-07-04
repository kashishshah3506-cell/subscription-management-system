import pool from '../config/db.js';
import { createSubscriptionSchema, updateStatusSchema } from '../utils/subscriptionValidation.js';

// Defines which status transitions are legal (forward-only, per the PDF's flow)
const ALLOWED_TRANSITIONS = {
    draft: ['quotation'],
    quotation: ['confirmed'],
    confirmed: ['active'],
    active: ['closed'],
    closed: [], // terminal state
};

// ============ CREATE SUBSCRIPTION (with order lines) ============
export const createSubscription = async (req, res) => {
    const client = await pool.connect();
    try {
        const parsed = createSubscriptionSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ error: parsed.error.issues[0].message });
        }
        const { customer_id, plan_id, start_date, expiration_date, payment_terms, lines } = parsed.data;

        await client.query('BEGIN');

        // Generate subscription number, e.g. SUB-000001
        const seqResult = await client.query("SELECT nextval('subscription_number_seq') AS seq");
        const subscriptionNumber = `SUB-${String(seqResult.rows[0].seq).padStart(6, '0')}`;

        const subResult = await client.query(
            `INSERT INTO subscriptions
                (subscription_number, customer_id, plan_id, start_date, expiration_date, payment_terms, status)
             VALUES ($1,$2,$3,$4,$5,$6,'draft')
             RETURNING *`,
            [subscriptionNumber, customer_id, plan_id, start_date, expiration_date || null, payment_terms || null]
        );
        const subscription = subResult.rows[0];

        const insertedLines = [];
        for (const line of lines) {
            const amount = line.quantity * line.unit_price;
            const lineResult = await client.query(
                `INSERT INTO subscription_lines
                    (subscription_id, product_id, quantity, unit_price, tax_id, amount)
                 VALUES ($1,$2,$3,$4,$5,$6)
                 RETURNING *`,
                [subscription.id, line.product_id, line.quantity, line.unit_price, line.tax_id || null, amount]
            );
            insertedLines.push(lineResult.rows[0]);
        }

        await client.query('COMMIT');
        res.status(201).json({ message: 'Subscription created', subscription, lines: insertedLines });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ error: 'Server error creating subscription' });
    } finally {
        client.release();
    }
};

// ============ GET ALL SUBSCRIPTIONS ============
export const getSubscriptions = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT s.*, u.name AS customer_name, p.plan_name
             FROM subscriptions s
             JOIN users u ON s.customer_id = u.id
             JOIN recurring_plans p ON s.plan_id = p.id
             ORDER BY s.created_at DESC`
        );
        res.json({ subscriptions: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching subscriptions' });
    }
};

// ============ GET SINGLE SUBSCRIPTION (with lines) ============
export const getSubscriptionById = async (req, res) => {
    try {
        const { id } = req.params;
        const subResult = await pool.query('SELECT * FROM subscriptions WHERE id = $1', [id]);
        if (subResult.rows.length === 0) {
            return res.status(404).json({ error: 'Subscription not found' });
        }

        const linesResult = await pool.query(
            `SELECT sl.*, p.product_name
             FROM subscription_lines sl
             JOIN products p ON sl.product_id = p.id
             WHERE sl.subscription_id = $1`,
            [id]
        );

        res.json({ subscription: subResult.rows[0], lines: linesResult.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching subscription' });
    }
};

// ============ UPDATE SUBSCRIPTION STATUS (enforces flow order) ============
export const updateSubscriptionStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const parsed = updateStatusSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ error: parsed.error.issues[0].message });
        }
        const { status: newStatus } = parsed.data;

        const existing = await pool.query('SELECT * FROM subscriptions WHERE id = $1', [id]);
        if (existing.rows.length === 0) {
            return res.status(404).json({ error: 'Subscription not found' });
        }

        const currentStatus = existing.rows[0].status;
        const allowedNext = ALLOWED_TRANSITIONS[currentStatus] || [];

        if (!allowedNext.includes(newStatus)) {
            return res.status(400).json({
                error: `Cannot move from '${currentStatus}' to '${newStatus}'. Allowed next step(s): ${allowedNext.join(', ') || 'none (terminal state)'}`,
            });
        }

        const result = await pool.query(
            'UPDATE subscriptions SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
            [newStatus, id]
        );

        res.json({ message: `Subscription moved to '${newStatus}'`, subscription: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error updating subscription status' });
    }
};

// ============ DELETE SUBSCRIPTION (only allowed while in draft) ============
export const deleteSubscription = async (req, res) => {
    try {
        const { id } = req.params;
        const existing = await pool.query('SELECT status FROM subscriptions WHERE id = $1', [id]);
        if (existing.rows.length === 0) {
            return res.status(404).json({ error: 'Subscription not found' });
        }
        if (existing.rows[0].status !== 'draft') {
            return res.status(400).json({ error: 'Only draft subscriptions can be deleted' });
        }

        await pool.query('DELETE FROM subscriptions WHERE id = $1', [id]);
        res.json({ message: 'Subscription deleted' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error deleting subscription' });
    }
};