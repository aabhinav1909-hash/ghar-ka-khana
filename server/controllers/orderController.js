const Order = require('../models/Order');
const BusinessSettings = require('../models/BusinessSettings');
const {
  placeOrderSchema,
  orderStatusUpdateSchema,
  paymentStatusUpdateSchema,
  normalizePhone,
} = require('../utils/validation');
const { createValidatedOrder } = require('../services/orderService');
const { saveUploadedImage } = require('../middleware/upload');
const { getEarliestAvailableDate } = require('../utils/dateUtils');
const Product = require('../models/Product');

async function placeOrder(req, res, next) {
  try {
    const parsed = placeOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors[0]?.message || 'Invalid order details',
        errors: parsed.error.errors,
      });
    }

    const { order, deduplicated } = await createValidatedOrder(parsed.data);
    res.status(deduplicated ? 200 : 201).json({
      order,
      message: deduplicated
        ? 'Order already received.'
        : 'Order placed successfully! Thank you for supporting our home kitchen.',
    });
  } catch (err) {
    next(err);
  }
}

async function checkEarliestDate(req, res, next) {
  try {
    const { productIds = [], fulfillmentType = 'delivery' } = req.body;
    const settings = await BusinessSettings.getOrCreate();
    const products = productIds.length
      ? await Product.find({ _id: { $in: productIds }, isArchived: false })
      : [];

    const info = getEarliestAvailableDate(products, settings, fulfillmentType, new Date());
    res.json(info);
  } catch (err) {
    next(err);
  }
}

async function uploadPaymentProof(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a payment screenshot.' });
    }
    const result = await saveUploadedImage(req.file, 'ghar-ka-khana/payment-proofs');
    res.json({ url: result.url, publicId: result.publicId });
  } catch (err) {
    next(err);
  }
}

async function trackOrder(req, res, next) {
  try {
    const rawOrderId = String(req.query.orderId || req.params.orderId || '').trim().toUpperCase();
    const rawPhone = normalizePhone(req.query.phone || '');

    if (!rawOrderId || !rawPhone) {
      return res.status(400).json({
        message: 'Please provide both Order ID and Phone Number to track your order.',
      });
    }

    const order = await Order.findOne({
      orderId: rawOrderId,
      'customerInfo.phone': rawPhone,
    });

    if (!order) {
      return res.status(404).json({
        message: 'No matching order found. Please verify your Order ID and mobile number.',
      });
    }

    const settings = await BusinessSettings.getOrCreate();

    res.json({
      order,
      businessContact: {
        businessName: settings.businessName,
        phone: settings.phone,
        whatsappNumber: settings.whatsappNumber,
        pickupLocation: settings.pickupLocation,
        pickupInstructions: settings.pickupInstructions,
        upiId: settings.upiId,
        upiQrUrl: settings.upiQrUrl,
        paymentRecipientName: settings.paymentRecipientName,
        paymentInstructions: settings.paymentInstructions,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function submitCustomerPaymentDetails(req, res, next) {
  try {
    const orderId = String(req.params.orderId || '').trim().toUpperCase();
    const phone = normalizePhone(req.body.phone || '');
    const utrNumber = String(req.body.utrNumber || '').trim();
    const paymentProofUrl = String(req.body.paymentProofUrl || '').trim();

    if (!phone) {
      return res.status(400).json({ message: 'Phone number is required.' });
    }
    if (!utrNumber && !paymentProofUrl) {
      return res.status(400).json({
        message: 'Please provide a UTR/reference number or upload a payment screenshot.',
      });
    }

    const order = await Order.findOne({ orderId, 'customerInfo.phone': phone });
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    if (utrNumber) order.utrNumber = utrNumber;
    if (paymentProofUrl) order.paymentProofUrl = paymentProofUrl;
    if (order.paymentStatus !== 'Paid' && order.paymentStatus !== 'Refunded') {
      // Never auto-mark Paid; require manual admin verification
      order.paymentStatus = 'Payment Verification Pending';
    }

    await order.save();
    res.json({
      order,
      message: 'Payment details submitted! The owner will verify it shortly.',
    });
  } catch (err) {
    next(err);
  }
}

async function getAllOrders(req, res, next) {
  try {
    const {
      search = '',
      orderStatus = '',
      paymentStatus = '',
      fulfillmentType = '',
      scheduledDate = '',
      startDate = '',
      endDate = '',
      page = 1,
      limit = 50,
    } = req.query;

    const filter = {};
    if (orderStatus && orderStatus !== 'All') filter.orderStatus = orderStatus;
    if (paymentStatus && paymentStatus !== 'All') filter.paymentStatus = paymentStatus;
    if (fulfillmentType && fulfillmentType !== 'All') filter.fulfillmentType = fulfillmentType;
    if (scheduledDate) filter.scheduledDate = scheduledDate;
    else if (startDate || endDate) {
      filter.scheduledDate = {};
      if (startDate) filter.scheduledDate.$gte = startDate;
      if (endDate) filter.scheduledDate.$lte = endDate;
    }

    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { orderId: regex },
        { 'customerInfo.name': regex },
        { 'customerInfo.phone': regex },
        { 'customerInfo.flatNumber': regex },
        { 'customerInfo.tower': regex },
      ];
    }

    const pageNum = Math.max(1, Number(page));
    const pageSize = Math.min(200, Math.max(1, Number(limit)));

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * pageSize)
        .limit(pageSize),
      Order.countDocuments(filter),
    ]);

    res.json({
      orders,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (err) {
    next(err);
  }
}

async function getOrderDetails(req, res, next) {
  try {
    const { id } = req.params;
    const query = id.startsWith('GKK-') ? { orderId: id } : { _id: id };
    const order = await Order.findOne(query).populate('customer');
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }
    res.json({ order });
  } catch (err) {
    next(err);
  }
}

async function updateOrderStatus(req, res, next) {
  try {
    const { id } = req.params;
    const parsed = orderStatusUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors[0]?.message || 'Invalid status update',
      });
    }

    const query = id.startsWith('GKK-') ? { orderId: id } : { _id: id };
    const order = await Order.findOne(query);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    const { orderStatus, note, adminNotes } = parsed.data;
    order.orderStatus = orderStatus;
    if (adminNotes !== undefined) {
      order.adminNotes = adminNotes;
    }
    order.statusHistory.push({
      status: orderStatus,
      timestamp: new Date(),
      note: note || `Status updated to ${orderStatus}`,
    });

    await order.save();
    res.json({ order, message: `Order marked as ${orderStatus}.` });
  } catch (err) {
    next(err);
  }
}

async function updatePaymentStatus(req, res, next) {
  try {
    const { id } = req.params;
    const parsed = paymentStatusUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors[0]?.message || 'Invalid payment status update',
      });
    }

    const query = id.startsWith('GKK-') ? { orderId: id } : { _id: id };
    const order = await Order.findOne(query);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    const { paymentStatus, utrNumber, adminNotes } = parsed.data;
    order.paymentStatus = paymentStatus;
    if (utrNumber !== undefined) order.utrNumber = utrNumber;
    if (adminNotes !== undefined) order.adminNotes = adminNotes;
    if (paymentStatus === 'Paid' && !order.paymentVerifiedAt) {
      order.paymentVerifiedAt = new Date();
    }

    await order.save();
    res.json({ order, message: `Payment status updated to ${paymentStatus}.` });
  } catch (err) {
    next(err);
  }
}

async function updateOrderNotes(req, res, next) {
  try {
    const { id } = req.params;
    const query = id.startsWith('GKK-') ? { orderId: id } : { _id: id };
    const order = await Order.findOneAndUpdate(
      query,
      { adminNotes: String(req.body.adminNotes || '').slice(0, 1000) },
      { new: true }
    );
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    res.json({ order, message: 'Internal notes saved.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  placeOrder,
  checkEarliestDate,
  uploadPaymentProof,
  trackOrder,
  submitCustomerPaymentDetails,
  getAllOrders,
  getOrderDetails,
  updateOrderStatus,
  updatePaymentStatus,
  updateOrderNotes,
};
