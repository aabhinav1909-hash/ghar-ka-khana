const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    shortDescription: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2500,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    unit: {
      type: String,
      trim: true,
      default: 'pack',
    },
    images: {
      type: [
        {
          url: { type: String, required: true },
          publicId: { type: String, default: '' },
        },
      ],
      default: [],
    },
    category: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    featured: {
      type: Boolean,
      default: false,
      index: true,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    isSoldOut: {
      type: Boolean,
      default: false,
    },
    orderingEnabled: {
      type: Boolean,
      default: true,
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    preparationTime: {
      type: String,
      trim: true,
      default: 'Freshly prepared on order',
    },
    advanceOrderRequired: {
      type: Boolean,
      default: false,
    },
    advanceOrderDays: {
      type: Number,
      default: 0,
      min: 0,
      max: 30,
    },
    cutoffTime: {
      type: String,
      trim: true,
      default: '',
    },
    minOrderQty: {
      type: Number,
      default: 1,
      min: 1,
    },
    dailyQuantityLimit: {
      type: Number,
      default: 0, // 0 means unlimited
      min: 0,
    },
    stock: {
      type: Number,
      default: null,
      min: 0,
    },
    ingredients: {
      type: String,
      trim: true,
      default: '',
    },
    unavailableDates: {
      type: [String], // YYYY-MM-DD
      default: [],
    },
    popularityScore: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Product', productSchema);
