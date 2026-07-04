import { z } from 'zod';

export const discountSchema = z.object({
    discount_name: z.string().min(1, 'Discount name is required'),
    discount_type: z.enum(['fixed', 'percentage']),
    minimum_purchase: z.number().nonnegative().optional(),
    minimum_quantity: z.number().int().nonnegative().optional(),
    start_date: z.string().optional(),
    end_date: z.string().optional(),
    limit_usage: z.number().int().positive().optional(),
    product_ids: z.array(z.string().uuid()).optional(),
    subscription_ids: z.array(z.string().uuid()).optional(),
});

export const discountUpdateSchema = discountSchema.partial();