import { z } from 'zod';

export const createPaymentSchema = z.object({
    invoice_id: z.string().uuid('Invalid invoice ID'),
    payment_method: z.string().min(2, 'Payment method is required'),
    amount: z.number().positive('Amount must be greater than 0'),
    payment_date: z.string().optional(),
});