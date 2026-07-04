import { z } from 'zod';

export const generateInvoiceSchema = z.object({
    subscription_id: z.string().uuid('Invalid subscription ID'),
});

export const invoiceStatusSchema = z.object({
    status: z.enum(['draft', 'confirmed', 'paid', 'cancelled']),
});