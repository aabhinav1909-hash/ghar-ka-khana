const mongoose = require('mongoose');

const businessSettingsSchema = new mongoose.Schema(
  {
    singletonKey: {
      type: String,
      default: 'default',
      unique: true,
    },
    // Business Details
    businessName: {
      type: String,
      default: 'Ghar Ka Khana',
      trim: true,
    },
    logoUrl: {
      type: String,
      default: '',
    },
    tagline: {
      type: String,
      default: 'Warm, wholesome homemade food crafted in small batches for our apartment family.',
      trim: true,
    },
    description: {
      type: String,
      default:
        'Prepared fresh in our home kitchen with pure ingredients, zero preservatives, and a mother’s care. Personally delivered to your flat or ready for quick pickup.',
      trim: true,
    },
    announcement: {
      type: String,
      default: "Today's Special: Freshly baked Choco Walnut Brownies & Homemade Methi Thepla!",
      trim: true,
    },
    phone: {
      type: String,
      default: '9876543210',
      trim: true,
    },
    whatsappNumber: {
      type: String,
      default: '919876543210',
      trim: true,
    },
    address: {
      type: String,
      default: 'Flat A-402, Green Valley Residency',
      trim: true,
    },
    apartmentName: {
      type: String,
      default: 'Green Valley Residency',
      trim: true,
    },
    businessHours: {
      type: String,
      default: 'Mon – Sat: 8:30 AM – 8:30 PM | Sun: Pre-orders only',
      trim: true,
    },

    // Payment Details
    upiId: {
      type: String,
      default: 'gharkakhana@okicici',
      trim: true,
    },
    upiQrUrl: {
      type: String,
      default: '',
    },
    paymentRecipientName: {
      type: String,
      default: 'Sunita Sharma (Ghar Ka Khana)',
      trim: true,
    },
    paymentInstructions: {
      type: String,
      default:
        'Scan the QR or pay via UPI ID. Enter your UTR/transaction reference after paying so we can verify and confirm your order.',
      trim: true,
    },

    // Delivery & Pickup Settings
    deliveryEnabled: {
      type: Boolean,
      default: true,
    },
    pickupEnabled: {
      type: Boolean,
      default: true,
    },
    deliveryCharge: {
      type: Number,
      default: 0,
      min: 0,
    },
    pickupLocation: {
      type: String,
      default: 'Flat A-402, Tower A, Green Valley Residency',
      trim: true,
    },
    pickupInstructions: {
      type: String,
      default: 'Please ring the bell at Flat A-402 or message on WhatsApp 10 minutes before arriving.',
      trim: true,
    },
    allowedApartments: {
      type: [String],
      default: ['Green Valley Residency', 'Palm Meadows Phase 1'],
    },
    allowedTowers: {
      type: [String],
      default: ['Tower A', 'Tower B', 'Tower C', 'Tower D'],
    },
    deliveryTimeSlots: {
      type: [String],
      default: ['12:00 PM - 1:30 PM', '4:30 PM - 6:00 PM', '7:30 PM - 9:00 PM'],
    },
    pickupTimeSlots: {
      type: [String],
      default: ['11:30 AM - 1:00 PM', '4:00 PM - 5:30 PM', '7:00 PM - 8:30 PM'],
    },
    blockedDeliveryDates: {
      type: [String], // YYYY-MM-DD
      default: [],
    },

    // Ordering & Schedule Settings
    acceptingOrders: {
      type: Boolean,
      default: true,
    },
    closureMessage: {
      type: String,
      default: 'We are temporarily closed for new orders. Please check back soon!',
      trim: true,
    },
    minimumOrderAmount: {
      type: Number,
      default: 100,
      min: 0,
    },
    maxOrdersPerDay: {
      type: Number,
      default: 35, // 0 means unlimited
      min: 0,
    },
    defaultCutoffTime: {
      type: String, // HH:mm (24h)
      default: '20:00',
    },
    workingDays: {
      type: [Number], // 0 = Sun ... 6 = Sat
      default: [0, 1, 2, 3, 4, 5, 6],
    },
    holidays: {
      type: [
        {
          date: { type: String, required: true }, // YYYY-MM-DD
          reason: { type: String, default: 'Kitchen Holiday' },
        },
      ],
      default: [],
    },
    advanceOrderPolicyNote: {
      type: String,
      default:
        'Items marked as Advance Order are prepared fresh from scratch and require ordering 1 to 3 days ahead before the daily cutoff time.',
    },
  },
  { timestamps: true }
);

businessSettingsSchema.statics.getOrCreate = async function getOrCreate() {
  let settings = await this.findOne({ singletonKey: 'default' });
  if (!settings) {
    settings = await this.create({ singletonKey: 'default' });
  }
  return settings;
};

module.exports = mongoose.model('BusinessSettings', businessSettingsSchema);
