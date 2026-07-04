import pool from '../config/db.js';

// ============ DASHBOARD SUMMARY ============
// Active subscriptions, total revenue, total payments collected, overdue invoice count
export const getDashboardSummary = async (req, res) => {
    try {
        const activeSubsResult = await pool.query(
            "SELECT COUNT(*) AS count FROM subscriptions WHERE status = 'active'"
        );

        const revenueResult = await pool.query(
            "SELECT COALESCE(SUM(total_amount), 0) AS revenue FROM invoices WHERE status = 'paid'"
        );

        const paymentsResult = await pool.query(
            'SELECT COALESCE(SUM(amount), 0) AS total_collected, COUNT(*) AS payment_count FROM payments'
        );

        // Overdue = confirmed (unpaid) invoices older than 30 days from creation.
        // Adjust the interval below if your business defines "overdue" differently.
        const overdueResult = await pool.query(
            `SELECT COUNT(*) AS count, COALESCE(SUM(total_amount), 0) AS outstanding_amount
             FROM invoices
             WHERE status = 'confirmed' AND created_at < NOW() - INTERVAL '30 days'`
        );

        res.json({
            active_subscriptions: parseInt(activeSubsResult.rows[0].count),
            total_revenue_collected: parseFloat(revenueResult.rows[0].revenue),
            total_payments: {
                count: parseInt(paymentsResult.rows[0].payment_count),
                amount: parseFloat(paymentsResult.rows[0].total_collected),
            },
            overdue_invoices: {
                count: parseInt(overdueResult.rows[0].count),
                outstanding_amount: parseFloat(overdueResult.rows[0].outstanding_amount),
            },
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error generating dashboard summary' });
    }
};

// ============ SUBSCRIPTIONS BREAKDOWN BY STATUS ============
export const getSubscriptionsReport = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT status, COUNT(*) AS count
             FROM subscriptions
             GROUP BY status
             ORDER BY status`
        );
        res.json({ subscriptions_by_status: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error generating subscriptions report' });
    }
};

// ============ REVENUE REPORT (optionally filtered by date range) ============
export const getRevenueReport = async (req, res) => {
    try {
        const { from, to } = req.query;

        let query = `
            SELECT DATE_TRUNC('month', p.payment_date) AS month, SUM(p.amount) AS total
            FROM payments p
        `;
        const params = [];

        if (from && to) {
            query += ' WHERE p.payment_date BETWEEN $1 AND $2 ';
            params.push(from, to);
        }

        query += ' GROUP BY month ORDER BY month';

        const result = await pool.query(query, params);
        res.json({ revenue_by_month: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error generating revenue report' });
    }
};

// ============ OVERDUE INVOICES (detailed list) ============
export const getOverdueInvoices = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT i.*, u.name AS customer_name, u.email AS customer_email
             FROM invoices i
             JOIN users u ON i.customer_id = u.id
             WHERE i.status = 'confirmed' AND i.created_at < NOW() - INTERVAL '30 days'
             ORDER BY i.created_at ASC`
        );
        res.json({ overdue_invoices: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching overdue invoices' });
    }
};