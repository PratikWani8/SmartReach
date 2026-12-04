import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: [
        'order_received',
        'order_accepted',
        'shipment_assigned',
        'shipment_picked_up',
        'delivery_completed',
        'low_stock',
        'expiry_warning',
        'high_spoilage_risk',
        'market_opportunity',
        'shared_transport',
        'route_updated',
      ],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    severity: {
      type: String,
      enum: ['info', 'warning', 'critical', 'success'],
      default: 'info',
    },
    read: { type: Boolean, default: false, index: true },
    link: { type: String, default: '' },
  },
  { timestamps: true }
);

const productBatchSchema = new mongoose.Schema(
  {
    publicId: { type: String, required: true, unique: true, index: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    shipmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shipment' },
    farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    retailerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    productName: { type: String, required: true },
    quantity: { type: Number, required: true },
    unit: { type: String, required: true },
    harvestDate: { type: Date, required: true },
    farmDisplayName: { type: String, required: true },
    originLocation: { type: String, required: true },
    storageCondition: { type: String, required: true },
    storageNotes: { type: String, default: '' },
    buyerConfirmed: { type: Boolean, default: false },
    buyerConfirmedAt: { type: Date },
    qrCodeDataUrl: { type: String, required: true },
  },
  { timestamps: true }
);

const aiInteractionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    role: { type: String, required: true },
    prompt: { type: String, required: true },
    response: { type: String, required: true },
    dataSourceNote: { type: String, default: 'SmartReach MongoDB Operational Records' },
    provider: { type: String, default: 'local-grounded' },
  },
  { timestamps: true }
);

const auditLogSchema = new mongoose.Schema(
  {
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    actorRole: { type: String },
    action: { type: String, required: true, index: true },
    resourceType: { type: String, required: true },
    resourceId: { type: String },
    metadata: { type: mongoose.Schema.Types.Mixed },
    ipAddress: { type: String },
  },
  { timestamps: true }
);

export const Notification = mongoose.model('Notification', notificationSchema);
export const ProductBatch = mongoose.model('ProductBatch', productBatchSchema);
export const AIInteraction = mongoose.model('AIInteraction', aiInteractionSchema);
export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
