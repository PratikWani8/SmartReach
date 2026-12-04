import crypto from 'crypto';
import mongoose from 'mongoose';
import { Order } from '../models/Order.js';
import { Product, Inventory } from '../models/ProductInventory.js';
import { RetailerProfile } from '../models/Profiles.js';
import { Shipment, ShipmentEvent } from '../models/Shipment.js';
import { ProductBatch } from '../models/GovernanceModels.js';
import { AppError } from '../utils/apiResponse.js';
import { CITY_COORDINATES, estimateRoadDistanceKm } from '../utils/geo.js';
import { createNotification } from './notificationService.js';
import { createBatchRecord } from './traceabilityService.js';
import { emitToUser } from '../sockets/socketManager.js';

function resolveDeliveryCoords(deliveryAddress = {}, retailerProfile) {
  const city = deliveryAddress.city || retailerProfile?.businessLocation?.split(',')[0]?.trim() || 'Mumbai';
  const coords =
    deliveryAddress.coordinates?.lat && deliveryAddress.coordinates?.lng
      ? deliveryAddress.coordinates
      : CITY_COORDINATES[city] || retailerProfile?.coordinates || { lat: 19.076, lng: 72.8777 };

  return {
    address: deliveryAddress.address || retailerProfile?.address || `${city} Retail Hub`,
    city,
    state: deliveryAddress.state || 'Maharashtra',
    coordinates: coords,
  };
}

export async function createOrder(retailerId, data) {
  const session = await mongoose.startSession();
  let createdOrder;
  let primaryProduct;

  try {
    await session.withTransaction(async () => {
      const retailerProfile = await RetailerProfile.findOne({ userId: retailerId }).session(session);
      const resolvedAddress = resolveDeliveryCoords(data.deliveryAddress, retailerProfile);

      if (!data.items || data.items.length === 0) {
        throw new AppError('Order must contain at least one item.', 400);
      }

      const orderItems = [];
      let totalAmount = 0;
      let farmerId = null;

      for (const reqItem of data.items) {
        const product = await Product.findById(reqItem.productId).session(session);
        if (!product) throw new AppError('One or more requested products were not found.', 404);
        if (farmerId && farmerId.toString() !== product.farmerId.toString()) {
          throw new AppError('All items in a single order must belong to the same farmer.', 400);
        }
        farmerId = product.farmerId;
        if (!primaryProduct) primaryProduct = product;

        const qty = Number(reqItem.quantity);
        if (qty <= 0) throw new AppError('Order quantity must be positive.', 400);

        const inventory = await Inventory.findOne({ productId: product._id }).session(session);
        if (!inventory || inventory.quantityAvailable < qty) {
          throw new AppError(
            `Insufficient inventory for ${product.name}. Available: ${inventory?.quantityAvailable ?? 0} ${product.unit}.`,
            409
          );
        }

        inventory.quantityAvailable -= qty;
        inventory.quantityReserved += qty;
        inventory.history.push({
          action: 'reserve',
          delta: -qty,
          quantityAfter: inventory.quantityAvailable,
          note: 'Reserved by new buyer order',
          actorId: retailerId,
        });
        await inventory.save({ session });

        if (inventory.quantityAvailable <= 0) product.availabilityStatus = 'out_of_stock';
        else if (inventory.quantityAvailable <= inventory.lowStockThreshold) product.availabilityStatus = 'low_stock';
        await product.save({ session });

        const subtotal = Math.round(qty * product.pricePerUnit * 100) / 100;
        totalAmount += subtotal;
        orderItems.push({
          productId: product._id,
          productName: product.name,
          quantity: qty,
          unit: product.unit,
          unitPrice: product.pricePerUnit,
          subtotal,
        });
      }

      const orderNumber = `ORD-${Date.now().toString(36).toUpperCase()}-${crypto
        .randomBytes(2)
        .toString('hex')
        .toUpperCase()}`;

      const [order] = await Order.create(
        [
          {
            orderNumber,
            retailerId,
            farmerId,
            items: orderItems,
            totalAmount: Math.round(totalAmount * 100) / 100,
            status: 'pending',
            deliveryAddress: resolvedAddress,
            requestedDeliveryDate: new Date(data.requestedDeliveryDate || Date.now() + 2 * 86400000),
            notes: data.notes || '',
          },
        ],
        { session }
      );

      const batch = await createBatchRecord(
        {
          productId: primaryProduct._id,
          orderId: order._id,
          farmerId,
          retailerId,
          quantity: orderItems.reduce((acc, i) => acc + i.quantity, 0),
          storageNotes: `Ordered for delivery to ${resolvedAddress.city}`,
        },
        session
      );

      order.batchId = batch._id;
      await order.save({ session });
      createdOrder = order;
    });
  } finally {
    await session.endSession();
  }

  await createNotification({
    userId: createdOrder.farmerId,
    type: 'order_received',
    title: `New order ${createdOrder.orderNumber}`,
    message: `Order for ${createdOrder.items.map((i) => `${i.quantity} ${i.unit} ${i.productName}`).join(', ')} received.`,
    severity: 'info',
    link: '/dashboard/farmer/orders',
  });

  emitToUser(createdOrder.farmerId, 'order:updated', createdOrder);
  return Order.findById(createdOrder._id)
    .populate('farmerId', 'name email phone')
    .populate('retailerId', 'name email phone')
    .populate('batchId');
}

export async function listOrders(user, query = {}) {
  const filter = {};
  if (user.role === 'farmer') filter.farmerId = user._id;
  else if (user.role === 'retailer') filter.retailerId = user._id;
  if (query.status) filter.status = query.status;

  const page = Number(query.page || 1);
  const limit = Number(query.limit || 25);
  const [items, total] = await Promise.all([
    Order.find(filter)
      .populate('farmerId', 'name phone')
      .populate('retailerId', 'name phone')
      .populate('batchId', 'publicId qrCodeDataUrl buyerConfirmed')
      .populate('shipmentId', 'trackingCode status estimatedDeliveryTime')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Order.countDocuments(filter),
  ]);

  return {
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}

export async function getOrderById(orderId, user) {
  const order = await Order.findById(orderId)
    .populate('farmerId', 'name phone')
    .populate('retailerId', 'name phone')
    .populate('batchId')
    .populate('shipmentId')
    .lean();

  if (!order) throw new AppError('Order not found.', 404);
  if (
    user.role !== 'admin' &&
    order.farmerId?._id?.toString() !== user._id.toString() &&
    order.retailerId?._id?.toString() !== user._id.toString()
  ) {
    throw new AppError('Not authorized to view this order.', 403);
  }
  return order;
}

export async function updateOrderStatus(orderId, user, nextStatus) {
  const session = await mongoose.startSession();
  let updatedOrder;
  let createdShipment = null;

  try {
    await session.withTransaction(async () => {
      const order = await Order.findById(orderId).session(session);
      if (!order) throw new AppError('Order not found.', 404);

      const isFarmer = order.farmerId.toString() === user._id.toString();
      const isRetailer = order.retailerId.toString() === user._id.toString();
      const isAdmin = user.role === 'admin';

      if (!isFarmer && !isRetailer && !isAdmin) {
        throw new AppError('Not authorized to update this order.', 403);
      }

      if (['confirmed', 'rejected'].includes(nextStatus) && !isFarmer && !isAdmin) {
        throw new AppError('Only the farmer or admin can confirm or reject orders.', 403);
      }
      if (nextStatus === 'cancelled' && !isRetailer && !isAdmin) {
        throw new AppError('Only the buyer or admin can cancel orders.', 403);
      }
      if (nextStatus === 'delivered' && !isRetailer && !isAdmin && !isFarmer) {
        throw new AppError('Not authorized to confirm delivery.', 403);
      }

      if (nextStatus === 'rejected' || nextStatus === 'cancelled') {
        if (order.status !== 'pending' && order.status !== 'confirmed') {
          throw new AppError(`Cannot ${nextStatus} an order in ${order.status} status.`, 400);
        }
        // Release reserved inventory back to available
        for (const item of order.items) {
          const inv = await Inventory.findOne({ productId: item.productId }).session(session);
          if (inv) {
            const releaseQty = Math.min(inv.quantityReserved, item.quantity);
            inv.quantityReserved -= releaseQty;
            inv.quantityAvailable += releaseQty;
            inv.history.push({
              action: 'release',
              delta: releaseQty,
              quantityAfter: inv.quantityAvailable,
              note: `Order ${order.orderNumber} ${nextStatus}`,
              actorId: user._id,
            });
            await inv.save({ session });
            const prod = await Product.findById(item.productId).session(session);
            if (prod) {
              prod.availabilityStatus =
                inv.quantityAvailable <= inv.lowStockThreshold ? 'low_stock' : 'available';
              await prod.save({ session });
            }
          }
        }
      }

      if (nextStatus === 'confirmed' && order.status === 'pending') {
        const firstProduct = await Product.findById(order.items[0].productId).session(session);
        const totalKg = order.items.reduce((sum, i) => sum + i.quantity, 0);
        const distKm = estimateRoadDistanceKm(
          firstProduct.farmLocation.coordinates.lat,
          firstProduct.farmLocation.coordinates.lng,
          order.deliveryAddress.coordinates.lat,
          order.deliveryAddress.coordinates.lng
        );

        const trackingCode = `SHP-${Date.now().toString(36).toUpperCase()}-${crypto
          .randomBytes(2)
          .toString('hex')
          .toUpperCase()}`;

        const daysUntilExpiry = (new Date(firstProduct.expectedExpiryDate).getTime() - Date.now()) / 86400000;
        const priority = daysUntilExpiry <= 2 ? 'urgent' : daysUntilExpiry <= 4 ? 'high' : 'normal';

        const [shipment] = await Shipment.create(
          [
            {
              trackingCode,
              orderId: order._id,
              farmerId: order.farmerId,
              retailerId: order.retailerId,
              origin: {
                address: firstProduct.farmLocation.address,
                city: firstProduct.farmLocation.city,
                coordinates: firstProduct.farmLocation.coordinates,
              },
              destination: {
                address: order.deliveryAddress.address,
                city: order.deliveryAddress.city,
                coordinates: order.deliveryAddress.coordinates,
              },
              totalWeightKg: totalKg,
              productSummary: order.items.map((i) => `${i.quantity} ${i.unit} ${i.productName}`).join(', '),
              storageRequirement: firstProduct.storageCondition,
              status: 'Confirmed',
              priority,
              freshnessDeadline: firstProduct.expectedExpiryDate,
              estimatedDistanceKm: distKm,
              estimatedDurationMin: Math.max(30, Math.round((distKm / 48) * 60)),
              estimatedCost: Math.round((25 + distKm * 1.45) * 100) / 100,
              estimatedDeliveryTime: new Date(Date.now() + Math.max(120, (distKm / 45) * 60) * 60000),
            },
          ],
          { session }
        );

        await ShipmentEvent.create(
          [
            {
              shipmentId: shipment._id,
              status: 'Confirmed',
              locationName: firstProduct.farmLocation.city,
              coordinates: firstProduct.farmLocation.coordinates,
              note: `Order ${order.orderNumber} confirmed by farmer; ready for transporter assignment.`,
              updatedBy: user._id,
            },
          ],
          { session }
        );

        order.shipmentId = shipment._id;
        createdShipment = shipment;

        if (order.batchId) {
          await ProductBatch.findByIdAndUpdate(order.batchId, { shipmentId: shipment._id }, { session });
        }
      }

      if (nextStatus === 'delivered') {
        for (const item of order.items) {
          const inv = await Inventory.findOne({ productId: item.productId }).session(session);
          if (inv) {
            const fulfillQty = Math.min(inv.quantityReserved, item.quantity);
            inv.quantityReserved -= fulfillQty;
            inv.history.push({
              action: 'fulfill',
              delta: 0,
              quantityAfter: inv.quantityAvailable,
              note: `Order ${order.orderNumber} delivered`,
              actorId: user._id,
            });
            await inv.save({ session });
          }
        }
        if (order.batchId) {
          await ProductBatch.findByIdAndUpdate(
            order.batchId,
            { buyerConfirmed: true, buyerConfirmedAt: new Date() },
            { session }
          );
        }
        if (order.shipmentId) {
          await Shipment.findByIdAndUpdate(order.shipmentId, { status: 'Delivered' }, { session });
          await ShipmentEvent.create(
            [
              {
                shipmentId: order.shipmentId,
                status: 'Delivered',
                locationName: order.deliveryAddress.city,
                note: 'Delivery confirmed by buyer.',
                updatedBy: user._id,
              },
            ],
            { session }
          );
        }
      }

      order.status = nextStatus;
      await order.save({ session });
      updatedOrder = order;
    });
  } finally {
    await session.endSession();
  }

  if (nextStatus === 'confirmed') {
    await createNotification({
      userId: updatedOrder.retailerId,
      type: 'order_accepted',
      title: `Order ${updatedOrder.orderNumber} confirmed`,
      message: `Farmer accepted your order. Shipment ${createdShipment?.trackingCode} is awaiting carrier pickup.`,
      severity: 'success',
      link: '/dashboard/retailer/orders',
    });
  }

  emitToUser(updatedOrder.farmerId, 'order:updated', updatedOrder);
  emitToUser(updatedOrder.retailerId, 'order:updated', updatedOrder);

  return getOrderById(updatedOrder._id, user);
}
