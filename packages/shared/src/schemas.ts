import { z } from 'zod';

/* ---------- auth ---------- */
export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  email: z.email('Invalid email').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Za-z]/, 'Password must contain a letter')
    .regex(/\d/, 'Password must contain a digit'),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.email('Invalid email').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});
export type LoginInput = z.infer<typeof loginSchema>;

/* ---------- products ---------- */
export const productSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  company: z.string().trim().min(1, 'Company is required').max(100),
  featured: z.coerce.boolean().default(false),
  price: z.coerce.number().int().min(0, 'Price must be a positive number'),
  stock: z.coerce.number().int().min(0, 'Stock must be a positive number').default(0),
  description: z
    .string()
    .trim()
    .refine((d) => {
      const words = d.split(/\s+/).filter(Boolean).length;
      return words >= 10 && words <= 1000;
    }, 'Description must be between 10 and 1000 words'),
});
export type ProductInput = z.infer<typeof productSchema>;

export const productQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
  /** "semantic" uses vector search (AI), "text" is plain ILIKE */
  mode: z.enum(['text', 'semantic']).default('text'),
  featured: z.coerce.boolean().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(24),
});
export type ProductQuery = z.infer<typeof productQuerySchema>;

/* ---------- reviews ---------- */
export const reviewSchema = z.object({
  productId: z.uuid('Invalid product'),
  rating: z.coerce.number().int().min(1, 'Rating must be at least 1').max(5, 'Rating must be at most 5'),
  comment: z
    .string()
    .trim()
    .min(10, 'Comment must be at least 10 characters long')
    .max(1000, 'Comment must be at most 1000 characters long'),
});
export type ReviewInput = z.infer<typeof reviewSchema>;

/* ---------- cart ---------- */
export const addToCartSchema = z.object({
  productId: z.uuid(),
  amount: z.coerce.number().int().min(1).max(50),
});
export type AddToCartInput = z.infer<typeof addToCartSchema>;

export const updateCartItemSchema = z.object({
  amount: z.coerce.number().int().min(1).max(50),
});
export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>;

/* ---------- admin ---------- */
export const orderStatusSchema = z.enum(['PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'EXPIRED']);
export type OrderStatus = z.infer<typeof orderStatusSchema>;

export const updateOrderStatusSchema = z.object({
  status: z.enum(['SHIPPED', 'DELIVERED', 'CANCELLED']),
});

export const analyticsQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(365).default(30),
});

/* ---------- AI ---------- */
export const assistantMessageSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(2000),
      }),
    )
    .min(1)
    .max(20),
});
export type AssistantMessageInput = z.infer<typeof assistantMessageSchema>;
