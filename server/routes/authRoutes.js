const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  login,
  getProfile,
  updateProfile,
  logout,
  updatePassword,
} = require('../controllers/authController');
const { protectAdmin } = require('../middleware/auth');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { message: 'Too many login attempts. Please wait 15 minutes and try again.' },
});

// Note: Public admin registration is intentionally NOT exposed.
router.post('/login', loginLimiter, login);
router.get('/profile', protectAdmin, getProfile);
router.put('/profile', protectAdmin, updateProfile);
router.post('/logout', protectAdmin, logout);
router.put('/password', protectAdmin, updatePassword);

module.exports = router;
