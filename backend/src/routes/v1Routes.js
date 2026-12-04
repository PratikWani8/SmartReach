import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import * as v from '../validators/schemas.js';
import * as authCtrl from '../controllers/authController.js';
import * as commCtrl from '../controllers/commerceController.js';
import * as intelCtrl from '../controllers/intelligenceController.js';

const router = Router();

// Health
router.get('/health', (_req, res) => {
  res.json({ success: true, service: 'smartreach-backend', timestamp: new Date().toISOString() });
});

// Auth
router.post('/auth/register', validateBody(v.registerSchema), authCtrl.register);
router.post('/auth/login', validateBody(v.loginSchema), authCtrl.login);
router.post('/auth/refresh', authCtrl.refresh);
router.post('/auth/logout', authenticate, authCtrl.logout);
router.get('/auth/me', authenticate, authCtrl.me);
router.post('/auth/forgot-password', authCtrl.forgotPassword);
router.post('/auth/reset-password', authCtrl.resetPassword);

// Users
router.get('/users/profile', authenticate, authCtrl.getProfile);
router.patch('/users/profile', authenticate, authCtrl.patchProfile);
router.get('/users', authenticate, authorize('admin'), authCtrl.listUsers);
router.patch('/users/:id/status', authenticate, authorize('admin'), authCtrl.updateUserStatus);

// Products
router.post('/products', authenticate, authorize('farmer', 'admin'), validateBody(v.productSchema), commCtrl.createProduct);
router.get('/products', authenticate, commCtrl.getProducts);
router.get('/products/:id', authenticate, commCtrl.getProduct);
router.patch('/products/:id', authenticate, authorize('farmer', 'admin'), commCtrl.patchProduct);
router.delete('/products/:id', authenticate, authorize('farmer', 'admin'), commCtrl.removeProduct);

// Inventory
router.get('/inventory', authenticate, authorize('farmer', 'admin'), commCtrl.getInventory);
router.patch('/inventory/:id', authenticate, authorize('farmer', 'admin'), commCtrl.patchInventory);
router.get('/inventory/alerts', authenticate, authorize('farmer', 'admin'), commCtrl.getInventoryAlerts);

// Orders
router.post('/orders', authenticate, authorize('retailer', 'admin'), validateBody(v.orderSchema), commCtrl.createOrder);
router.get('/orders', authenticate, commCtrl.getOrders);
router.get('/orders/:id', authenticate, commCtrl.getOrder);
router.patch('/orders/:id/status', authenticate, validateBody(v.orderStatusSchema), commCtrl.patchOrderStatus);

// AI Demand & Spoilage & Market Matching (via Express -> FastAPI gateway)
router.post('/ai/demand-forecast', authenticate, authorize('farmer', 'admin'), validateBody(v.demandForecastSchema), intelCtrl.postDemandForecast);
router.get('/ai/demand-forecast', authenticate, intelCtrl.getDemandForecasts);
router.get('/ai/market-recommendations', authenticate, authorize('farmer', 'admin'), intelCtrl.getMarketRecommendations);
router.post('/ai/spoilage-prediction', authenticate, authorize('farmer', 'transporter', 'admin'), validateBody(v.spoilagePredictionSchema), intelCtrl.postSpoilagePrediction);
router.get('/ai/spoilage-predictions', authenticate, intelCtrl.getSpoilagePredictions);

// Logistics: Vehicles, Route Optimization, Shared Loads
router.post('/logistics/vehicles', authenticate, authorize('transporter', 'admin'), intelCtrl.postVehicle);
router.get('/logistics/vehicles', authenticate, authorize('transporter', 'admin'), intelCtrl.getVehicles);
router.post('/logistics/optimize-route', authenticate, authorize('transporter', 'farmer', 'admin'), intelCtrl.postOptimizeRoute);
router.get('/logistics/routes', authenticate, intelCtrl.getRoutePlans);
router.get('/logistics/routes/:id', authenticate, intelCtrl.getRoutePlan);
router.post('/logistics/shared-loads', authenticate, authorize('farmer', 'admin'), intelCtrl.postSharedLoad);
router.get('/logistics/shared-loads', authenticate, intelCtrl.getSharedLoads);
router.post('/logistics/shared-loads/:id/join', authenticate, authorize('farmer', 'admin'), intelCtrl.postJoinSharedLoad);
router.patch('/logistics/shared-loads/:id/status', authenticate, authorize('transporter', 'admin'), intelCtrl.patchSharedLoadStatus);

// Shipments
router.post('/shipments', authenticate, authorize('farmer', 'admin'), validateBody(v.shipmentCreateSchema), intelCtrl.postShipment);
router.get('/shipments', authenticate, intelCtrl.getShipments);
router.get('/shipments/:id', authenticate, intelCtrl.getShipment);
router.patch('/shipments/:id/status', authenticate, validateBody(v.shipmentStatusSchema), intelCtrl.patchShipmentStatus);
router.get('/shipments/:id/events', authenticate, intelCtrl.getShipmentEvents);

// Traceability (GET /:publicId/traceability is public for QR scanning)
router.post('/batches', authenticate, authorize('farmer', 'admin'), intelCtrl.postBatch);
router.get('/batches', authenticate, intelCtrl.getMyBatches);
router.get('/batches/:publicId/traceability', intelCtrl.getPublicTraceability);

// Notifications
router.get('/notifications', authenticate, intelCtrl.getNotifications);
router.patch('/notifications/:id/read', authenticate, intelCtrl.markNotificationRead);

// Analytics
router.get('/analytics/farmer', authenticate, authorize('farmer', 'admin'), intelCtrl.getFarmerAnalytics);
router.get('/analytics/transporter', authenticate, authorize('transporter', 'admin'), intelCtrl.getTransporterAnalytics);
router.get('/analytics/admin', authenticate, authorize('admin'), intelCtrl.getAdminAnalytics);
router.get('/audit-logs', authenticate, authorize('admin'), intelCtrl.getAuditLogs);

// AI Assistant
router.post('/assistant/chat', authenticate, intelCtrl.postAssistantChat);
router.get('/assistant/history', authenticate, intelCtrl.getAssistantHistory);

export default router;
