import { z } from 'zod';

const orderLineSchema = z.object({
    product_id: z.string().uuid('Invalid product ID'),
    quantity: z.number().int().positive('Quantity must be at least 1'),
    unit_price: z.number().nonnegative('Unit price must be 0 or more'),
    tax_id: z.string().uuid().optional().nullable(),
});

export const createSubscriptionSchema = z.object({
    customer_id: z.string().uuid('Invalid customer ID'),
    plan_id: z.string().uuid('Invalid plan ID'),
    start_date: z.string().min(1, 'Start date is required'),
    expiration_date: z.string().optional(),
    payment_terms: z.string().optional(),
    lines: z.array(orderLineSchema).min(1, 'At least one order line is required'),
});

export const updateStatusSchema = z.object({
    status: z.enum(['draft', 'quotation', 'confirmed', 'active', 'closed']),
});

