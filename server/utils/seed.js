require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/db');
const Admin = require('../models/Admin');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const Order = require('../models/Order');
const BusinessSettings = require('../models/BusinessSettings');
const { toDateStr, addDaysToDateStr } = require('./dateUtils');

const SAMPLE_PRODUCTS = [
  {
    name: 'Homemade Choco Walnut Brownies',
    slug: 'homemade-choco-walnut-brownies',
    shortDescription: 'Fudgy dark chocolate brownies loaded with roasted walnuts (Box of 6).',
    description:
      'Baked fresh in small batches using pure Amul butter, Belgian dark chocolate, and crunchy roasted walnuts. Zero preservatives or artificial flavors.',
    price: 320,
    unit: 'box of 6',
    category: 'Bakery & Brownies',
    featured: true,
    isAvailable: true,
    isSoldOut: false,
    orderingEnabled: true,
    preparationTime: '1 day advance baking',
    advanceOrderRequired: true,
    advanceOrderDays: 1,
    minOrderQty: 1,
    dailyQuantityLimit: 15,
    ingredients: 'Dark chocolate, pure butter, whole wheat & refined flour, toasted walnuts, cocoa, brown sugar.',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=900&q=80',
        publicId: '',
      },
    ],
    popularityScore: 42,
  },
  {
    name: 'Methi Thepla (Pack of 10)',
    slug: 'methi-thepla-pack-of-10',
    shortDescription: 'Soft, travel-friendly Gujarati whole wheat & fresh fenugreek flatbreads.',
    description:
      'Hand-rolled with fresh methi leaves, turmeric, sesame seeds, and cold-pressed oil. Stays soft for days — ideal for breakfast, tiffins, or evening chai.',
    price: 160,
    unit: 'pack of 10',
    category: 'Snacks & Savories',
    featured: true,
    isAvailable: true,
    isSoldOut: false,
    orderingEnabled: true,
    preparationTime: '2 hours',
    advanceOrderRequired: false,
    advanceOrderDays: 0,
    minOrderQty: 1,
    dailyQuantityLimit: 25,
    ingredients: 'Whole wheat flour, fresh fenugreek leaves, curd, sesame seeds, spices, groundnut oil.',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1626132647523-66f5bf380027?auto=format&fit=crop&w=900&q=80',
        publicId: '',
      },
    ],
    popularityScore: 55,
  },
  {
    name: 'Besan Ladoo (Pure Ghee)',
    slug: 'besan-ladoo-pure-ghee',
    shortDescription: 'Slow-roasted gram flour ladoos made with A2 cow ghee & cardamom (500g).',
    description:
      'Coarse besan slow-roasted on a low flame until nutty and golden, blended with pure cow ghee, crushed green cardamom, and roasted cashews.',
    price: 420,
    unit: '500g box',
    category: 'Sweets & Desserts',
    featured: true,
    isAvailable: true,
    isSoldOut: false,
    orderingEnabled: true,
    preparationTime: '1 day advance',
    advanceOrderRequired: true,
    advanceOrderDays: 1,
    minOrderQty: 1,
    dailyQuantityLimit: 12,
    ingredients: 'Coarse besan, pure cow ghee, powdered sugar, green cardamom, cashews.',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1666190092159-3171cf0fbb12?auto=format&fit=crop&w=900&q=80',
        publicId: '',
      },
    ],
    popularityScore: 36,
  },
  {
    name: 'Eggless Vanilla Berry Cupcakes',
    slug: 'eggless-vanilla-berry-cupcakes',
    shortDescription: 'Soft sponge cupcakes topped with homemade strawberry cream (Box of 6).',
    description:
      'Light, fluffy eggless vanilla cupcakes crowned with whipped mascarpone and real strawberry compote. Made to order for apartment birthdays and tea parties.',
    price: 360,
    unit: 'box of 6',
    category: 'Bakery & Brownies',
    featured: false,
    isAvailable: true,
    isSoldOut: false,
    orderingEnabled: true,
    preparationTime: '2 days advance',
    advanceOrderRequired: true,
    advanceOrderDays: 2,
    minOrderQty: 1,
    dailyQuantityLimit: 10,
    ingredients: 'Flour, condensed milk, butter, Madagascar vanilla, fresh strawberry compote, cream.',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1587668178277-295251f900ce?auto=format&fit=crop&w=900&q=80',
        publicId: '',
      },
    ],
    popularityScore: 28,
  },
  {
    name: 'Ghar Ka Rajma Chawal Bowl',
    slug: 'ghar-ka-rajma-chawal-bowl',
    shortDescription: 'Slow-simmered Punjabi rajma served with fragrant jeera basmati rice.',
    description:
      'Comforting home-style Punjabi rajma cooked slowly with caramelized onions, tomatoes, and freshly ground spices, paired with jeera basmati rice and pickled onions.',
    price: 180,
    unit: 'meal box',
    category: 'Tiffins & Meals',
    featured: true,
    isAvailable: true,
    isSoldOut: false,
    orderingEnabled: true,
    preparationTime: 'Same day (before slot)',
    advanceOrderRequired: false,
    advanceOrderDays: 0,
    minOrderQty: 1,
    dailyQuantityLimit: 20,
    ingredients: 'Red kidney beans, basmati rice, tomatoes, ginger-garlic, cumin, homemade garam masala.',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=900&q=80',
        publicId: '',
      },
    ],
    popularityScore: 48,
  },
  {
    name: 'Crispy Baked Namak Para & Mathri',
    slug: 'crispy-baked-namak-para-mathri',
    shortDescription: 'Crunchy ajwain-flavored tea-time snack jar (350g).',
    description:
      'Crisp, flaky homemade mathri and namak para seasoned with carom seeds and black pepper. Perfect companion for evening chai.',
    price: 150,
    unit: '350g jar',
    category: 'Snacks & Savories',
    featured: false,
    isAvailable: true,
    isSoldOut: false,
    orderingEnabled: true,
    preparationTime: '2 hours',
    advanceOrderRequired: false,
    advanceOrderDays: 0,
    minOrderQty: 1,
    dailyQuantityLimit: 20,
    ingredients: 'Flour, semolina, ajwain, crushed black pepper, pure ghee, rock salt.',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=80',
        publicId: '',
      },
    ],
    popularityScore: 22,
  },
  {
    name: 'Celebration Dry Fruit & Date Cake',
    slug: 'celebration-dry-fruit-date-cake',
    shortDescription: 'Rich eggless whole-wheat date & almond loaf cake (600g).',
    description:
      'Wholesome celebration cake naturally sweetened with dates, jaggery, and loaded with soaked almonds, cashews, and pistachios.',
    price: 550,
    unit: '600g loaf',
    category: 'Bakery & Brownies',
    featured: false,
    isAvailable: true,
    isSoldOut: false,
    orderingEnabled: true,
    preparationTime: '2 days advance',
    advanceOrderRequired: true,
    advanceOrderDays: 2,
    minOrderQty: 1,
    dailyQuantityLimit: 6,
    ingredients: 'Whole wheat flour, Medjool dates, jaggery, almonds, cashews, milk, butter.',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=80',
        publicId: '',
      },
    ],
    popularityScore: 19,
  },
  {
    name: 'Grandma Mango Hing Pickle',
    slug: 'grandma-mango-hing-pickle',
    shortDescription: 'Sun-matured raw mango pickle in cold-pressed mustard oil (400g glass jar).',
    description:
      'Traditional homemade raw mango achar cured in sunlight with roasted fenugreek, fennel, nigella seeds, and aromatic hing.',
    price: 260,
    unit: '400g jar',
    category: 'Pickles & Chutneys',
    featured: false,
    isAvailable: true,
    isSoldOut: false,
    orderingEnabled: true,
    preparationTime: 'Ready in jars',
    advanceOrderRequired: false,
    advanceOrderDays: 0,
    minOrderQty: 1,
    dailyQuantityLimit: 15,
    ingredients: 'Raw Totapuri mango, mustard oil, saunf, methi dana, kalonji, Kashmiri chilli, hing.',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=900&q=80',
        publicId: '',
      },
    ],
    popularityScore: 30,
  },
];

async function seedDatabase() {
  // 1. Admin
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@gharkakhana.local').toLowerCase();
  let admin = await Admin.findOne({ email: adminEmail });
  if (!admin) {
    const passwordHash = await Admin.hashPassword(
      process.env.ADMIN_PASSWORD || 'ChangeMe123!'
    );
    admin = await Admin.create({
      name: process.env.ADMIN_NAME || 'Sunita Sharma',
      email: adminEmail,
      passwordHash,
      role: 'admin',
      phone: process.env.ADMIN_PHONE || '9876543210',
    });
    console.log(`[Seed] Created admin: ${adminEmail}`);
  }

  // 2. Settings
  await BusinessSettings.getOrCreate();

  // 3. Products
  let products = await Product.find();
  if (products.length === 0) {
    products = await Product.insertMany(SAMPLE_PRODUCTS);
    console.log(`[Seed] Inserted ${products.length} products`);
  }

  // 4. Sample Customers & Orders (only if no orders exist)
  const orderCount = await Order.countDocuments();
  if (orderCount === 0 && products.length >= 5) {
    const todayStr = toDateStr(new Date());
    const tomorrowStr = addDaysToDateStr(todayStr, 1);
    const dayAfterStr = addDaysToDateStr(todayStr, 2);
    const yesterdayStr = addDaysToDateStr(todayStr, -1);

    const custData = [
      {
        name: 'Priya Nair',
        phone: '9820112233',
        apartment: 'Green Valley Residency',
        tower: 'Tower B',
        flatNumber: 'B-704',
        address: 'B-704, Tower B, Green Valley Residency',
      },
      {
        name: 'Rahul Verma',
        phone: '9811223344',
        apartment: 'Green Valley Residency',
        tower: 'Tower A',
        flatNumber: 'A-203',
        address: 'A-203, Tower A, Green Valley Residency',
      },
      {
        name: 'Ananya Kulkarni',
        phone: '9898765432',
        apartment: 'Green Valley Residency',
        tower: 'Tower C',
        flatNumber: 'C-1102',
        address: 'C-1102, Tower C, Green Valley Residency',
      },
      {
        name: 'Vikram Mehta',
        phone: '9765432109',
        apartment: 'Palm Meadows Phase 1',
        tower: 'Tower D',
        flatNumber: 'D-301',
        address: 'D-301, Tower D, Palm Meadows Phase 1',
      },
    ];

    const customers = await Customer.insertMany(custData);
    const [brownie, thepla, ladoo, cupcake, rajma] = products;

    const sampleOrders = [
      {
        orderId: `GKK-${todayStr.replace(/-/g, '').slice(2)}-A101`,
        customer: customers[0]._id,
        customerInfo: { ...custData[0] },
        items: [
          {
            product: thepla._id,
            name: thepla.name,
            price: thepla.price,
            quantity: 2,
            unit: thepla.unit,
            image: thepla.images[0].url,
            advanceOrderRequired: false,
            advanceOrderDays: 0,
            subtotal: thepla.price * 2,
          },
          {
            product: rajma._id,
            name: rajma.name,
            price: rajma.price,
            quantity: 2,
            unit: rajma.unit,
            image: rajma.images[0].url,
            advanceOrderRequired: false,
            advanceOrderDays: 0,
            subtotal: rajma.price * 2,
          },
        ],
        subtotal: thepla.price * 2 + rajma.price * 2,
        deliveryCharge: 0,
        totalAmount: thepla.price * 2 + rajma.price * 2,
        fulfillmentType: 'delivery',
        scheduledDate: todayStr,
        timeSlot: '12:00 PM - 1:30 PM',
        specialInstructions: 'Less spicy rajma please, kids are eating.',
        paymentMethod: 'upi_before_delivery',
        paymentStatus: 'Paid',
        utrNumber: 'UTR4291048821',
        paymentVerifiedAt: new Date(),
        orderStatus: 'Confirmed',
        isAdvanceOrder: false,
        maxAdvanceDaysSnapshot: 0,
      },
      {
        orderId: `GKK-${todayStr.replace(/-/g, '').slice(2)}-B202`,
        customer: customers[1]._id,
        customerInfo: { ...custData[1] },
        items: [
          {
            product: brownie._id,
            name: brownie.name,
            price: brownie.price,
            quantity: 1,
            unit: brownie.unit,
            image: brownie.images[0].url,
            advanceOrderRequired: true,
            advanceOrderDays: 1,
            subtotal: brownie.price,
          },
        ],
        subtotal: brownie.price,
        deliveryCharge: 0,
        totalAmount: brownie.price,
        fulfillmentType: 'delivery',
        scheduledDate: todayStr,
        timeSlot: '4:30 PM - 6:00 PM',
        specialInstructions: 'Please leave at door if doorbell rings twice.',
        paymentMethod: 'cash_on_delivery',
        paymentStatus: 'Unpaid',
        orderStatus: 'Preparing',
        isAdvanceOrder: true,
        maxAdvanceDaysSnapshot: 1,
      },
      {
        orderId: `GKK-${todayStr.replace(/-/g, '').slice(2)}-C303`,
        customer: customers[2]._id,
        customerInfo: { ...custData[2] },
        items: [
          {
            product: rajma._id,
            name: rajma.name,
            price: rajma.price,
            quantity: 3,
            unit: rajma.unit,
            image: rajma.images[0].url,
            advanceOrderRequired: false,
            advanceOrderDays: 0,
            subtotal: rajma.price * 3,
          },
        ],
        subtotal: rajma.price * 3,
        deliveryCharge: 0,
        totalAmount: rajma.price * 3,
        fulfillmentType: 'pickup',
        scheduledDate: todayStr,
        timeSlot: '7:00 PM - 8:30 PM',
        specialInstructions: 'Will pick up after evening walk.',
        paymentMethod: 'cash_on_pickup',
        paymentStatus: 'Unpaid',
        orderStatus: 'Placed',
        isAdvanceOrder: false,
        maxAdvanceDaysSnapshot: 0,
      },
      {
        orderId: `GKK-${todayStr.replace(/-/g, '').slice(2)}-D404`,
        customer: customers[3]._id,
        customerInfo: { ...custData[3] },
        items: [
          {
            product: ladoo._id,
            name: ladoo.name,
            price: ladoo.price,
            quantity: 2,
            unit: ladoo.unit,
            image: ladoo.images[0].url,
            advanceOrderRequired: true,
            advanceOrderDays: 1,
            subtotal: ladoo.price * 2,
          },
          {
            product: brownie._id,
            name: brownie.name,
            price: brownie.price,
            quantity: 2,
            unit: brownie.unit,
            image: brownie.images[0].url,
            advanceOrderRequired: true,
            advanceOrderDays: 1,
            subtotal: brownie.price * 2,
          },
        ],
        subtotal: ladoo.price * 2 + brownie.price * 2,
        deliveryCharge: 0,
        totalAmount: ladoo.price * 2 + brownie.price * 2,
        fulfillmentType: 'delivery',
        scheduledDate: tomorrowStr,
        timeSlot: '4:30 PM - 6:00 PM',
        specialInstructions: 'Gift packing if possible for Diwali guests.',
        paymentMethod: 'upi_before_delivery',
        paymentStatus: 'Payment Verification Pending',
        utrNumber: 'UPI6382910443',
        orderStatus: 'Placed',
        isAdvanceOrder: true,
        maxAdvanceDaysSnapshot: 1,
      },
      {
        orderId: `GKK-${todayStr.replace(/-/g, '').slice(2)}-E505`,
        customer: customers[0]._id,
        customerInfo: { ...custData[0] },
        items: [
          {
            product: cupcake._id,
            name: cupcake.name,
            price: cupcake.price,
            quantity: 2,
            unit: cupcake.unit,
            image: cupcake.images[0].url,
            advanceOrderRequired: true,
            advanceOrderDays: 2,
            subtotal: cupcake.price * 2,
          },
        ],
        subtotal: cupcake.price * 2,
        deliveryCharge: 0,
        totalAmount: cupcake.price * 2,
        fulfillmentType: 'pickup',
        scheduledDate: dayAfterStr,
        timeSlot: '4:00 PM - 5:30 PM',
        specialInstructions: "Daughter's birthday tea party!",
        paymentMethod: 'upi_before_delivery',
        paymentStatus: 'Paid',
        utrNumber: 'UTR9948172635',
        paymentVerifiedAt: new Date(),
        orderStatus: 'Confirmed',
        isAdvanceOrder: true,
        maxAdvanceDaysSnapshot: 2,
      },
      {
        orderId: `GKK-${yesterdayStr.replace(/-/g, '').slice(2)}-Y001`,
        customer: customers[1]._id,
        customerInfo: { ...custData[1] },
        items: [
          {
            product: thepla._id,
            name: thepla.name,
            price: thepla.price,
            quantity: 3,
            unit: thepla.unit,
            image: thepla.images[0].url,
            advanceOrderRequired: false,
            advanceOrderDays: 0,
            subtotal: thepla.price * 3,
          },
        ],
        subtotal: thepla.price * 3,
        deliveryCharge: 0,
        totalAmount: thepla.price * 3,
        fulfillmentType: 'delivery',
        scheduledDate: yesterdayStr,
        timeSlot: '12:00 PM - 1:30 PM',
        paymentMethod: 'cash_on_delivery',
        paymentStatus: 'Paid',
        paymentVerifiedAt: new Date(),
        orderStatus: 'Completed',
        isAdvanceOrder: false,
        maxAdvanceDaysSnapshot: 0,
      },
    ];

    const createdOrders = await Order.insertMany(sampleOrders);

    // Sync customer stats
    for (const c of customers) {
      const custOrders = createdOrders.filter((o) => String(o.customer) === String(c._id));
      c.orders = custOrders.map((o) => o._id);
      c.totalOrders = custOrders.length;
      c.totalSpent = custOrders.reduce((s, o) => s + o.totalAmount, 0);
      c.lastOrderDate = new Date();
      await c.save();
    }

    console.log(`[Seed] Inserted ${createdOrders.length} sample orders across ${customers.length} customers`);
  }

  console.log('[Seed] Done!');
}

if (require.main === module) {
  connectDB()
    .then(() => seedDatabase())
    .then(() => disconnectDB())
    .catch((err) => {
      console.error('[Seed] Failed:', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
