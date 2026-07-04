import { z } from 'zod';

const templateLineSchema = z.object({
    product_id: z.string().uuid('Invalid product ID'),
    quantity: z.number().int().positive('Quantity must be at least 1'),
    unit_price: z.number().nonnegative('Unit price must be 0 or more'),
});

export const createTemplateSchema = z.object({
    template_name: z.string().min(2, 'Template name is required'),
    validity_days: z.number().int().positive().optional(),
    plan_id: z.string().uuid('Invalid plan ID').optional().nullable(),
    lines: z.array(templateLineSchema).min(1, 'At least one product line is required'),
});

export const updateTemplateSchema = z.object({
    template_name: z.string().min(2).optional(),
    validity_days: z.number().int().positive().optional(),
    plan_id: z.string().uuid().optional().nullable(),
});