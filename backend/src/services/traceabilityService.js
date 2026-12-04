import crypto from 'crypto';
import QRCode from 'qrcode';
import { ProductBatch } from '../models/GovernanceModels.js';
import { Product } from '../models/ProductInventory.js';
import { FarmerProfile } from '../models/Profiles.js';
import { Shipment, ShipmentEvent } from '../models/Shipment.js';
import { Order } from '../models/Order.js';
import { AppError } from '../utils/apiResponse.js';
import { env } from '../config/env.js';

export async function createBatchRecord({ productId, orderId, shipmentId, farmerId, retailerId, quantity, storageNotes = '' }, session = null) {
  const product = await Product.findById(productId).session(session);
  if (!product) throw new AppError('Product not found for batch creation.', 404);

  const farmerProfile = await FarmerProfile.findOne({ userId: farmerId }).session(session);
  const publicId = `SRB-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
  const traceUrl = `${env.clientUrl}/traceability/${publicId}`;
  const qrCodeDataUrl = await QRCode.toDataURL(traceUrl, {
    width: 240,
    margin: 2,
    color: { dark: '#273124', light: '#FFFFFF' },
  });

  const [batch] = await ProductBatch.create(
    [
      {
        publicId,
        productId: product._id,
        orderId,
        shipmentId,
        farmerId,
        retailerId,
        productName: product.name,
        quantity,
        unit: product.unit,
        harvestDate: product.harvestDate,
        farmDisplayName: farmerProfile?.farmName || 'Registered SmartReach Farm',
        originLocation: `${product.farmLocation.city}, ${product.farmLocation.state}`,
        storageCondition: product.storageCondition,
        storageNotes,
        qrCodeDataUrl,
      },
    ],
    session ? { session } : undefined
  );

  return batch;
}

export async function getPublicBatchTraceability(publicId) {
  const batch = await ProductBatch.findOne({ publicId }).lean();
  if (!batch) throw new AppError('Traceability batch not found.', 404);

  let shipment = null;
  let events = [];

  if (batch.shipmentId) {
    shipment = await Shipment.findById(batch.shipmentId).select('status trackingCode origin destination estimatedDeliveryTime').lean();
    events = await ShipmentEvent.find({ shipmentId: batch.shipmentId })
      .select('status locationName note timestamp')
      .sort({ timestamp: 1 })
      .lean();
  } else if (batch.orderId) {
    const order = await Order.findById(batch.orderId).select('shipmentId status').lean();
    if (order?.shipmentId) {
      shipment = await Shipment.findById(order.shipmentId)
        .select('status trackingCode origin destination estimatedDeliveryTime')
        .lean();
      events = await ShipmentEvent.find({ shipmentId: order.shipmentId })
        .select('status locationName note timestamp')
        .sort({ timestamp: 1 })
        .lean();
    }
  }

  // Explicitly omit private user emails, phones, and internal IDs
  return {
    publicId: batch.publicId,
    productName: batch.productName,
    quantity: batch.quantity,
    unit: batch.unit,
    harvestDate: batch.harvestDate,
    farmDisplayName: batch.farmDisplayName,
    originLocation: batch.originLocation,
    storageCondition: batch.storageCondition,
    storageNotes: batch.storageNotes,
    deliveryStatus: shipment?.status || 'Order Recorded',
    trackingCode: shipment?.trackingCode || null,
    buyerConfirmed: batch.buyerConfirmed,
    buyerConfirmedAt: batch.buyerConfirmedAt,
    qrCodeDataUrl: batch.qrCodeDataUrl,
    shipmentHistory: events,
  };
}
