const express = require('express');
const { getCustomers, getCustomerDetails } = require('../controllers/customerController');
const { protectAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(protectAdmin);

router.get('/', getCustomers);
router.get('/:id', getCustomerDetails);

module.exports = router;
