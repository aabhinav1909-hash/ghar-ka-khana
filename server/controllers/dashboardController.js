const Order = require('../models/Order');
const BusinessSettings = require('../models/BusinessSettings');
const { toDateStr, addDaysToDateStr } = require('../utils/dateUtils');

const NON_CANCELLED = { $nin: ['Rejected', 'Cancelled'] };

async function getOverviewStats(req, res, next) {
  try {
    const todayStr = toDateStr(new Date());
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const fourteenDaysAgo = addDaysToDateStr(todayStr, -13);

    const [
      todayCreatedOrders,
      awaitingConfirmation,
      preparingCount,
      readyCount,
      todayDeliveriesCount,
      todayPickupsCount,
      completedCount,
      todayScheduledOrders,
      pendingPaymentsAgg,
      upcomingAdvanceOrders,
      recentUnconfirmed,
      dailyOrdersRaw,
      bestSellingRaw,
      paymentDistRaw,
    ] = await Promise.all([
      Order.countDocuments({
        createdAt: { $gte: startOfToday, $lte: endOfToday },
        orderStatus: NON_CANCELLED,
      }),
      Order.countDocuments({ orderStatus: 'Placed' }),
      Order.countDocuments({ orderStatus: 'Preparing' }),
      Order.countDocuments({ orderStatus: { $in: ['Ready', 'Ready for Pickup'] } }),
      Order.countDocuments({
        scheduledDate: todayStr,
        fulfillmentType: 'delivery',
        orderStatus: NON_CANCELLED,
      }),
      Order.countDocuments({
        scheduledDate: todayStr,
        fulfillmentType: 'pickup',
        orderStatus: NON_CANCELLED,
      }),
      Order.countDocuments({
        orderStatus: { $in: ['Delivered', 'Picked Up', 'Completed'] },
      }),
      Order.find({
        scheduledDate: todayStr,
        orderStatus: NON_CANCELLED,
      }).select('totalAmount paymentStatus'),
      Order.aggregate([
        {
          $match: {
            orderStatus: NON_CANCELLED,
            paymentStatus: {
              $in: ['Unpaid', 'Awaiting Payment', 'Payment Verification Pending', 'Partially Paid'],
            },
          },
        },
        {
          $group: {
            _id: null,
            count: { $sum: 1 },
            amount: { $sum: '$totalAmount' },
          },
        },
      ]),
      Order.countDocuments({
        scheduledDate: { $gt: todayStr },
        isAdvanceOrder: true,
        orderStatus: NON_CANCELLED,
      }),
      Order.find({ orderStatus: 'Placed' })
        .sort({ createdAt: -1 })
        .limit(8),
      Order.aggregate([
        {
          $match: {
            scheduledDate: { $gte: fourteenDaysAgo, $lte: addDaysToDateStr(todayStr, 7) },
            orderStatus: NON_CANCELLED,
          },
        },
        {
          $group: {
            _id: '$scheduledDate',
            orders: { $sum: 1 },
            revenue: { $sum: '$totalAmount' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Order.aggregate([
        { $match: { orderStatus: NON_CANCELLED } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.name',
            quantity: { $sum: '$items.quantity' },
            revenue: { $sum: '$items.subtotal' },
          },
        },
        { $sort: { quantity: -1 } },
        { $limit: 6 },
      ]),
      Order.aggregate([
        { $match: { orderStatus: NON_CANCELLED } },
        {
          $group: {
            _id: '$paymentMethod',
            count: { $sum: 1 },
            amount: { $sum: '$totalAmount' },
          },
        },
      ]),
    ]);

    const todayRevenue = todayScheduledOrders.reduce(
      (sum, o) => sum + (o.totalAmount || 0),
      0
    );

    const pendingPayments = pendingPaymentsAgg[0] || { count: 0, amount: 0 };

    // Fill 14-day timeline ending today
    const dailyMap = new Map(dailyOrdersRaw.map((d) => [d._id, d]));
    const chartSeries = [];
    for (let i = -13; i <= 0; i++) {
      const dateKey = addDaysToDateStr(todayStr, i);
      const entry = dailyMap.get(dateKey);
      chartSeries.push({
        date: dateKey.slice(5), // MM-DD
        fullDate: dateKey,
        orders: entry ? entry.orders : 0,
        revenue: entry ? entry.revenue : 0,
      });
    }

    const paymentMethodLabels = {
      upi_before_delivery: 'UPI Pre-pay',
      cash_on_delivery: 'Cash on Delivery',
      upi_on_receiving: 'UPI on Receiving',
      cash_on_pickup: 'Cash on Pickup',
    };

    res.json({
      stats: {
        todayStr,
        todaysOrders: todayCreatedOrders,
        newOrders: awaitingConfirmation,
        awaitingConfirmation,
        preparing: preparingCount,
        ready: readyCount,
        todaysDeliveries: todayDeliveriesCount,
        todaysPickups: todayPickupsCount,
        completedOrders: completedCount,
        todaysRevenue: Number(todayRevenue.toFixed(2)),
        pendingPaymentsCount: pendingPayments.count,
        pendingPaymentsAmount: Number((pendingPayments.amount || 0).toFixed(2)),
        upcomingAdvanceOrders,
      },
      charts: {
        dailySeries: chartSeries,
        bestSellingProducts: bestSellingRaw.map((p) => ({
          name: p._id,
          quantity: p.quantity,
          revenue: Number(p.revenue.toFixed(2)),
        })),
        paymentDistribution: paymentDistRaw.map((pm) => ({
          method: paymentMethodLabels[pm._id] || pm._id,
          key: pm._id,
          count: pm.count,
          amount: Number(pm.amount.toFixed(2)),
        })),
      },
      recentUnconfirmed,
    });
  } catch (err) {
    next(err);
  }
}

async function getTodaysDeliveries(req, res, next) {
  try {
    const date = req.query.date || toDateStr(new Date());
    const orders = await Order.find({
      scheduledDate: date,
      fulfillmentType: 'delivery',
      orderStatus: NON_CANCELLED,
    }).sort({ timeSlot: 1, 'customerInfo.tower': 1, createdAt: 1 });

    const totalDeliveries = orders.length;
    const completedDeliveries = orders.filter((o) =>
      ['Delivered', 'Completed'].includes(o.orderStatus)
    ).length;
    const remainingDeliveries = totalDeliveries - completedDeliveries;
    const pendingAmount = orders
      .filter((o) => o.paymentStatus !== 'Paid' && o.paymentStatus !== 'Refunded')
      .reduce((sum, o) => sum + o.totalAmount, 0);

    res.json({
      date,
      summary: {
        totalDeliveries,
        totalOrders: totalDeliveries,
        completedDeliveries,
        remainingDeliveries,
        pendingAmount: Number(pendingAmount.toFixed(2)),
      },
      deliveries: orders,
    });
  } catch (err) {
    next(err);
  }
}

async function getPickupOrders(req, res, next) {
  try {
    const date = req.query.date || '';
    const filter = {
      fulfillmentType: 'pickup',
      orderStatus: NON_CANCELLED,
    };
    if (date) {
      filter.scheduledDate = date;
    }

    const pickups = await Order.find(filter).sort({
      scheduledDate: 1,
      timeSlot: 1,
      createdAt: 1,
    });

    const completedPickups = pickups.filter((o) =>
      ['Picked Up', 'Completed'].includes(o.orderStatus)
    ).length;

    res.json({
      date: date || 'All Upcoming',
      summary: {
        totalPickups: pickups.length,
        completedPickups,
        remainingPickups: pickups.length - completedPickups,
      },
      pickups,
    });
  } catch (err) {
    next(err);
  }
}

async function getPreparationPlanner(req, res, next) {
  try {
    const todayStr = toDateStr(new Date());
    const date = req.query.date || todayStr;
    const includePlaced = req.query.includePlaced !== 'false';
    const fulfillmentType = req.query.fulfillmentType || 'All';
    const productFilter = req.query.productName || '';

    const eligibleStatuses = includePlaced
      ? ['Placed', 'Confirmed', 'Preparing', 'Ready', 'Ready for Pickup', 'Out for Delivery']
      : ['Confirmed', 'Preparing', 'Ready', 'Ready for Pickup', 'Out for Delivery'];

    const filter = {
      scheduledDate: date,
      orderStatus: { $in: eligibleStatuses },
    };

    if (fulfillmentType === 'delivery' || fulfillmentType === 'pickup') {
      filter.fulfillmentType = fulfillmentType;
    }

    const orders = await Order.find(filter).sort({ timeSlot: 1, createdAt: 1 });

    // Aggregate totals by product
    const productTotalsMap = new Map();
    const filteredOrders = [];

    for (const order of orders) {
      let matchesProduct = !productFilter;
      for (const item of order.items) {
        if (productFilter && item.name === productFilter) {
          matchesProduct = true;
        }
        const key = `${item.name}__${item.unit || 'pack'}`;
        const existing = productTotalsMap.get(key) || {
          productId: String(item.product),
          name: item.name,
          unit: item.unit || 'pack',
          totalQuantity: 0,
          orderCount: 0,
          hasAdvanceOrders: false,
        };
        existing.totalQuantity += item.quantity;
        existing.orderCount += 1;
        if (item.advanceOrderRequired) existing.hasAdvanceOrders = true;
        productTotalsMap.set(key, existing);
      }
      if (matchesProduct) {
        filteredOrders.push(order);
      }
    }

    const productSummary = Array.from(productTotalsMap.values()).sort(
      (a, b) => b.totalQuantity - a.totalQuantity
    );

    // Upcoming 14-day preparation overview
    const endHorizon = addDaysToDateStr(todayStr, 13);
    const upcomingAgg = await Order.aggregate([
      {
        $match: {
          scheduledDate: { $gte: todayStr, $lte: endHorizon },
          orderStatus: { $in: eligibleStatuses },
        },
      },
      {
        $group: {
          _id: '$scheduledDate',
          orderCount: { $sum: 1 },
          totalItems: { $sum: { $sum: '$items.quantity' } },
          advanceOrderCount: {
            $sum: { $cond: ['$isAdvanceOrder', 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const upcomingMap = new Map(upcomingAgg.map((u) => [u._id, u]));
    const upcomingDays = [];
    for (let i = 0; i < 14; i++) {
      const d = addDaysToDateStr(todayStr, i);
      const u = upcomingMap.get(d);
      upcomingDays.push({
        date: d,
        orderCount: u ? u.orderCount : 0,
        totalItems: u ? u.totalItems : 0,
        advanceOrderCount: u ? u.advanceOrderCount : 0,
      });
    }

    res.json({
      date,
      todayStr,
      tomorrowStr: addDaysToDateStr(todayStr, 1),
      productSummary,
      orders: filteredOrders,
      upcomingDays,
    });
  } catch (err) {
    next(err);
  }
}

async function getCalendarSummary(req, res, next) {
  try {
    const todayStr = toDateStr(new Date());
    const month = req.query.month || todayStr.slice(0, 7); // YYYY-MM
    const monthStart = `${month}-01`;
    const monthEnd = `${month}-31`;

    const [ordersByDate, settings] = await Promise.all([
      Order.aggregate([
        {
          $match: {
            scheduledDate: { $gte: monthStart, $lte: monthEnd },
            orderStatus: NON_CANCELLED,
          },
        },
        {
          $group: {
            _id: '$scheduledDate',
            totalOrders: { $sum: 1 },
            advanceOrders: { $sum: { $cond: ['$isAdvanceOrder', 1, 0] } },
            deliveries: {
              $sum: { $cond: [{ $eq: ['$fulfillmentType', 'delivery'] }, 1, 0] },
            },
            pickups: {
              $sum: { $cond: [{ $eq: ['$fulfillmentType', 'pickup'] }, 1, 0] },
            },
            revenue: { $sum: '$totalAmount' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      BusinessSettings.getOrCreate(),
    ]);

    res.json({
      month,
      days: ordersByDate,
      holidays: settings.holidays || [],
      blockedDeliveryDates: settings.blockedDeliveryDates || [],
    });
  } catch (err) {
    next(err);
  }
}

async function getReports(req, res, next) {
  try {
    const todayStr = toDateStr(new Date());
    const startDate = req.query.startDate || addDaysToDateStr(todayStr, -29);
    const endDate = req.query.endDate || todayStr;

    const matchStage = {
      scheduledDate: { $gte: startDate, $lte: endDate },
    };

    const [orders, statusBreakdown, topProducts] = await Promise.all([
      Order.find(matchStage).sort({ scheduledDate: 1 }),
      Order.aggregate([
        { $match: matchStage },
        { $group: { _id: '$orderStatus', count: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $match: { ...matchStage, orderStatus: NON_CANCELLED } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.name',
            quantity: { $sum: '$items.quantity' },
            revenue: { $sum: '$items.subtotal' },
          },
        },
        { $sort: { revenue: -1 } },
        { $limit: 15 },
      ]),
    ]);

    const activeOrders = orders.filter(
      (o) => !['Rejected', 'Cancelled'].includes(o.orderStatus)
    );
    const totalRevenue = activeOrders.reduce((s, o) => s + o.totalAmount, 0);
    const paidRevenue = activeOrders
      .filter((o) => o.paymentStatus === 'Paid')
      .reduce((s, o) => s + o.totalAmount, 0);
    const pendingRevenue = totalRevenue - paidRevenue;

    const deliveryCount = activeOrders.filter((o) => o.fulfillmentType === 'delivery').length;
    const pickupCount = activeOrders.filter((o) => o.fulfillmentType === 'pickup').length;

    const dailyMap = new Map();
    for (const o of activeOrders) {
      const prev = dailyMap.get(o.scheduledDate) || {
        date: o.scheduledDate,
        orders: 0,
        revenue: 0,
      };
      prev.orders += 1;
      prev.revenue = Number((prev.revenue + o.totalAmount).toFixed(2));
      dailyMap.set(o.scheduledDate, prev);
    }

    res.json({
      startDate,
      endDate,
      summary: {
        totalOrders: activeOrders.length,
        cancelledOrRejected: orders.length - activeOrders.length,
        totalRevenue: Number(totalRevenue.toFixed(2)),
        paidRevenue: Number(paidRevenue.toFixed(2)),
        pendingRevenue: Number(pendingRevenue.toFixed(2)),
        deliveryCount,
        pickupCount,
        averageOrderValue: activeOrders.length
          ? Number((totalRevenue / activeOrders.length).toFixed(2))
          : 0,
      },
      dailyBreakdown: Array.from(dailyMap.values()),
      statusBreakdown,
      topProducts,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getOverviewStats,
  getTodaysDeliveries,
  getPickupOrders,
  getPreparationPlanner,
  getCalendarSummary,
  getReports,
};
