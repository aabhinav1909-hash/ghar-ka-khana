const express = require('express');
const {
  getPublicSettings,
  getAdminSettings,
  updateSettings,
  uploadSettingAsset,
} = require('../controllers/settingsController');
const { protectAdmin } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();

router.get('/public', getPublicSettings);
router.get('/', protectAdmin, getAdminSettings);
router.put('/', protectAdmin, updateSettings);
router.post('/upload', protectAdmin, upload.single('image'), uploadSettingAsset);

module.exports = router;
