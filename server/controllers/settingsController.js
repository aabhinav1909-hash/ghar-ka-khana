const BusinessSettings = require('../models/BusinessSettings');
const { saveUploadedImage } = require('../middleware/upload');

async function getPublicSettings(_req, res, next) {
  try {
    const settings = await BusinessSettings.getOrCreate();
    res.json({ settings });
  } catch (err) {
    next(err);
  }
}

async function getAdminSettings(_req, res, next) {
  try {
    const settings = await BusinessSettings.getOrCreate();
    res.json({ settings });
  } catch (err) {
    next(err);
  }
}

async function updateSettings(req, res, next) {
  try {
    const settings = await BusinessSettings.getOrCreate();
    const allowedFields = [
      'businessName',
      'logoUrl',
      'tagline',
      'description',
      'announcement',
      'phone',
      'whatsappNumber',
      'address',
      'apartmentName',
      'businessHours',
      'upiId',
      'upiQrUrl',
      'paymentRecipientName',
      'paymentInstructions',
      'deliveryEnabled',
      'pickupEnabled',
      'deliveryCharge',
      'pickupLocation',
      'pickupInstructions',
      'allowedApartments',
      'allowedTowers',
      'deliveryTimeSlots',
      'pickupTimeSlots',
      'blockedDeliveryDates',
      'acceptingOrders',
      'closureMessage',
      'minimumOrderAmount',
      'maxOrdersPerDay',
      'defaultCutoffTime',
      'workingDays',
      'holidays',
      'advanceOrderPolicyNote',
    ];

    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        settings[key] = req.body[key];
      }
    }

    await settings.save();
    res.json({ settings, message: 'Business settings saved successfully.' });
  } catch (err) {
    next(err);
  }
}

async function uploadSettingAsset(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please choose an image file.' });
    }
    const result = await saveUploadedImage(req.file, 'ghar-ka-khana/settings');
    res.json({ url: result.url, publicId: result.publicId });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getPublicSettings,
  getAdminSettings,
  updateSettings,
  uploadSettingAsset,
};
