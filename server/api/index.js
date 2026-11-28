require('dotenv').config();
const app = require('../app');
const { connectDB } = require('../config/db');
const BusinessSettings = require('../models/BusinessSettings');

let settingsInitialized = false;

module.exports = async (req, res) => {
  await connectDB();
  if (!settingsInitialized) {
    await BusinessSettings.getOrCreate();
    settingsInitialized = true;
  }
  return app(req, res);
};
