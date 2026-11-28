const mongoose = require('mongoose');

const ORDER_STATUSES = [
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
];

const PAYMENT_METHODS = [
  'upi_before_delivery',
  'cash_on_delivery',
  'upi_on_receiving',
  'cash_on_pickup',
];

const PAYMENT_STATUSES = [
  'Unpaid',
  'Awaiting Payment',
  'Payment Verification Pending',
  'Partially Paid',
  'Paid',
  'Refunded',
];

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    unit: { type: String, default: 'pack' },
    image: { type: String, default: '' },
    advanceOrderRequired: { type: Boolean, default: false },
    advanceOrderDays: { type: Number, default: 0 },
    subtotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
      index: true,
    },
    customerInfo: {
      name: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true, index: true },
      apartment: { type: String, trim: true, default: '' },
      tower: { type: String, trim: true, default: '' },
      flatNumber: { type: String, trim: true, default: '' },
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: [(v) => v.length > 0, 'Order must contain at least one item'],
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    deliveryCharge: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    fulfillmentType: {
      type: String,
      enum: ['delivery', 'pickup'],
      required: true,
      index: true,
    },
    scheduledDate: {
      type: String, // YYYY-MM-DD
      required: true,
      index: true,
    },
    timeSlot: {
      type: String,
      required: true,
      trim: true,
    },
    specialInstructions: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    adminNotes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      required: true,
      default: 'Unpaid',
      index: true,
    },
    utrNumber: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    paymentProofUrl: {
      type: String,
      trim: true,
      default: '',
    },
    paymentVerifiedAt: {
      type: Date,
      default: null,
    },
    orderStatus: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'Placed',
      index: true,
    },
    statusHistory: [
      {
        status: { type: String, required: true },
        timestamp: { type: Date, default: Date.now },
        note: { type: String, default: '' },
      },
    ],
    isAdvanceOrder: {
      type: Boolean,
      default: false,
    },
    maxAdvanceDaysSnapshot: {
      type: Number,
      default: 0,
    },
    idempotencyKey: {
      type: String,
      sparse: true,
      unique: true,
    },
  },
  { timestamps: true }
);

orderSchema.statics.ORDER_STATUSES = ORDER_STATUSES;
orderSchema.statics.PAYMENT_METHODS = PAYMENT_METHODS;
orderSchema.statics.PAYMENT_STATUSES = PAYMENT_STATUSES;

module.exports = mongoose.model('Order', orderSchema);
