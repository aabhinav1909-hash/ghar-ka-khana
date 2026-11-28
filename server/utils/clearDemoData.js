require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/db');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const Order = require('../models/Order');
const Admin = require('../models/Admin');
const BusinessSettings = require('../models/BusinessSettings');

async function clearDemoData() {
  await connectDB();

  const [delOrders, delCustomers, delProducts] = await Promise.all([
    Order.deleteMany({}),
    Customer.deleteMany({}),
    Product.deleteMany({}),
  ]);

  // Reset BusinessSettings announcement to clean neutral state if it still holds the demo text
  const settings = await BusinessSettings.findOne({ singletonKey: 'default' });
  if (
    settings &&
    settings.announcement ===
      "Today's Special: Freshly baked Choco Walnut Brownies & Homemade Methi Thepla!"
  ) {
    settings.announcement = '';
    await settings.save();
  }

  const adminCount = await Admin.countDocuments();

  console.log(`[Clean] Removed ${delOrders.deletedCount} orders`);
  console.log(`[Clean] Removed ${delCustomers.deletedCount} customers`);
  console.log(`[Clean] Removed ${delProducts.deletedCount} products`);
  console.log(`[Clean] Preserved ${adminCount} admin account(s) and BusinessSettings`);

  await disconnectDB();
}

clearDemoData().catch((err) => {
  console.error('[Clean] Failed:', err);
  process.exit(1);
});
