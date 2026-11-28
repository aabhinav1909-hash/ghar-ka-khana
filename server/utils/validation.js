const { z } = require('zod');

const phoneRegex = /^[6-9]\d{9}$/;

function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const passwordUpdateSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

const productSchema = z.object({
  name: z.string().trim().min(2, 'Product name is required').max(120),
  shortDescription: z.string().trim().max(200).optional().default(''),
  description: z.string().trim().min(5, 'Description is required').max(2500),
  price: z.coerce.number().min(0, 'Price must be 0 or greater'),
  unit: z.string().trim().min(1).max(30).optional().default('pack'),
  images: z
    .array(
      z.object({
        url: z.string().min(1),
        publicId: z.string().optional().default(''),
      })
    )
    .optional()
    .default([]),
  category: z.string().trim().min(2, 'Category is required').max(60),
  featured: z.coerce.boolean().optional().default(false),
  isAvailable: z.coerce.boolean().optional().default(true),
  isSoldOut: z.coerce.boolean().optional().default(false),
  orderingEnabled: z.coerce.boolean().optional().default(true),
  preparationTime: z.string().trim().max(80).optional().default('Freshly prepared on order'),
  advanceOrderRequired: z.coerce.boolean().optional().default(false),
  advanceOrderDays: z.coerce.number().int().min(0).max(30).optional().default(0),
  cutoffTime: z
    .string()
    .trim()
    .refine((v) => v === '' || /^\d{2}:\d{2}$/.test(v), 'Cutoff time must be HH:MM')
    .optional()
    .default(''),
  minOrderQty: z.coerce.number().int().min(1).max(100).optional().default(1),
  dailyQuantityLimit: z.coerce.number().int().min(0).max(10000).optional().default(0),
  stock: z.union([z.coerce.number().int().min(0), z.null(), z.literal('')]).optional().transform((v) => (v === '' || v === undefined ? null : v)),
  ingredients: z.string().trim().max(1000).optional().default(''),
  unavailableDates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).optional().default([]),
});

const placeOrderSchema = z.object({
  customerInfo: z.object({
    name: z.string().trim().min(2, 'Please enter your full name').max(100),
    phone: z
      .string()
      .transform(normalizePhone)
      .refine((val) => phoneRegex.test(val), 'Please enter a valid 10-digit mobile number'),
    apartment: z.string().trim().max(120).optional().default(''),
    tower: z.string().trim().max(60).optional().default(''),
    flatNumber: z.string().trim().max(40).optional().default(''),
  }),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.coerce.number().int().min(1).max(100),
      })
    )
    .min(1, 'Your cart is empty'),
  fulfillmentType: z.enum(['delivery', 'pickup']),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Please choose a valid date'),
  timeSlot: z.string().trim().min(2, 'Please select a time slot').max(80),
  specialInstructions: z.string().trim().max(1000).optional().default(''),
  paymentMethod: z.enum([
    'upi_before_delivery',
    'cash_on_delivery',
    'upi_on_receiving',
    'cash_on_pickup',
  ]),
  utrNumber: z.string().trim().max(80).optional().default(''),
  paymentProofUrl: z.string().trim().max(500).optional().default(''),
  idempotencyKey: z.string().trim().max(100).optional(),
});

const orderStatusUpdateSchema = z.object({
  orderStatus: z.enum([
    'Placed',
    'Confirmed',
    'Preparing',
    'Ready',
    'Ready for Pickup',
    'Out for Delivery',
    'Delivered',
    'Picked Up',
    'Completed',
    'Rejected',
    'Cancelled',
  ]),
  note: z.string().trim().max(500).optional().default(''),
  adminNotes: z.string().trim().max(1000).optional(),
});

const paymentStatusUpdateSchema = z.object({
  paymentStatus: z.enum([
    'Unpaid',
    'Awaiting Payment',
    'Payment Verification Pending',
    'Partially Paid',
    'Paid',
    'Refunded',
  ]),
  utrNumber: z.string().trim().max(80).optional(),
  adminNotes: z.string().trim().max(1000).optional(),
});

module.exports = {
  normalizePhone,
  loginSchema,
  passwordUpdateSchema,
  productSchema,
  placeOrderSchema,
  orderStatusUpdateSchema,
  paymentStatusUpdateSchema,
};
