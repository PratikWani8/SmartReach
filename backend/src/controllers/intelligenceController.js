import { asyncHandler, sendSuccess, AppError } from '../utils/apiResponse.js';
import * as aiService from '../services/aiGatewayService.js';
import * as logisticsService from '../services/logisticsService.js';
import * as traceabilityService from '../services/traceabilityService.js';
import * as analyticsService from '../services/analyticsService.js';
import * as assistantService from '../services/assistantService.js';
import { RoutePlan } from '../models/LogisticsModels.js';
import { Notification, ProductBatch, AuditLog } from '../models/GovernanceModels.js';

export const postDemandForecast = asyncHandler(async (req, res) => {
  const result = await aiService.generateDemandForecast(req.user, req.body);
  sendSuccess(res, result, 'Demand forecast generated.', 201);
});

export const getDemandForecasts = asyncHandler(async (req, res) => {
  const items = await aiService.listDemandForecasts(req.user);
  sendSuccess(res, items);
});

export const getMarketRecommendations = asyncHandler(async (req, res) => {
  const recs = await aiService.getMarketRecommendations(req.user, req.query);
  sendSuccess(res, recs);
});

export const postSpoilagePrediction = asyncHandler(async (req, res) => {
  const result = await aiService.generateSpoilagePrediction(req.user, req.body);
  sendSuccess(res, result, 'Spoilage risk estimate generated.', 201);
});

export const getSpoilagePredictions = asyncHandler(async (req, res) => {
  const items = await aiService.listSpoilagePredictions(req.user);
  sendSuccess(res, items);
});

export const postOptimizeRoute = asyncHandler(async (req, res) => {
  const plan = await logisticsService.optimizeShipmentsRoute(req.user, req.body);
  sendSuccess(res, plan, 'Route optimized using OR-Tools.', 201);
});

export const getRoutePlan = asyncHandler(async (req, res) => {
  const plan = await RoutePlan.findById(req.params.id).lean();
  if (!plan) throw new AppError('Route plan not found.', 404);
  sendSuccess(res, plan);
});

export const getRoutePlans = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { createdBy: req.user._id };
  const plans = await RoutePlan.find(filter).sort({ createdAt: -1 }).limit(15).lean();
  sendSuccess(res, plans);
});

export const postVehicle = asyncHandler(async (req, res) => {
  const vehicle = await logisticsService.createVehicle(req.user._id, req.body);
  sendSuccess(res, vehicle, 'Vehicle registered.', 201);
});

export const getVehicles = asyncHandler(async (req, res) => {
  const vehicles = await logisticsService.listVehicles(req.user);
  sendSuccess(res, vehicles);
});

export const postSharedLoad = asyncHandler(async (req, res) => {
  const load = await logisticsService.createSharedLoad(req.user, req.body);
  sendSuccess(res, load, 'Shared load corridor created.', 201);
});

export const getSharedLoads = asyncHandler(async (_req, res) => {
  const loads = await logisticsService.listSharedLoads();
  sendSuccess(res, loads);
});

export const postJoinSharedLoad = asyncHandler(async (req, res) => {
  const load = await logisticsService.joinSharedLoad(req.params.id, req.user, req.body);
  sendSuccess(res, load, 'Joined shared load successfully.');
});

export const patchSharedLoadStatus = asyncHandler(async (req, res) => {
  const load = await logisticsService.updateSharedLoadStatus(req.params.id, req.user, req.body);
  sendSuccess(res, load, 'Shared load status updated.');
});

export const postShipment = asyncHandler(async (req, res) => {
  const shipment = await logisticsService.createShipment(req.user, req.body);
  sendSuccess(res, shipment, 'Shipment request created.', 201);
});

export const getShipments = asyncHandler(async (req, res) => {
  const shipments = await logisticsService.listShipments(req.user, req.query);
  sendSuccess(res, shipments);
});

export const getShipment = asyncHandler(async (req, res) => {
  const shipment = await logisticsService.getShipmentDetails(req.params.id);
  sendSuccess(res, shipment);
});

export const patchShipmentStatus = asyncHandler(async (req, res) => {
  const shipment = await logisticsService.updateShipmentStatus(req.params.id, req.user, req.body);
  sendSuccess(res, shipment, 'Shipment status updated.');
});

export const getShipmentEvents = asyncHandler(async (req, res) => {
  const details = await logisticsService.getShipmentDetails(req.params.id);
  sendSuccess(res, details.events);
});

export const postBatch = asyncHandler(async (req, res) => {
  const batch = await traceabilityService.createBatchRecord({
    ...req.body,
    farmerId: req.user._id,
  });
  sendSuccess(res, batch, 'Traceability batch created.', 201);
});

export const getMyBatches = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === 'admin'
      ? {}
      : req.user.role === 'farmer'
        ? { farmerId: req.user._id }
        : { retailerId: req.user._id };
  const batches = await ProductBatch.find(filter).sort({ createdAt: -1 }).limit(30).lean();
  sendSuccess(res, batches);
});

export const getPublicTraceability = asyncHandler(async (req, res) => {
  const data = await traceabilityService.getPublicBatchTraceability(req.params.publicId);
  sendSuccess(res, data);
});

export const getNotifications = asyncHandler(async (req, res) => {
  const limit = Number(req.query.limit || 25);
  const [items, unreadCount] = await Promise.all([
    Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(limit).lean(),
    Notification.countDocuments({ userId: req.user._id, read: false }),
  ]);
  sendSuccess(res, { items, unreadCount });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notif = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { read: true },
    { new: true }
  );
  if (!notif) throw new AppError('Notification not found.', 404);
  sendSuccess(res, notif);
});

export const getFarmerAnalytics = asyncHandler(async (req, res) => {
  const data = await analyticsService.getFarmerAnalytics(req.user._id);
  sendSuccess(res, data);
});

export const getTransporterAnalytics = asyncHandler(async (req, res) => {
  const data = await analyticsService.getTransporterAnalytics(req.user._id);
  sendSuccess(res, data);
});

export const getAdminAnalytics = asyncHandler(async (req, res) => {
  const data = await analyticsService.getAdminAnalytics();
  sendSuccess(res, data);
});

export const getAuditLogs = asyncHandler(async (_req, res) => {
  const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(50).lean();
  sendSuccess(res, logs);
});

export const postAssistantChat = asyncHandler(async (req, res) => {
  if (!req.body.message?.trim()) throw new AppError('Message is required.', 400);
  const interaction = await assistantService.chatWithAssistant(req.user, req.body.message);
  sendSuccess(res, interaction);
});

export const getAssistantHistory = asyncHandler(async (req, res) => {
  const history = await assistantService.getAssistantHistory(req.user._id);
  sendSuccess(res, history);
});
