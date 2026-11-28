const express = require('express');
const rateLimit = require('express-rate-limit');
const {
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
} = require('../controllers/orderController');
const { protectAdmin } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();

const publicOrderLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 40,
  message: { message: 'Too many order requests. Please slow down and try again.' },
});

// Public customer endpoints
router.post('/', publicOrderLimiter, placeOrder);
router.post('/earliest-date', checkEarliestDate);
router.post('/upload-proof', publicOrderLimiter, upload.single('proof'), uploadPaymentProof);
router.get('/track', trackOrder);
router.post('/track/:orderId/payment', publicOrderLimiter, submitCustomerPaymentDetails);

// Admin endpoints
router.get('/', protectAdmin, getAllOrders);
router.get('/:id', protectAdmin, getOrderDetails);
router.patch('/:id/status', protectAdmin, updateOrderStatus);
router.patch('/:id/payment', protectAdmin, updatePaymentStatus);
router.patch('/:id/notes', protectAdmin, updateOrderNotes);

module.exports = router;
