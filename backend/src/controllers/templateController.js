import pool from '../config/db.js';
import { createTemplateSchema, updateTemplateSchema } from '../utils/templateValidation.js';

// ============ CREATE TEMPLATE (with lines) ============
export const createTemplate = async (req, res) => {
    const client = await pool.connect();
    try {
        const parsed = createTemplateSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ error: parsed.error.issues[0].message });
        }
        const { template_name, validity_days, plan_id, lines } = parsed.data;

        await client.query('BEGIN');

        const templateResult = await client.query(
            `INSERT INTO quotation_templates (template_name, validity_days, plan_id)
             VALUES ($1, $2, $3) RETURNING *`,
            [template_name, validity_days || 30, plan_id || null]
        );
        const template = templateResult.rows[0];

        const insertedLines = [];
        for (const line of lines) {
            const lineResult = await client.query(
                `INSERT INTO quotation_template_lines (template_id, product_id, quantity, unit_price)
                 VALUES ($1, $2, $3, $4) RETURNING *`,
                [template.id, line.product_id, line.quantity, line.unit_price]
            );
            insertedLines.push(lineResult.rows[0]);
        }

        await client.query('COMMIT');
        res.status(201).json({ message: 'Template created', template, lines: insertedLines });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ error: 'Server error creating template' });
    } finally {
        client.release();
    }
};

// ============ GET ALL TEMPLATES ============
export const getTemplates = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT t.*, p.plan_name
             FROM quotation_templates t
             LEFT JOIN recurring_plans p ON t.plan_id = p.id
             ORDER BY t.created_at DESC`
        );
        res.json({ templates: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching templates' });
    }
};

// ============ GET SINGLE TEMPLATE (with lines) ============
export const getTemplateById = async (req, res) => {
    try {
        const { id } = req.params;
        const templateResult = await pool.query('SELECT * FROM quotation_templates WHERE id = $1', [id]);
        if (templateResult.rows.length === 0) {
            return res.status(404).json({ error: 'Template not found' });
        }

        const linesResult = await pool.query(
            `SELECT tl.*, p.product_name
             FROM quotation_template_lines tl
             JOIN products p ON tl.product_id = p.id
             WHERE tl.template_id = $1`,
            [id]
        );

        res.json({ template: templateResult.rows[0], lines: linesResult.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching template' });
    }
};

// ============ UPDATE TEMPLATE (metadata only, not lines) ============
export const updateTemplate = async (req, res) => {
    try {
        const { id } = req.params;
        const parsed = updateTemplateSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ error: parsed.error.issues[0].message });
        }

        const existing = await pool.query('SELECT * FROM quotation_templates WHERE id = $1', [id]);
        if (existing.rows.length === 0) {
            return res.status(404).json({ error: 'Template not found' });
        }

        const current = existing.rows[0];
        const updated = { ...current, ...parsed.data };

        const result = await pool.query(
            `UPDATE quotation_templates
             SET template_name = $1, validity_days = $2, plan_id = $3
             WHERE id = $4 RETURNING *`,
            [updated.template_name, updated.validity_days, updated.plan_id, id]
        );

        res.json({ message: 'Template updated', template: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error updating template' });
    }
};

// ============ DELETE TEMPLATE ============
export const deleteTemplate = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('DELETE FROM quotation_templates WHERE id = $1 RETURNING id', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Template not found' });
        }
        res.json({ message: 'Template deleted' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error deleting template' });
    }
};

// ============ USE TEMPLATE TO CREATE A SUBSCRIPTION ============
// Speeds up subscription creation by pre-filling lines & plan from a template
export const useTemplateForSubscription = async (req, res) => {
    const client = await pool.connect();
    try {
        const { id } = req.params; // template id
        const { customer_id, start_date } = req.body;

        if (!customer_id || !start_date) {
            return res.status(400).json({ error: 'customer_id and start_date are required' });
        }

        const templateResult = await client.query('SELECT * FROM quotation_templates WHERE id = $1', [id]);
        if (templateResult.rows.length === 0) {
            return res.status(404).json({ error: 'Template not found' });
        }
        const template = templateResult.rows[0];

        if (!template.plan_id) {
            return res.status(400).json({ error: 'Template has no associated plan; cannot create subscription' });
        }

        const linesResult = await client.query(
            'SELECT * FROM quotation_template_lines WHERE template_id = $1',
            [id]
        );
        if (linesResult.rows.length === 0) {
            return res.status(400).json({ error: 'Template has no product lines' });
        }

        await client.query('BEGIN');

        const expirationDate = new Date(start_date);
        expirationDate.setDate(expirationDate.getDate() + (template.validity_days || 30));

        const seqResult = await client.query("SELECT nextval('subscription_number_seq') AS seq");
        const subscriptionNumber = `SUB-${String(seqResult.rows[0].seq).padStart(6, '0')}`;

        const subResult = await client.query(
            `INSERT INTO subscriptions
                (subscription_number, customer_id, plan_id, start_date, expiration_date, status)
             VALUES ($1,$2,$3,$4,$5,'draft')
             RETURNING *`,
            [subscriptionNumber, customer_id, template.plan_id, start_date, expirationDate.toISOString().split('T')[0]]
        );
        const subscription = subResult.rows[0];

        const insertedLines = [];
        for (const line of linesResult.rows) {
            const amount = line.quantity * line.unit_price;
            const lineResult = await client.query(
                `INSERT INTO subscription_lines (subscription_id, product_id, quantity, unit_price, amount)
                 VALUES ($1,$2,$3,$4,$5) RETURNING *`,
                [subscription.id, line.product_id, line.quantity, line.unit_price, amount]
            );
            insertedLines.push(lineResult.rows[0]);
        }

        await client.query('COMMIT');
        res.status(201).json({ message: 'Subscription created from template', subscription, lines: insertedLines });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ error: 'Server error creating subscription from template' });
    } finally {
        client.release();
    }
};