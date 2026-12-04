import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { FarmerProfile, RetailerProfile, TransporterProfile } from '../models/Profiles.js';
import { Vehicle } from '../models/Vehicle.js';
import { AppError } from '../utils/apiResponse.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt.js';
import { CITY_COORDINATES } from '../utils/geo.js';
import { recordAudit } from './notificationService.js';

function resolveCoordinates(locationStr = '') {
  for (const [city, coords] of Object.entries(CITY_COORDINATES)) {
    if (locationStr.toLowerCase().includes(city.toLowerCase())) {
      return coords;
    }
  }
  return { lat: 19.9975, lng: 73.7898 };
}

export async function getUserWithProfile(userId) {
  const user = await User.findById(userId).select('-passwordHash -refreshTokenHash -passwordResetToken');
  if (!user) return null;

  let profile = null;
  if (user.role === 'farmer') profile = await FarmerProfile.findOne({ userId: user._id });
  if (user.role === 'retailer') profile = await RetailerProfile.findOne({ userId: user._id });
  if (user.role === 'transporter') profile = await TransporterProfile.findOne({ userId: user._id });

  return { ...user.toObject(), profile };
}

export async function registerUser(input, ipAddress) {
  const existing = await User.findOne({ email: input.email.toLowerCase() });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  if (input.role === 'admin') {
    throw new AppError('Administrator accounts cannot be self-registered.', 403);
  }

  const passwordHash = await User.hashPassword(input.password);
  const user = await User.create({
    name: input.name,
    email: input.email.toLowerCase(),
    phone: input.phone,
    passwordHash,
    role: input.role,
    status: 'active',
    verified: true,
  });

  const p = input.profile || {};
  if (input.role === 'farmer') {
    const loc = p.farmLocation || 'Nashik, Maharashtra';
    await FarmerProfile.create({
      userId: user._id,
      farmName: p.farmName || `${input.name} Farm`,
      farmLocation: loc,
      farmSizeAcres: p.farmSizeAcres,
      address: p.address || loc,
      coordinates: resolveCoordinates(loc),
    });
  } else if (input.role === 'retailer') {
    const loc = p.businessLocation || 'Mumbai, Maharashtra';
    await RetailerProfile.create({
      userId: user._id,
      businessName: p.businessName || `${input.name} Store`,
      businessLocation: loc,
      businessType: p.businessType || 'Retailer',
      address: p.address || loc,
      coordinates: resolveCoordinates(loc),
    });
  } else if (input.role === 'transporter') {
    const locs = Array.isArray(p.operatingLocations) && p.operatingLocations.length
      ? p.operatingLocations
      : ['Nashik', 'Pune', 'Mumbai'];
    await TransporterProfile.create({
      userId: user._id,
      companyName: p.companyName || input.name,
      operatingLocations: locs,
      baseCoordinates: resolveCoordinates(locs[0]),
    });

    await Vehicle.create({
      transporterId: user._id,
      registrationNumber: `SR-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      vehicleType: p.vehicleType || 'Refrigerated Van',
      capacityKg: Number(p.vehicleCapacityKg || 2000),
      refrigerated: (p.vehicleType || '').toLowerCase().includes('refrigerated') || (p.vehicleType || '').toLowerCase().includes('reefer'),
      currentCity: locs[0] || 'Pune',
      currentCoordinates: resolveCoordinates(locs[0]),
    });
  }

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokenHash = await bcrypt.hash(refreshToken, 10);
  await user.save();

  await recordAudit({
    actorId: user._id,
    actorRole: user.role,
    action: 'user_registered',
    resourceType: 'User',
    resourceId: user._id,
    ipAddress,
  });

  const fullUser = await getUserWithProfile(user._id);
  return { user: fullUser, accessToken, refreshToken };
}

export async function loginUser({ email, password }, ipAddress) {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }
  if (user.status === 'suspended') {
    throw new AppError('Your account has been suspended. Please contact an administrator.', 403);
  }

  const match = await user.comparePassword(password);
  if (!match) {
    throw new AppError('Invalid email or password.', 401);
  }

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokenHash = await bcrypt.hash(refreshToken, 10);
  await user.save();

  await recordAudit({
    actorId: user._id,
    actorRole: user.role,
    action: 'user_login',
    resourceType: 'User',
    resourceId: user._id,
    ipAddress,
  });

  const fullUser = await getUserWithProfile(user._id);
  return { user: fullUser, accessToken, refreshToken };
}

export async function refreshSession(refreshToken) {
  if (!refreshToken) throw new AppError('Refresh token required.', 401);
  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    throw new AppError('Invalid or expired refresh token.', 401);
  }

  const user = await User.findById(decoded.sub).select('+refreshTokenHash');
  if (!user || !user.refreshTokenHash) {
    throw new AppError('Session not found.', 401);
  }

  const valid = await bcrypt.compare(refreshToken, user.refreshTokenHash);
  if (!valid) {
    throw new AppError('Refresh token mismatch.', 401);
  }

  const accessToken = signAccessToken(user);
  const newRefreshToken = signRefreshToken(user);
  user.refreshTokenHash = await bcrypt.hash(newRefreshToken, 10);
  await user.save();

  const fullUser = await getUserWithProfile(user._id);
  return { user: fullUser, accessToken, refreshToken: newRefreshToken };
}

export async function logoutUser(userId) {
  await User.findByIdAndUpdate(userId, { $unset: { refreshTokenHash: 1 } });
}

export async function requestPasswordReset(email) {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    return { message: 'If that email exists, a recovery token has been issued.' };
  }
  const rawToken = crypto.randomBytes(20).toString('hex');
  user.passwordResetToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();

  return {
    message: 'Password reset token generated (valid for 30 minutes).',
    // Returned in non-production / demo environments so workflow can be completed without SMTP
    ...(process.env.NODE_ENV !== 'production' ? { resetTokenPreview: rawToken } : {}),
  };
}

export async function resetPassword({ token, newPassword }) {
  const hashed = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    passwordResetToken: hashed,
    passwordResetExpires: { $gt: new Date() },
  });
  if (!user) {
    throw new AppError('Invalid or expired password reset token.', 400);
  }
  user.passwordHash = await User.hashPassword(newPassword);
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();
  return { message: 'Password updated successfully. You may now sign in.' };
}

export async function updateProfile(userId, updates) {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found.', 404);

  if (updates.name) user.name = updates.name;
  if (updates.phone) user.phone = updates.phone;
  if (updates.notificationPreferences) {
    user.notificationPreferences = {
      ...user.notificationPreferences?.toObject?.(),
      ...updates.notificationPreferences,
    };
  }
  await user.save();

  if (updates.profile) {
    if (user.role === 'farmer') {
      await FarmerProfile.findOneAndUpdate({ userId }, updates.profile, { new: true });
    } else if (user.role === 'retailer') {
      await RetailerProfile.findOneAndUpdate({ userId }, updates.profile, { new: true });
    } else if (user.role === 'transporter') {
      await TransporterProfile.findOneAndUpdate({ userId }, updates.profile, { new: true });
    }
  }

  return getUserWithProfile(userId);
}
