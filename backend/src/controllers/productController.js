import pool from '../config/db.js';
import { productSchema, productUpdateSchema, variantSchema } from '../utils/productValidation.js';

// ============ CREATE PRODUCT (Admin only) ============
export const createProduct = async (req, res) => {
    try {
        const parsed = productSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ error: parsed.error.issues[0].message });
        }
        const { product_name, product_type, sales_price, cost_price } = parsed.data;

        const result = await pool.query(
            `INSERT INTO products (product_name, product_type, sales_price, cost_price)
             VALUES ($1, $2, $3, $4) RETURNING *`,
            [product_name, product_type || null, sales_price, cost_price]
        );

        res.status(201).json({ message: 'Product created', product: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error creating product' });
    }
};

// ============ GET ALL PRODUCTS (any authenticated user) ============
export const getProducts = async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM products WHERE is_active = TRUE ORDER BY created_at DESC'
        );
        res.json({ products: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching products' });
    }
};

// ============ GET SINGLE PRODUCT (with variants) ============
export const getProductById = async (req, res) => {
    try {
        const { id } = req.params;
        const productResult = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
        if (productResult.rows.length === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }

        const variantsResult = await pool.query(
            'SELECT * FROM product_variants WHERE product_id = $1 ORDER BY created_at',
            [id]
        );

        res.json({ product: productResult.rows[0], variants: variantsResult.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching product' });
    }
};

// ============ UPDATE PRODUCT (Admin only) ============
export const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const parsed = productUpdateSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ error: parsed.error.issues[0].message });
        }

        const existing = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
        if (existing.rows.length === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }

        const current = existing.rows[0];
        const updated = { ...current, ...parsed.data };

        const result = await pool.query(
            `UPDATE products
             SET product_name = $1, product_type = $2, sales_price = $3, cost_price = $4, updated_at = NOW()
             WHERE id = $5 RETURNING *`,
            [updated.product_name, updated.product_type, updated.sales_price, updated.cost_price, id]
        );

        res.json({ message: 'Product updated', product: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error updating product' });
    }
};

// ============ DELETE PRODUCT (soft delete — preserves historical records) ============
export const deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            'UPDATE products SET is_active = FALSE, updated_at = NOW() WHERE id = $1 RETURNING id',
            [id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }
        res.json({ message: 'Product deactivated' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error deleting product' });
    }
};

// ============ ADD VARIANT (Admin only) ============
export const addVariant = async (req, res) => {
    try {
        const { id } = req.params; // product id
        const parsed = variantSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ error: parsed.error.issues[0].message });
        }
        const { attribute, value, extra_price } = parsed.data;

        const productCheck = await pool.query('SELECT id FROM products WHERE id = $1', [id]);
        if (productCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }

        const result = await pool.query(
            `INSERT INTO product_variants (product_id, attribute, value, extra_price)
             VALUES ($1, $2, $3, $4) RETURNING *`,
            [id, attribute, value, extra_price || 0]
        );

        res.status(201).json({ message: 'Variant added', variant: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error adding variant' });
    }
};

// ============ DELETE VARIANT (Admin only) ============
export const deleteVariant = async (req, res) => {
    try {
        const { variantId } = req.params;
        const result = await pool.query(
            'DELETE FROM product_variants WHERE id = $1 RETURNING id',
            [variantId]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Variant not found' });
        }
        res.json({ message: 'Variant deleted' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error deleting variant' });
    }
};