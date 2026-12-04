import { asyncHandler, sendSuccess, AppError } from '../utils/apiResponse.js';
import * as authService from '../services/authService.js';
import { User } from '../models/User.js';
import { FarmerProfile, RetailerProfile, TransporterProfile } from '../models/Profiles.js';
import { recordAudit } from '../services/notificationService.js';

export const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body, req.ip);
  sendSuccess(res, result, 'Account registered successfully.', 201);
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body, req.ip);
  sendSuccess(res, result, 'Signed in successfully.');
});

export const refresh = asyncHandler(async (req, res) => {
  const result = await authService.refreshSession(req.body.refreshToken);
  sendSuccess(res, result, 'Session refreshed.');
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logoutUser(req.user._id);
  sendSuccess(res, null, 'Signed out successfully.');
});

export const me = asyncHandler(async (req, res) => {
  const full = await authService.getUserWithProfile(req.user._id);
  sendSuccess(res, full);
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const data = await authService.requestPasswordReset(req.body.email);
  sendSuccess(res, data, data.message);
});

export const resetPassword = asyncHandler(async (req, res) => {
  const data = await authService.resetPassword(req.body);
  sendSuccess(res, data, data.message);
});

export const getProfile = asyncHandler(async (req, res) => {
  const full = await authService.getUserWithProfile(req.user._id);
  sendSuccess(res, full);
});

export const patchProfile = asyncHandler(async (req, res) => {
  const updated = await authService.updateProfile(req.user._id, req.body);
  sendSuccess(res, updated, 'Profile updated.');
});

export const listUsers = asyncHandler(async (req, res) => {
  const { role, status, page = 1, limit = 50 } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (status) filter.status = status;

  const [users, total] = await Promise.all([
    User.find(filter)
      .select('-passwordHash -refreshTokenHash -passwordResetToken')
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .lean(),
    User.countDocuments(filter),
  ]);

  const userIds = users.map((u) => u._id);
  const [farmers, retailers, transporters] = await Promise.all([
    FarmerProfile.find({ userId: { $in: userIds } }).lean(),
    RetailerProfile.find({ userId: { $in: userIds } }).lean(),
    TransporterProfile.find({ userId: { $in: userIds } }).lean(),
  ]);
  const pMap = new Map();
  [...farmers, ...retailers, ...transporters].forEach((p) => pMap.set(p.userId.toString(), p));

  const items = users.map((u) => ({ ...u, profile: pMap.get(u._id.toString()) || null }));
  sendSuccess(res, { items, total });
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const { status, verified } = req.body;
  if (!['pending', 'active', 'suspended'].includes(status)) {
    throw new AppError('Invalid account status.', 400);
  }
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { status, ...(verified !== undefined ? { verified } : {}) },
    { new: true }
  ).select('-passwordHash -refreshTokenHash');

  if (!user) throw new AppError('User not found.', 404);
  await recordAudit({
    actorId: req.user._id,
    actorRole: req.user.role,
    action: `user_status_${status}`,
    resourceType: 'User',
    resourceId: user._id,
    ipAddress: req.ip,
  });
  sendSuccess(res, user, 'User status updated.');
});
