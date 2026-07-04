import pool from '../config/db.js';
import { generateInvoiceSchema, invoiceStatusSchema } from '../utils/invoiceValidation.js';

const ALLOWED_TRANSITIONS = {
    draft: ['confirmed', 'cancelled'],
    confirmed: ['paid', 'cancelled'],
    paid: [],
    cancelled: [],
};

// ============ GENERATE INVOICE FROM SUBSCRIPTION ============
export const generateInvoice = async (req, res) => {
    const client = await pool.connect();
    try {
        const parsed = generateInvoiceSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ error: parsed.error.issues[0].message });
        }
        const { subscription_id } = parsed.data;

        const subResult = await client.query('SELECT * FROM subscriptions WHERE id = $1', [subscription_id]);
        if (subResult.rows.length === 0) {
            return res.status(404).json({ error: 'Subscription not found' });
        }
        const subscription = subResult.rows[0];

        if (!['confirmed', 'active'].includes(subscription.status)) {
            return res.status(400).json({
                error: `Invoices can only be generated for confirmed or active subscriptions (current status: ${subscription.status})`,
            });
        }

        const linesResult = await client.query(
            'SELECT * FROM subscription_lines WHERE subscription_id = $1',
            [subscription_id]
        );
        if (linesResult.rows.length === 0) {
            return res.status(400).json({ error: 'Subscription has no order lines' });
        }

        await client.query('BEGIN');

        const seqResult = await client.query("SELECT nextval('invoice_number_seq') AS seq");
        const invoiceNumber = `INV-${String(seqResult.rows[0].seq).padStart(6, '0')}`;

        let totalAmount = 0;
        for (const line of linesResult.rows) {
            totalAmount += parseFloat(line.amount);
        }

        const invoiceResult = await client.query(
            `INSERT INTO invoices (invoice_number, subscription_id, customer_id, status, total_amount)
             VALUES ($1, $2, $3, 'draft', $4)
             RETURNING *`,
            [invoiceNumber, subscription_id, subscription.customer_id, totalAmount]
        );
        const invoice = invoiceResult.rows[0];

        const insertedLines = [];
        for (const line of linesResult.rows) {
            const lineResult = await client.query(
                `INSERT INTO invoice_lines (invoice_id, product_id, quantity, unit_price, tax_id, amount)
                 VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
                [invoice.id, line.product_id, line.quantity, line.unit_price, line.tax_id, line.amount]
            );
            insertedLines.push(lineResult.rows[0]);
        }

        await client.query('COMMIT');
        res.status(201).json({ message: 'Invoice generated', invoice, lines: insertedLines });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ error: 'Server error generating invoice' });
    } finally {
        client.release();
    }
};

// ============ GET ALL INVOICES ============
export const getInvoices = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT i.*, u.name AS customer_name, s.subscription_number
             FROM invoices i
             JOIN users u ON i.customer_id = u.id
             LEFT JOIN subscriptions s ON i.subscription_id = s.id
             ORDER BY i.created_at DESC`
        );
        res.json({ invoices: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching invoices' });
    }
};

// ============ GET SINGLE INVOICE (with lines) ============
export const getInvoiceById = async (req, res) => {
    try {
        const { id } = req.params;
        const invoiceResult = await pool.query('SELECT * FROM invoices WHERE id = $1', [id]);
        if (invoiceResult.rows.length === 0) {
            return res.status(404).json({ error: 'Invoice not found' });
        }

        const linesResult = await pool.query(
            `SELECT il.*, p.product_name
             FROM invoice_lines il
             JOIN products p ON il.product_id = p.id
             WHERE il.invoice_id = $1`,
            [id]
        );

        const paymentsResult = await pool.query('SELECT * FROM payments WHERE invoice_id = $1', [id]);

        res.json({
            invoice: invoiceResult.rows[0],
            lines: linesResult.rows,
            payments: paymentsResult.rows,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching invoice' });
    }
};

// ============ UPDATE INVOICE STATUS (Confirm / Cancel / mark Paid) ============
export const updateInvoiceStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const parsed = invoiceStatusSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ error: parsed.error.issues[0].message });
        }
        const { status: newStatus } = parsed.data;

        const existing = await pool.query('SELECT * FROM invoices WHERE id = $1', [id]);
        if (existing.rows.length === 0) {
            return res.status(404).json({ error: 'Invoice not found' });
        }

        const currentStatus = existing.rows[0].status;
        const allowedNext = ALLOWED_TRANSITIONS[currentStatus] || [];

        if (!allowedNext.includes(newStatus)) {
            return res.status(400).json({
                error: `Cannot move from '${currentStatus}' to '${newStatus}'. Allowed: ${allowedNext.join(', ') || 'none (terminal state)'}`,
            });
        }

        const result = await pool.query(
            'UPDATE invoices SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
            [newStatus, id]
        );

        res.json({ message: `Invoice moved to '${newStatus}'`, invoice: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error updating invoice status' });
    }
};

// ============ PRINT / VIEW FORMATTED INVOICE (returns structured data for PDF/print rendering on frontend) ============
export const printInvoice = async (req, res) => {
    try {
        const { id } = req.params;
        const invoiceResult = await pool.query(
            `SELECT i.*, u.name AS customer_name, u.email AS customer_email
             FROM invoices i JOIN users u ON i.customer_id = u.id
             WHERE i.id = $1`,
            [id]
        );
        if (invoiceResult.rows.length === 0) {
            return res.status(404).json({ error: 'Invoice not found' });
        }

        const linesResult = await pool.query(
            `SELECT il.*, p.product_name
             FROM invoice_lines il JOIN products p ON il.product_id = p.id
             WHERE il.invoice_id = $1`,
            [id]
        );

        res.json({ printable: true, invoice: invoiceResult.rows[0], lines: linesResult.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error preparing printable invoice' });
    }
};