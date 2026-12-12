import { createZodDto } from 'nestjs-zod';
import {
  addToCartSchema,
  analyticsQuerySchema,
  assistantMessageSchema,
  loginSchema,
  productQuerySchema,
  productSchema,
  registerSchema,
  reviewSchema,
  updateCartItemSchema,
  updateOrderStatusSchema,
} from '@store/shared';

/* DTO classes generated from the shared zod schemas: one source of truth for web + api + swagger */
export class RegisterDto extends createZodDto(registerSchema) {}
export class LoginDto extends createZodDto(loginSchema) {}
export class ProductDto extends createZodDto(productSchema) {}
export class ProductUpdateDto extends createZodDto(productSchema.partial()) {}
export class ProductQueryDto extends createZodDto(productQuerySchema) {}
export class ReviewDto extends createZodDto(reviewSchema) {}
export class AddToCartDto extends createZodDto(addToCartSchema) {}
export class UpdateCartItemDto extends createZodDto(updateCartItemSchema) {}
export class UpdateOrderStatusDto extends createZodDto(updateOrderStatusSchema) {}
export class AnalyticsQueryDto extends createZodDto(analyticsQuerySchema) {}
export class AssistantDto extends createZodDto(assistantMessageSchema) {}
