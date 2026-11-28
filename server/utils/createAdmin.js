require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/db');
const Admin = require('../models/Admin');

async function createInitialAdmin() {
  await connectDB();

  const shouldReset = process.argv.includes('--reset');
  const name = process.env.ADMIN_NAME || 'Mom Kitchen Owner';
  const email = (process.env.ADMIN_EMAIL || 'admin@gharkakhana.local').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'ChangeMe123!';
  const phone = process.env.ADMIN_PHONE || '9876543210';

  const existing = await Admin.findOne(shouldReset ? { role: 'admin' } : { email });
  if (existing) {
    if (!shouldReset) {
      console.log(`[Admin] Account already exists for ${email}`);
      await disconnectDB();
      return;
    }
    existing.name = name;
    existing.email = email;
    existing.phone = phone;
    existing.passwordHash = await Admin.hashPassword(password);
    await existing.save();
    console.log(`[Admin] Reset admin credentials for: ${email}`);
    await disconnectDB();
    return;
  }

  const passwordHash = await Admin.hashPassword(password);
  await Admin.create({
    name,
    email,
    passwordHash,
    role: 'admin',
    phone,
  });

  console.log(`[Admin] Created initial admin account: ${email}`);
  await disconnectDB();
}

createInitialAdmin().catch((err) => {
  console.error('[Admin] Error:', err);
  process.exit(1);
});
