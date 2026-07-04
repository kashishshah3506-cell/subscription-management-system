import pool from '../config/db.js';
import { discountSchema, discountUpdateSchema } from '../utils/discountValidation.js';

// ============ CREATE DISCOUNT (Admin only) ============
export const createDiscount = async (req, res) => {
    const client = await pool.connect();
    try {
        const parsed = discountSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ error: parsed.error.issues[0].message });
        }
        const {
            discount_name,
            discount_type,
            minimum_purchase,
            minimum_quantity,
            start_date,
            end_date,
            limit_usage,
            product_ids,
            subscription_ids,
        } = parsed.data;

        await client.query('BEGIN');

        const result = await client.query(
            `INSERT INTO discounts
                (discount_name, discount_type, minimum_purchase, minimum_quantity, start_date, end_date, limit_usage, created_by)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
             RETURNING *`,
            [
                discount_name,
                discount_type,
                minimum_purchase || 0,
                minimum_quantity || 0,
                start_date || null,
                end_date || null,
                limit_usage || null,
                req.user.id,
            ]
        );
        const discount = result.rows[0];

        if (product_ids && product_ids.length > 0) {
            for (const productId of product_ids) {
                await client.query(
                    'INSERT INTO discount_products (discount_id, product_id) VALUES ($1, $2)',
                    [discount.id, productId]
                );
            }
        }

        if (subscription_ids && subscription_ids.length > 0) {
            for (const subId of subscription_ids) {
                await client.query(
                    'INSERT INTO discount_subscriptions (discount_id, subscription_id) VALUES ($1, $2)',
                    [discount.id, subId]
                );
            }
        }

        await client.query('COMMIT');
        res.status(201).json({ message: 'Discount created', discount });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ error: 'Server error creating discount' });
    } finally {
        client.release();
    }
};

// ============ GET ALL DISCOUNTS ============
export const getDiscounts = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM discounts ORDER BY created_at DESC');
        res.json({ discounts: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching discounts' });
    }
};

// ============ GET SINGLE DISCOUNT (with associations) ============
export const getDiscountById = async (req, res) => {
    try {
        const { id } = req.params;
        const discountResult = await pool.query('SELECT * FROM discounts WHERE id = $1', [id]);
        if (discountResult.rows.length === 0) {
            return res.status(404).json({ error: 'Discount not found' });
        }

        const productsResult = await pool.query(
            `SELECT p.* FROM discount_products dp
             JOIN products p ON dp.product_id = p.id
             WHERE dp.discount_id = $1`,
            [id]
        );
        const subscriptionsResult = await pool.query(
            `SELECT s.* FROM discount_subscriptions ds
             JOIN subscriptions s ON ds.subscription_id = s.id
             WHERE ds.discount_id = $1`,
            [id]
        );

        res.json({
            discount: discountResult.rows[0],
            products: productsResult.rows,
            subscriptions: subscriptionsResult.rows,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching discount' });
    }
};

// ============ UPDATE DISCOUNT (Admin only, metadata) ============
export const updateDiscount = async (req, res) => {
    try {
        const { id } = req.params;
        const parsed = discountUpdateSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ error: parsed.error.issues[0].message });
        }

        const existing = await pool.query('SELECT * FROM discounts WHERE id = $1', [id]);
        if (existing.rows.length === 0) {
            return res.status(404).json({ error: 'Discount not found' });
        }

        const current = existing.rows[0];
        const updated = { ...current, ...parsed.data };

        const result = await pool.query(
            `UPDATE discounts
             SET discount_name=$1, discount_type=$2, minimum_purchase=$3, minimum_quantity=$4,
                 start_date=$5, end_date=$6, limit_usage=$7
             WHERE id=$8 RETURNING *`,
            [
                updated.discount_name,
                updated.discount_type,
                updated.minimum_purchase,
                updated.minimum_quantity,
                updated.start_date,
                updated.end_date,
                updated.limit_usage,
                id,
            ]
        );

        res.json({ message: 'Discount updated', discount: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error updating discount' });
    }
};

// ============ DELETE DISCOUNT (Admin only) ============
export const deleteDiscount = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('DELETE FROM discounts WHERE id = $1 RETURNING id', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Discount not found' });
        }
        res.json({ message: 'Discount deleted' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error deleting discount' });
    }
};