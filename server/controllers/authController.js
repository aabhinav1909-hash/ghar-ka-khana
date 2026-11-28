const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const { loginSchema, passwordUpdateSchema } = require('../utils/validation');

function signAdminToken(admin) {
  return jwt.sign(
    { id: admin._id, role: admin.role, email: admin.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

async function login(req, res, next) {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors[0]?.message || 'Invalid credentials format',
      });
    }

    const { email, password } = parsed.data;
    const admin = await Admin.findOne({ email: email.toLowerCase() });
    if (!admin) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await admin.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signAdminToken(admin);
    res.json({
      token,
      admin: admin.toJSON(),
    });
  } catch (err) {
    next(err);
  }
}

async function getProfile(req, res) {
  res.json({ admin: req.admin });
}

async function updateProfile(req, res, next) {
  try {
    const { name, email, phone, currentPassword } = req.body;
    const admin = await Admin.findById(req.admin._id);
    if (!admin) {
      return res.status(404).json({ message: 'Admin account not found.' });
    }

    const nextEmail = email ? String(email).trim().toLowerCase() : admin.email;
    if (nextEmail !== admin.email) {
      if (!currentPassword) {
        return res.status(400).json({
          message: 'Please enter your current password to change your login email.',
        });
      }
      const isMatch = await admin.comparePassword(currentPassword);
      if (!isMatch) {
        return res.status(400).json({ message: 'Current password is incorrect.' });
      }
      const conflict = await Admin.findOne({ email: nextEmail, _id: { $ne: admin._id } });
      if (conflict) {
        return res.status(400).json({ message: 'That email is already in use.' });
      }
      admin.email = nextEmail;
    }

    if (name && String(name).trim().length >= 2) {
      admin.name = String(name).trim();
    }
    if (phone !== undefined) {
      admin.phone = String(phone).trim();
    }

    await admin.save();
    const token = signAdminToken(admin);
    res.json({
      token,
      admin: admin.toJSON(),
      message: 'Owner account details updated successfully.',
    });
  } catch (err) {
    next(err);
  }
}

async function logout(_req, res) {
  res.json({ message: 'Logged out successfully.' });
}

async function updatePassword(req, res, next) {
  try {
    const parsed = passwordUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors[0]?.message || 'Invalid password input',
      });
    }

    const { currentPassword, newPassword } = parsed.data;
    const admin = await Admin.findById(req.admin._id);
    const isMatch = await admin.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    admin.passwordHash = await Admin.hashPassword(newPassword);
    await admin.save();

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { login, getProfile, updateProfile, logout, updatePassword };
