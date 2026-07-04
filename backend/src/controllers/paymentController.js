import pool from '../config/db.js';
import { createPaymentSchema } from '../utils/paymentValidation.js';

// ============ RECORD PAYMENT ============
export const createPayment = async (req, res) => {
    const client = await pool.connect();
    try {
        const parsed = createPaymentSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ error: parsed.error.issues[0].message });
        }
        const { invoice_id, payment_method, amount, payment_date } = parsed.data;

        const invoiceResult = await client.query('SELECT * FROM invoices WHERE id = $1', [invoice_id]);
        if (invoiceResult.rows.length === 0) {
            return res.status(404).json({ error: 'Invoice not found' });
        }
        const invoice = invoiceResult.rows[0];

        if (invoice.status !== 'confirmed') {
            return res.status(400).json({
                error: `Payments can only be recorded against confirmed invoices (current status: ${invoice.status})`,
            });
        }

        await client.query('BEGIN');

        const paymentResult = await client.query(
            `INSERT INTO payments (invoice_id, payment_method, amount, payment_date)
             VALUES ($1, $2, $3, $4) RETURNING *`,
            [invoice_id, payment_method, amount, payment_date || new Date().toISOString().split('T')[0]]
        );

        // Check if invoice is now fully paid
        const totalPaidResult = await client.query(
            'SELECT COALESCE(SUM(amount), 0) AS total_paid FROM payments WHERE invoice_id = $1',
            [invoice_id]
        );
        const totalPaid = parseFloat(totalPaidResult.rows[0].total_paid);

        let updatedInvoice = invoice;
        if (totalPaid >= parseFloat(invoice.total_amount)) {
            const updateResult = await client.query(
                "UPDATE invoices SET status = 'paid', updated_at = NOW() WHERE id = $1 RETURNING *",
                [invoice_id]
            );
            updatedInvoice = updateResult.rows[0];
        }

        await client.query('COMMIT');
        res.status(201).json({
            message: 'Payment recorded',
            payment: paymentResult.rows[0],
            total_paid: totalPaid,
            invoice: updatedInvoice,
        });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ error: 'Server error recording payment' });
    } finally {
        client.release();
    }
};

// ============ GET ALL PAYMENTS ============
export const getPayments = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT p.*, i.invoice_number, i.status AS invoice_status
             FROM payments p
             JOIN invoices i ON p.invoice_id = i.id
             ORDER BY p.created_at DESC`
        );
        res.json({ payments: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching payments' });
    }
};

// ============ GET PAYMENTS FOR ONE INVOICE ============
export const getPaymentsByInvoice = async (req, res) => {
    try {
        const { invoiceId } = req.params;
        const result = await pool.query(
            'SELECT * FROM payments WHERE invoice_id = $1 ORDER BY payment_date',
            [invoiceId]
        );
        res.json({ payments: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching payments for invoice' });
    }
};