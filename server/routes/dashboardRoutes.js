const express = require('express');
const {
  getOverviewStats,
  getTodaysDeliveries,
  getPickupOrders,
  getPreparationPlanner,
  getCalendarSummary,
  getReports,
} = require('../controllers/dashboardController');
const { protectAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(protectAdmin);

router.get('/overview', getOverviewStats);
router.get('/deliveries', getTodaysDeliveries);
router.get('/pickups', getPickupOrders);
router.get('/preparation-planner', getPreparationPlanner);
router.get('/calendar', getCalendarSummary);
router.get('/reports', getReports);

module.exports = router;
