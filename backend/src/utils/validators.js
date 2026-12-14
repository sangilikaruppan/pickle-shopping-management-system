import { z } from 'zod';

export const normalizePhone = (raw = '') => {
  const digits = String(raw).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
};

export const checkoutPayloadSchema = z.object({
  customer: z.object({
    name: z.string().trim().min(2, 'Full name is required').max(120),
    mobile: z
      .string()
      .trim()
      .transform(normalizePhone)
      .refine((v) => /^[6-9]\d{9}$/.test(v), 'Enter a valid 10-digit Indian mobile number'),
    email: z
      .string()
      .trim()
      .email('Enter a valid email address')
      .optional()
      .or(z.literal('')),
  }),
  shippingAddress: z.object({
    houseName: z.string().trim().min(1, 'House / Building Name is required').max(160),
    street: z.string().trim().min(2, 'Street Name is required').max(160),
    area: z.string().trim().min(2, 'Area is required').max(140),
    city: z.string().trim().min(2, 'City is required').max(100),
    district: z.string().trim().min(2, 'District is required').max(100),
    state: z.string().trim().min(2, 'State is required').max(100),
    pincode: z
      .string()
      .trim()
      .regex(/^\d{6}$/, 'Enter a valid 6-digit Pincode'),
    deliveryInstructions: z.string().trim().max(400).optional().or(z.literal('')),
  }),
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1),
        weight: z.enum(['100g', '250g', '500g', '1kg']),
        quantity: z.coerce.number().int().min(1).max(50),
      })
    )
    .min(1, 'Cart cannot be empty'),
  paymentMethod: z.enum(['COD', 'ONLINE']).optional(),
});

export const weightOptionInputSchema = z.object({
  weight: z.enum(['100g', '250g', '500g', '1kg']),
  price: z.coerce.number().positive('Price must be greater than 0'),
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative'),
  isAvailable: z.boolean().optional().default(true),
});

export const productPayloadSchema = z.object({
  name: z.string().trim().min(2).max(140),
  category: z.string().trim().min(1, 'Category is required'),
  shortDescription: z.string().trim().max(280).optional().default(''),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(4000),
  ingredients: z
    .union([z.array(z.string().trim().min(1)), z.string()])
    .transform((val) =>
      Array.isArray(val)
        ? val.map((s) => s.trim()).filter(Boolean)
        : val
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
    ),
  spiceLevel: z.enum(['Mild', 'Medium', 'Traditional Spicy', 'Fiery']).optional().default('Traditional Spicy'),
  shelfLife: z.string().trim().max(80).optional().default('6 Months'),
  images: z
    .array(
      z.object({
        url: z.string().trim().min(1),
        publicId: z.string().trim().optional().default(''),
      })
    )
    .optional()
    .default([]),
  weights: z.array(weightOptionInputSchema).min(1, 'Add at least one weight option'),
  isEnabled: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  isBestSeller: z.boolean().optional().default(false),
  isOutOfStock: z.boolean().optional().default(false),
  lowStockThreshold: z.coerce.number().int().min(0).optional().default(5),
});
