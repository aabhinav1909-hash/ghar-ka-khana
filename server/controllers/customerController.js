const Customer = require('../models/Customer');

async function getCustomers(req, res, next) {
  try {
    const { search = '' } = req.query;
    const filter = {};
    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { name: regex },
        { phone: regex },
        { flatNumber: regex },
        { tower: regex },
        { apartment: regex },
      ];
    }

    const customers = await Customer.find(filter).sort({ lastOrderDate: -1, createdAt: -1 });
    res.json({ customers });
  } catch (err) {
    next(err);
  }
}

async function getCustomerDetails(req, res, next) {
  try {
    const customer = await Customer.findById(req.params.id).populate({
      path: 'orders',
      options: { sort: { createdAt: -1 } },
    });

    if (!customer) {
      return res.status(404).json({ message: 'Customer not found.' });
    }

    res.json({ customer });
  } catch (err) {
    next(err);
  }
}

module.exports = { getCustomers, getCustomerDetails };
