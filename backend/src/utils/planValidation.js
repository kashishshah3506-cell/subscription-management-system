import { z } from 'zod';

export const planSchema = z.object({
    plan_name: z.string().min(2, 'Plan name is required'),
    price: z.number().nonnegative('Price must be 0 or more'),
    billing_period: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
    minimum_quantity: z.number().int().positive().optional(),
    start_date: z.string().optional(), // ISO date string, e.g. "2026-07-04"
    end_date: z.string().optional(),
    auto_close: z.boolean().optional(),
    closable: z.boolean().optional(),
    pausable: z.boolean().optional(),
    renewable: z.boolean().optional(),
});

export const planUpdateSchema = planSchema.partial();