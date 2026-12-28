import { z } from "zod";

/** Digits with an optional +, tolerating spaces and dashes — covers Egyptian mobiles, landlines and foreign numbers. */
export const phoneSchema = z
  .string()
  .trim()
  .max(32)
  .regex(/^\+?[\d\s-]{8,20}$/, "Enter a valid phone number, e.g. 01012345678");

export const addressSchema = z.object({
  label: z.string().max(100).optional(),
  recipientName: z.string().min(1, "Recipient name is required").max(191),
  phone: phoneSchema,
  governorate: z.string().min(1, "Governorate is required").max(100),
  city: z.string().max(100).optional(),
  area: z.string().max(100).optional(),
  street: z.string().min(1, "Street is required").max(255),
  building: z.string().max(50).optional(),
  floor: z.string().max(20).optional(),
  apartment: z.string().max(20).optional(),
  landmark: z.string().max(255).optional(),
  isDefault: z.boolean().default(false),
});
export type AddressInput = z.infer<typeof addressSchema>;
