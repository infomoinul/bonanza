import { z } from 'zod';

/**
 * Every mutating server action validates its input with one of these schemas
 * before it touches the database. Client-side validation is a convenience;
 * this is the enforcement point.
 */

// --------------------------------------------------------------------------
// Primitives
// --------------------------------------------------------------------------

/** UAE-friendly but not UAE-only: E.164-ish, 7–15 digits, optional leading +. */
export const phoneSchema = z
  .string()
  .trim()
  .min(7, 'Enter a valid mobile number')
  .max(20, 'Enter a valid mobile number')
  .regex(
    /^\+?[0-9][0-9\s-]{6,18}$/,
    'Enter a valid mobile number, e.g. +971 50 123 4567',
  )
  .transform((value) => value.replace(/[\s-]/g, ''));

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(5, 'Enter your email address')
  .max(160)
  .email('Enter a valid email address');

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(200, 'Password is too long')
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/[0-9]/, 'Password must contain a number');

export const latitudeSchema = z.coerce
  .number()
  .min(-90, 'Invalid latitude')
  .max(90, 'Invalid latitude');

export const longitudeSchema = z.coerce
  .number()
  .min(-180, 'Invalid longitude')
  .max(180, 'Invalid longitude');

/** Free-text that ends up rendered. React escapes output; this bounds size. */
const shortText = (max: number) => z.string().trim().max(max);

// --------------------------------------------------------------------------
// Auth
// --------------------------------------------------------------------------

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Enter your full name')
      .max(120, 'Name is too long'),
    email: emailSchema,
    phone: phoneSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password').max(200),
  next: z.string().max(500).optional(),
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z
  .object({
    token: z.string().min(10).max(200),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name').max(120),
  phone: phoneSchema,
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password').max(200),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

// --------------------------------------------------------------------------
// Addresses
// --------------------------------------------------------------------------

export const addressSchema = z.object({
  id: z.string().cuid().optional(),
  label: z.string().trim().min(1, 'Give this address a label').max(40),
  building: z.string().trim().min(1, 'Building name or number is required').max(120),
  apartment: shortText(60).optional().or(z.literal('')),
  street: z.string().trim().min(1, 'Street is required').max(160),
  area: z.string().trim().min(1, 'Area is required').max(120),
  city: z.string().trim().min(1, 'City is required').max(80),
  directions: shortText(400).optional().or(z.literal('')),
  latitude: latitudeSchema,
  longitude: longitudeSchema,
  placeId: shortText(200).optional().or(z.literal('')),
  formatted: shortText(400).optional().or(z.literal('')),
  isDefault: z.coerce.boolean().optional().default(false),
});

export type AddressInput = z.infer<typeof addressSchema>;

// --------------------------------------------------------------------------
// Basket & checkout
// --------------------------------------------------------------------------

export const basketLineSchema = z.object({
  menuItemId: z.string().cuid(),
  variantId: z.string().cuid().nullable().optional(),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(50),
  note: shortText(200).optional().or(z.literal('')),
});

export const placeOrderSchema = z.object({
  addressId: z.string().cuid(),
  paymentMethod: z.enum(['CASH_ON_DELIVERY', 'CARD']),
  customerNote: shortText(500).optional().or(z.literal('')),
  lines: z.array(basketLineSchema).min(1, 'Your basket is empty').max(60),
});

export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;

// --------------------------------------------------------------------------
// Admin — menu
// --------------------------------------------------------------------------

export const menuItemUpdateSchema = z.object({
  id: z.string().cuid(),
  name: z.string().trim().min(1, 'Name is required').max(200),
  nameBn: shortText(200).optional().or(z.literal('')),
  description: shortText(600).optional().or(z.literal('')),
  price: z.coerce
    .number()
    .min(0, 'Price cannot be negative')
    .max(9999, 'Price looks too high'),
  categoryId: z.string().cuid(),
  sectionId: z.string().cuid().nullable().optional(),
  available: z.coerce.boolean(),
  featured: z.coerce.boolean(),
  displayOrder: z.coerce.number().int().min(0).max(9999),
});

export const menuItemCreateSchema = menuItemUpdateSchema
  .omit({ id: true })
  .extend({
    itemNumber: z.coerce
      .number()
      .int()
      .min(1, 'Item number is required')
      .max(9999),
  });

export const availabilityToggleSchema = z.object({
  id: z.string().cuid(),
  available: z.coerce.boolean(),
});

// --------------------------------------------------------------------------
// Admin — orders
// --------------------------------------------------------------------------

export const ORDER_STATUSES = [
  'NEW',
  'CONFIRMED',
  'PREPARING',
  'READY',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
] as const;

export const orderStatusSchema = z.object({
  orderId: z.string().cuid(),
  status: z.enum(ORDER_STATUSES),
  note: shortText(300).optional().or(z.literal('')),
});

export const paymentStatusSchema = z.object({
  orderId: z.string().cuid(),
  paymentStatus: z.enum(['PENDING', 'PAID', 'FAILED', 'REFUNDED']),
});

// --------------------------------------------------------------------------
// Admin — settings
// --------------------------------------------------------------------------

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use 24-hour HH:MM, e.g. 11:00');

export const settingsSchema = z.object({
  name: z.string().trim().min(1, 'Restaurant name is required').max(120),
  address: shortText(300),
  phone: shortText(40),
  email: z.union([emailSchema, z.literal('')]),
  latitude: latitudeSchema,
  longitude: longitudeSchema,
  openingTime: timeSchema,
  closingTime: timeSchema,
  minimumOrder: z.coerce.number().min(0).max(9999),
  deliveryFee: z.coerce.number().min(0).max(999),
  vatEnabled: z.coerce.boolean(),
  vatRate: z.coerce.number().min(0).max(1),
  estimatedDeliveryMins: z.coerce.number().int().min(5).max(240),
  onlineOrderingEnabled: z.coerce.boolean(),
  currency: z.string().trim().min(2).max(5),
});

export type SettingsInput = z.infer<typeof settingsSchema>;

// --------------------------------------------------------------------------
// Helpers
// --------------------------------------------------------------------------

export type FieldErrors = Record<string, string>;

/** Flattens a ZodError into `{ fieldName: firstMessage }` for form rendering. */
export function fieldErrors(error: z.ZodError): FieldErrors {
  const result: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_form';
    if (!result[key]) result[key] = issue.message;
  }
  return result;
}

/** Reads a string field out of a FormData without leaking `File` objects. */
export function formValue(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === 'string' ? value : '';
}

export function formChecked(formData: FormData, key: string): boolean {
  const value = formData.get(key);
  return value === 'on' || value === 'true' || value === '1';
}
