const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'test_secret_key_for_integration_suite_123456';
process.env.NODE_ENV = 'test';

const app = require('../app');
const Admin = require('../models/Admin');
const BusinessSettings = require('../models/BusinessSettings');
const Product = require('../models/Product');
const { toDateStr, addDaysToDateStr } = require('../utils/dateUtils');

describe('Ghar Ka Khana API Integration Tests', () => {
  let mongod;
  let adminToken;
  let sameDayProduct;
  let advance2DaysProduct;

  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());

    await BusinessSettings.getOrCreate();
    const passwordHash = await Admin.hashPassword('SecretPass123!');
    await Admin.create({
      name: 'Test Owner',
      email: 'mom@gharkakhana.local',
      passwordHash,
      role: 'admin',
      phone: '9876543210',
    });

    sameDayProduct = await Product.create({
      name: 'Fresh Methi Thepla',
      slug: 'fresh-methi-thepla',
      description: 'Soft homemade methi theplas.',
      price: 150,
      unit: 'pack',
      category: 'Snacks & Savories',
      isAvailable: true,
      orderingEnabled: true,
      advanceOrderRequired: false,
      advanceOrderDays: 0,
      dailyQuantityLimit: 10,
    });

    advance2DaysProduct = await Product.create({
      name: 'Celebration Cake',
      slug: 'celebration-cake',
      description: 'Homemade cake requiring 2 days advance notice.',
      price: 500,
      unit: 'cake',
      category: 'Bakery & Brownies',
      isAvailable: true,
      orderingEnabled: true,
      advanceOrderRequired: true,
      advanceOrderDays: 2,
      minOrderQty: 1,
      dailyQuantityLimit: 5,
    });
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('rejects unauthenticated access to admin routes', async () => {
    const res = await request(app).get('/api/dashboard/overview');
    assert.equal(res.status, 401);
  });

  it('logs in admin with valid credentials and returns JWT', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'mom@gharkakhana.local', password: 'SecretPass123!' });
    assert.equal(res.status, 200);
    assert.ok(res.body.token);
    adminToken = res.body.token;
  });

  it('prevents placing advance-order item before earliest required date', async () => {
    const todayStr = toDateStr(new Date());
    const res = await request(app)
      .post('/api/orders')
      .send({
        customerInfo: {
          name: 'Priya Resident',
          phone: '9876501234',
          apartment: 'Green Valley Residency',
          tower: 'Tower A',
          flatNumber: 'A-101',
        },
        items: [{ productId: String(advance2DaysProduct._id), quantity: 1 }],
        fulfillmentType: 'delivery',
        scheduledDate: todayStr,
        timeSlot: '12:00 PM - 1:30 PM',
        paymentMethod: 'cash_on_delivery',
      });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /earliest available date/i);
  });

  it('recalculates prices on backend and creates order + auto-records customer + keeps UPI unverified', async () => {
    const futureDate = addDaysToDateStr(toDateStr(new Date()), 3);
    const res = await request(app)
      .post('/api/orders')
      .send({
        customerInfo: {
          name: 'Priya Resident',
          phone: '9876501234',
          apartment: 'Green Valley Residency',
          tower: 'Tower B',
          flatNumber: 'B-502',
        },
        items: [
          { productId: String(sameDayProduct._id), quantity: 2 },
          { productId: String(advance2DaysProduct._id), quantity: 1 },
        ],
        fulfillmentType: 'delivery',
        scheduledDate: futureDate,
        timeSlot: '4:30 PM - 6:00 PM',
        paymentMethod: 'upi_before_delivery',
        utrNumber: 'UTR123456789',
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.order.totalAmount, 800);
    assert.equal(res.body.order.paymentStatus, 'Payment Verification Pending');
    assert.equal(res.body.order.orderStatus, 'Placed');
    assert.equal(res.body.order.isAdvanceOrder, true);

    const orderId = res.body.order.orderId;

    const trackRes = await request(app).get(
      `/api/orders/track?orderId=${orderId}&phone=9876501234`
    );
    assert.equal(trackRes.status, 200);
    assert.equal(trackRes.body.order.orderId, orderId);

    const statusRes = await request(app)
      .patch(`/api/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ orderStatus: 'Confirmed' });
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.body.order.orderStatus, 'Confirmed');

    const payRes = await request(app)
      .patch(`/api/orders/${orderId}/payment`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ paymentStatus: 'Paid' });
    assert.equal(payRes.status, 200);
    assert.equal(payRes.body.order.paymentStatus, 'Paid');

    const plannerRes = await request(app)
      .get(`/api/dashboard/preparation-planner?date=${futureDate}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(plannerRes.status, 200);
    assert.equal(plannerRes.body.productSummary.length, 2);
    const theplaSummary = plannerRes.body.productSummary.find(
      (p) => p.name === 'Fresh Methi Thepla'
    );
    assert.equal(theplaSummary.totalQuantity, 2);

    const delivRes = await request(app)
      .get(`/api/dashboard/deliveries?date=${futureDate}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delivRes.status, 200);
    assert.equal(delivRes.body.summary.totalDeliveries, 1);

    const custRes = await request(app)
      .get('/api/customers?search=9876501234')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(custRes.status, 200);
    assert.equal(custRes.body.customers.length, 1);
    assert.equal(custRes.body.customers[0].totalSpent, 800);
  });

  it('supports self-pickup orders, overview stats, reports, and product CRUD', async () => {
    const todayStr = toDateStr(new Date());
    const pickupRes = await request(app)
      .post('/api/orders')
      .send({
        customerInfo: {
          name: 'Aman Neighbor',
          phone: '9822334455',
        },
        items: [{ productId: String(sameDayProduct._id), quantity: 3 }],
        fulfillmentType: 'pickup',
        scheduledDate: todayStr,
        timeSlot: '11:30 AM - 1:00 PM',
        paymentMethod: 'cash_on_pickup',
      });
    assert.equal(pickupRes.status, 201);
    assert.equal(pickupRes.body.order.paymentStatus, 'Unpaid');

    const pickupsList = await request(app)
      .get(`/api/dashboard/pickups?date=${todayStr}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(pickupsList.status, 200);
    assert.equal(pickupsList.body.summary.totalPickups, 1);

    const overviewRes = await request(app)
      .get('/api/dashboard/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(overviewRes.status, 200);
    assert.ok(overviewRes.body.stats.todaysPickups >= 1);

    const createProd = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Homemade Rose Barfi',
        description: 'Rich milk fudge infused with rose petals.',
        price: 380,
        unit: '500g box',
        category: 'Sweets & Desserts',
      });
    assert.equal(createProd.status, 201);
    assert.equal(createProd.body.product.name, 'Homemade Rose Barfi');
  });

  it('rejects delivery outside allowed apartment community', async () => {
    const futureDate = addDaysToDateStr(toDateStr(new Date()), 3);
    const res = await request(app)
      .post('/api/orders')
      .send({
        customerInfo: {
          name: 'Outside Person',
          phone: '9876509999',
          apartment: 'Unknown Far Complex',
          tower: 'Tower A',
          flatNumber: '101',
        },
        items: [{ productId: String(sameDayProduct._id), quantity: 1 }],
        fulfillmentType: 'delivery',
        scheduledDate: futureDate,
        timeSlot: '12:00 PM - 1:30 PM',
        paymentMethod: 'cash_on_delivery',
      });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /only available within/i);
  });
});
