import { z } from 'zod';

export const productSchema = z.object({
    product_name: z.string().min(2, 'Product name is required'),
    product_type: z.string().optional(),
    sales_price: z.number().nonnegative('Sales price must be 0 or more'),
    cost_price: z.number().nonnegative('Cost price must be 0 or more'),
});

export const productUpdateSchema = productSchema.partial();

export const variantSchema = z.object({
    attribute: z.string().min(1, 'Attribute is required'),
    value: z.string().min(1, 'Value is required'),
    extra_price: z.number().nonnegative().optional(),
});