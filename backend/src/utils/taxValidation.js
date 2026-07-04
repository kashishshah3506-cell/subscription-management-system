import { z } from 'zod';

export const taxSchema = z.object({
    tax_name: z.string().min(1, 'Tax name is required'),
    percentage: z.number().min(0).max(100, 'Percentage must be between 0 and 100'),
    tax_type: z.string().optional(),
});

export const taxUpdateSchema = taxSchema.partial();