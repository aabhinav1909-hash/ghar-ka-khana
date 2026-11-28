const express = require('express');
const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  updateProductAvailability,
  archiveProduct,
  uploadProductImages,
} = require('../controllers/productController');
const { protectAdmin } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();

// Public
router.get('/', getProducts);
router.get('/:id', getProductById);

// Admin only
router.post('/upload', protectAdmin, upload.array('images', 5), uploadProductImages);
router.post('/', protectAdmin, createProduct);
router.put('/:id', protectAdmin, updateProduct);
router.patch('/:id/availability', protectAdmin, updateProductAvailability);
router.delete('/:id', protectAdmin, archiveProduct);

module.exports = router;
