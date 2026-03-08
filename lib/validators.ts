import { z } from "zod";

export const registerSchema = z.object({
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(8),
  password: z.string().min(6),
});

export const loginSchema = z.object({
  identifier: z.string().min(3),
  password: z.string().min(6),
});

export const verifyRegistrationSchema = z.object({
  challengeId: z.string().min(1),
  code: z
    .string()
    .regex(/^\d{6}$/),
});

export const productSchema = z.object({
  name: z.string().min(2),
  description: z.string().min(10),
  price: z.coerce.number().positive(),
  stock: z.coerce.number().int().nonnegative(),
  categoryId: z.string().min(1),
  imageUrls: z.array(z.string().url()).min(1),
  isFeatured: z.coerce.boolean().optional(),
});

export const orderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.coerce.number().int().positive(),
      }),
    )
    .min(1),
  shippingAddress: z.string().min(5),
  shippingCity: z.string().min(2),
  shippingCountry: z.string().min(2),
  shippingPhone: z.string().min(8),
  paymentMethod: z.enum(["MPESA", "AIRTEL_MONEY", "ORANGE_MONEY", "CARD", "CASH_ON_DELIVERY"]),
});
