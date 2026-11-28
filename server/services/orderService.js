const crypto = require('crypto');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const BusinessSettings = require('../models/BusinessSettings');
const {
  toDateStr,
  parseDateStr,
  isDateClosedForBusiness,
  getEarliestAvailableDate,
} = require('../utils/dateUtils');

const ACTIVE_ORDER_STATUSES = [
  'Placed',
  'Confirmed',
  'Preparing',
  'Ready',
  'Ready for Pickup',
  'Out for Delivery',
  'Delivered',
  'Picked Up',
  'Completed',
];

function generateOrderId(dateStr) {
  const compact = dateStr.replace(/-/g, '').slice(2); // YYMMDD
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `GKK-${compact}-${suffix}`;
}

async function createValidatedOrder(payload) {
  const {
    customerInfo,
    items,
    fulfillmentType,
    scheduledDate,
    timeSlot,
    specialInstructions,
    paymentMethod,
    utrNumber,
    paymentProofUrl,
    idempotencyKey,
  } = payload;

  if (idempotencyKey) {
    const existing = await Order.findOne({ idempotencyKey });
    if (existing) {
      return { order: existing, deduplicated: true };
    }
  }

  const settings = await BusinessSettings.getOrCreate();

  if (!settings.acceptingOrders) {
    const err = new Error(
      settings.closureMessage || 'We are currently not accepting new orders.'
    );
    err.statusCode = 400;
    throw err;
  }

  if (fulfillmentType === 'delivery' && !settings.deliveryEnabled) {
    const err = new Error('Home delivery is currently disabled. Please choose Self Pickup.');
    err.statusCode = 400;
    throw err;
  }

  if (fulfillmentType === 'pickup' && !settings.pickupEnabled) {
    const err = new Error('Self pickup is currently disabled. Please choose Home Delivery.');
    err.statusCode = 400;
    throw err;
  }

  // Validate delivery address fields against admin-configured community & towers
  if (fulfillmentType === 'delivery') {
    if (!customerInfo.tower || !customerInfo.flatNumber) {
      const err = new Error(
        'Tower/Block and Flat Number are required for home delivery.'
      );
      err.statusCode = 400;
      throw err;
    }

    if (
      Array.isArray(settings.allowedApartments) &&
      settings.allowedApartments.length > 0
    ) {
      const apt = customerInfo.apartment || settings.apartmentName;
      const matchesApt = settings.allowedApartments.some(
        (a) => a.toLowerCase() === String(apt).trim().toLowerCase()
      );
      if (!matchesApt) {
        const err = new Error(
          `Home delivery is only available within: ${settings.allowedApartments.join(', ')}.`
        );
        err.statusCode = 400;
        throw err;
      }
      customerInfo.apartment = apt;
    } else if (!customerInfo.apartment) {
      customerInfo.apartment = settings.apartmentName || '';
    }

    if (
      Array.isArray(settings.allowedTowers) &&
      settings.allowedTowers.length > 0
    ) {
      const matchesTower = settings.allowedTowers.some(
        (t) => t.toLowerCase() === customerInfo.tower.trim().toLowerCase()
      );
      if (!matchesTower) {
        const err = new Error(
          `Please select a valid Tower/Block: ${settings.allowedTowers.join(', ')}.`
        );
        err.statusCode = 400;
        throw err;
      }
    }
  } else {
    if (!customerInfo.apartment) {
      customerInfo.apartment = settings.apartmentName || '';
    }
  }

  // Validate time slot
  const validSlots =
    fulfillmentType === 'delivery'
      ? settings.deliveryTimeSlots
      : settings.pickupTimeSlots;
  if (Array.isArray(validSlots) && validSlots.length > 0 && !validSlots.includes(timeSlot)) {
    const err = new Error('Selected time slot is no longer available.');
    err.statusCode = 400;
    throw err;
  }

  // Validate payment method consistency
  if (fulfillmentType === 'delivery' && paymentMethod === 'cash_on_pickup') {
    const err = new Error('Cash on Pickup is only valid for Self Pickup orders.');
    err.statusCode = 400;
    throw err;
  }
  if (fulfillmentType === 'pickup' && paymentMethod === 'cash_on_delivery') {
    const err = new Error('Cash on Delivery is only valid for Home Delivery orders.');
    err.statusCode = 400;
    throw err;
  }

  // Validate scheduled date format and not in the past
  const parsedDate = parseDateStr(scheduledDate);
  if (!parsedDate) {
    const err = new Error('Invalid delivery/pickup date.');
    err.statusCode = 400;
    throw err;
  }
  const todayStr = toDateStr(new Date());
  if (scheduledDate < todayStr) {
    const err = new Error('Selected date cannot be in the past.');
    err.statusCode = 400;
    throw err;
  }

  const businessDateCheck = isDateClosedForBusiness(
    scheduledDate,
    settings,
    fulfillmentType
  );
  if (businessDateCheck.closed) {
    const err = new Error(businessDateCheck.reason);
    err.statusCode = 400;
    throw err;
  }

  // Check maxOrdersPerDay
  if (settings.maxOrdersPerDay > 0) {
    const existingCount = await Order.countDocuments({
      scheduledDate,
      orderStatus: { $in: ACTIVE_ORDER_STATUSES },
    });
    if (existingCount >= settings.maxOrdersPerDay) {
      const err = new Error(
        `We have reached our maximum order capacity (${settings.maxOrdersPerDay}) for ${scheduledDate}. Please choose another date.`
      );
      err.statusCode = 400;
      throw err;
    }
  }

  // Aggregate quantities per productId in case duplicates were passed
  const qtyByProductId = new Map();
  for (const item of items) {
    qtyByProductId.set(
      item.productId,
      (qtyByProductId.get(item.productId) || 0) + Number(item.quantity)
    );
  }

  const productIds = Array.from(qtyByProductId.keys());
  const dbProducts = await Product.find({
    _id: { $in: productIds },
    isArchived: false,
  });

  if (dbProducts.length !== productIds.length) {
    const err = new Error('One or more products in your cart are no longer available.');
    err.statusCode = 400;
    throw err;
  }

  const productMap = new Map(dbProducts.map((p) => [String(p._id), p]));

  // Validate individual product availability, minQty, stock, unavailableDates, dailyQuantityLimit
  const existingOrdersForDate = await Order.find({
    scheduledDate,
    orderStatus: { $in: ACTIVE_ORDER_STATUSES },
    'items.product': { $in: productIds },
  }).select('items');

  const orderedQtyForDate = new Map();
  for (const ord of existingOrdersForDate) {
    for (const it of ord.items) {
      const pid = String(it.product);
      orderedQtyForDate.set(pid, (orderedQtyForDate.get(pid) || 0) + it.quantity);
    }
  }

  const orderItems = [];
  let subtotal = 0;
  let isAdvanceOrder = false;
  let maxAdvanceDaysSnapshot = 0;

  for (const [pid, quantity] of qtyByProductId.entries()) {
    const product = productMap.get(pid);

    if (!product.isAvailable || !product.orderingEnabled || product.isSoldOut) {
      const err = new Error(`${product.name} is currently unavailable or sold out.`);
      err.statusCode = 400;
      throw err;
    }

    if (quantity < (product.minOrderQty || 1)) {
      const err = new Error(
        `${product.name} requires a minimum order quantity of ${product.minOrderQty}.`
      );
      err.statusCode = 400;
      throw err;
    }

    if (product.stock !== null && product.stock !== undefined && quantity > product.stock) {
      const err = new Error(
        `Only ${product.stock} ${product.unit}(s) of ${product.name} left in stock.`
      );
      err.statusCode = 400;
      throw err;
    }

    if (
      Array.isArray(product.unavailableDates) &&
      product.unavailableDates.includes(scheduledDate)
    ) {
      const err = new Error(
        `${product.name} is unavailable on ${scheduledDate}. Please choose another date.`
      );
      err.statusCode = 400;
      throw err;
    }

    if (product.dailyQuantityLimit > 0) {
      const alreadyOrdered = orderedQtyForDate.get(pid) || 0;
      if (alreadyOrdered + quantity > product.dailyQuantityLimit) {
        const remaining = Math.max(0, product.dailyQuantityLimit - alreadyOrdered);
        const err = new Error(
          `Daily limit reached for ${product.name} on ${scheduledDate}. Remaining capacity: ${remaining}.`
        );
        err.statusCode = 400;
        throw err;
      }
    }

    if (product.advanceOrderRequired) {
      isAdvanceOrder = true;
      maxAdvanceDaysSnapshot = Math.max(
        maxAdvanceDaysSnapshot,
        product.advanceOrderDays || 1
      );
    }

    const lineSubtotal = Number((product.price * quantity).toFixed(2));
    subtotal += lineSubtotal;

    orderItems.push({
      product: product._id,
      name: product.name,
      price: product.price,
      quantity,
      unit: product.unit || 'pack',
      image: product.images?.[0]?.url || '',
      advanceOrderRequired: Boolean(product.advanceOrderRequired),
      advanceOrderDays: product.advanceOrderDays || 0,
      subtotal: lineSubtotal,
    });
  }

  subtotal = Number(subtotal.toFixed(2));

  // Enforce Advance Order earliest date rule across all cart products
  const { earliestDate, maxAdvanceDays } = getEarliestAvailableDate(
    dbProducts,
    settings,
    fulfillmentType,
    new Date()
  );
  if (scheduledDate < earliestDate) {
    const err = new Error(
      `Based on preparation notice (${maxAdvanceDays} day(s) advance), the earliest available date for this order is ${earliestDate}.`
    );
    err.statusCode = 400;
    throw err;
  }

  // Enforce minimum order amount
  if (settings.minimumOrderAmount > 0 && subtotal < settings.minimumOrderAmount) {
    const err = new Error(
      `Minimum order amount is ₹${settings.minimumOrderAmount}. Your subtotal is ₹${subtotal}.`
    );
    err.statusCode = 400;
    throw err;
  }

  const deliveryCharge =
    fulfillmentType === 'delivery' ? Number(settings.deliveryCharge || 0) : 0;
  const totalAmount = Number((subtotal + deliveryCharge).toFixed(2));

  // Determine initial paymentStatus (NEVER auto-verify payment proof/UTR)
  let paymentStatus = 'Unpaid';
  if (paymentMethod === 'upi_before_delivery') {
    paymentStatus =
      utrNumber || paymentProofUrl ? 'Payment Verification Pending' : 'Awaiting Payment';
  } else if (paymentMethod === 'upi_on_receiving') {
    paymentStatus = 'Awaiting Payment';
  }

  // Upsert customer automatically (no account creation needed)
  let customer = await Customer.findOne({ phone: customerInfo.phone });
  if (!customer) {
    customer = await Customer.create({
      name: customerInfo.name,
      phone: customerInfo.phone,
      apartment: customerInfo.apartment || '',
      tower: customerInfo.tower || '',
      flatNumber: customerInfo.flatNumber || '',
      address: [customerInfo.flatNumber, customerInfo.tower, customerInfo.apartment]
        .filter(Boolean)
        .join(', '),
    });
  } else {
    customer.name = customerInfo.name;
    if (customerInfo.apartment) customer.apartment = customerInfo.apartment;
    if (customerInfo.tower) customer.tower = customerInfo.tower;
    if (customerInfo.flatNumber) customer.flatNumber = customerInfo.flatNumber;
    customer.address = [customer.flatNumber, customer.tower, customer.apartment]
      .filter(Boolean)
      .join(', ');
  }

  // Generate unique orderId
  let orderId = generateOrderId(todayStr);
  while (await Order.exists({ orderId })) {
    orderId = generateOrderId(todayStr);
  }

  const order = await Order.create({
    orderId,
    customer: customer._id,
    customerInfo: {
      name: customerInfo.name,
      phone: customerInfo.phone,
      apartment: customerInfo.apartment || '',
      tower: customerInfo.tower || '',
      flatNumber: customerInfo.flatNumber || '',
    },
    items: orderItems,
    subtotal,
    deliveryCharge,
    totalAmount,
    fulfillmentType,
    scheduledDate,
    timeSlot,
    specialInstructions: specialInstructions || '',
    paymentMethod,
    paymentStatus,
    utrNumber: utrNumber || '',
    paymentProofUrl: paymentProofUrl || '',
    orderStatus: 'Placed',
    statusHistory: [
      {
        status: 'Placed',
        timestamp: new Date(),
        note: 'Order placed by customer',
      },
    ],
    isAdvanceOrder,
    maxAdvanceDaysSnapshot,
    ...(idempotencyKey ? { idempotencyKey } : {}),
  });

  // Link order to customer & update metrics
  customer.orders.push(order._id);
  customer.totalOrders += 1;
  customer.totalSpent = Number((customer.totalSpent + totalAmount).toFixed(2));
  customer.lastOrderDate = new Date();
  await customer.save();

  // Decrement stock if tracked and boost popularityScore
  await Promise.all(
    orderItems.map(async (it) => {
      const prod = productMap.get(String(it.product));
      const update = { $inc: { popularityScore: it.quantity } };
      if (prod.stock !== null && prod.stock !== undefined) {
        update.$inc.stock = -it.quantity;
      }
      await Product.updateOne({ _id: prod._id }, update);
    })
  );

  return { order, deduplicated: false };
}

module.exports = { createValidatedOrder, ACTIVE_ORDER_STATUSES };
