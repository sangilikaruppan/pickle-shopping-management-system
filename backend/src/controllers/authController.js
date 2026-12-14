import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { Admin } from '../models/Admin.js';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

export const adminLogin = async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    if (!env.jwtSecret) {
      throw new AppError('JWT_SECRET is not configured on the server.', 500);
    }

    const admin = await Admin.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    if (!admin || !admin.isActive) {
      throw new AppError('Invalid email or password.', 401);
    }

    const isMatch = await admin.comparePassword(password);
    if (!isMatch) {
      throw new AppError('Invalid email or password.', 401);
    }

    admin.lastLoginAt = new Date();
    await admin.save();

    const token = jwt.sign(
      { id: admin._id, email: admin.email, role: admin.role },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );

    res.json({
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        lastLoginAt: admin.lastLoginAt,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getAdminProfile = async (req, res) => {
  res.json({ admin: req.admin });
};

export const changeAdminPassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
    const admin = await Admin.findById(req.admin._id).select('+passwordHash');
    if (!admin) throw new AppError('Admin not found.', 404);

    const isMatch = await admin.comparePassword(currentPassword);
    if (!isMatch) {
      throw new AppError('Current password is incorrect.', 400);
    }

    admin.passwordHash = await Admin.hashPassword(newPassword);
    await admin.save();

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
};
