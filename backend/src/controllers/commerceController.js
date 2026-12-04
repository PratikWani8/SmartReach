import { asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import * as inventoryService from '../services/inventoryService.js';
import * as orderService from '../services/orderService.js';
import { Inventory } from '../models/ProductInventory.js';

export const createProduct = asyncHandler(async (req, res) => {
  const product = await inventoryService.createProductWithInventory(req.user._id, req.body);
  sendSuccess(res, product, 'Produce added to inventory.', 201);
});

export const getProducts = asyncHandler(async (req, res) => {
  const result = await inventoryService.listProducts(req.query);
  sendSuccess(res, result);
});

export const getProduct = asyncHandler(async (req, res) => {
  const item = await inventoryService.getProductById(req.params.id);
  sendSuccess(res, item);
});

export const patchProduct = asyncHandler(async (req, res) => {
  const updated = await inventoryService.updateProduct(req.params.id, req.user, req.body);
  sendSuccess(res, updated, 'Product updated.');
});

export const removeProduct = asyncHandler(async (req, res) => {
  const result = await inventoryService.deleteProduct(req.params.id, req.user);
  sendSuccess(res, result, 'Product removed.');
});

export const getInventory = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { farmerId: req.user._id };
  const items = await Inventory.find(filter)
    .populate('productId')
    .sort({ updatedAt: -1 })
    .lean();
  sendSuccess(res, items);
});

export const patchInventory = asyncHandler(async (req, res) => {
  const inv = await inventoryService.adjustInventory(req.params.id, req.user, req.body);
  sendSuccess(res, inv, 'Inventory updated.');
});

export const getInventoryAlerts = asyncHandler(async (req, res) => {
  const alerts = await inventoryService.getInventoryAlerts(req.user);
  sendSuccess(res, alerts);
});

export const createOrder = asyncHandler(async (req, res) => {
  const order = await orderService.createOrder(req.user._id, req.body);
  sendSuccess(res, order, 'Order placed successfully.', 201);
});

export const getOrders = asyncHandler(async (req, res) => {
  const orders = await orderService.listOrders(req.user, req.query);
  sendSuccess(res, orders);
});

export const getOrder = asyncHandler(async (req, res) => {
  const order = await orderService.getOrderById(req.params.id, req.user);
  sendSuccess(res, order);
});

export const patchOrderStatus = asyncHandler(async (req, res) => {
  const order = await orderService.updateOrderStatus(req.params.id, req.user, req.body.status);
  sendSuccess(res, order, `Order status updated to ${req.body.status}.`);
});
