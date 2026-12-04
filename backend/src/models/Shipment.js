import mongoose from 'mongoose';

const shipmentSchema = new mongoose.Schema(
  {
    trackingCode: { type: String, required: true, unique: true, index: true },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', index: true },
    farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    retailerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    transporterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' },
    sharedLoadId: { type: mongoose.Schema.Types.ObjectId, ref: 'SharedLoad', index: true },
    routePlanId: { type: mongoose.Schema.Types.ObjectId, ref: 'RoutePlan' },
    origin: {
      address: { type: String, required: true },
      city: { type: String, required: true },
      coordinates: {
        lat: { type: Number, required: true },
        lng: { type: Number, required: true },
      },
    },
    destination: {
      address: { type: String, required: true },
      city: { type: String, required: true },
      coordinates: {
        lat: { type: Number, required: true },
        lng: { type: Number, required: true },
      },
    },
    totalWeightKg: { type: Number, required: true, min: 1 },
    productSummary: { type: String, required: true },
    storageRequirement: {
      type: String,
      enum: ['Ambient', 'Cool Dry', 'Refrigerated', 'Cold Chain'],
      default: 'Cool Dry',
    },
    status: {
      type: String,
      enum: [
        'Pending',
        'Confirmed',
        'Assigned',
        'Picked Up',
        'In Transit',
        'Arriving Soon',
        'Delivered',
        'Cancelled',
      ],
      default: 'Pending',
      index: true,
    },
    priority: {
      type: String,
      enum: ['normal', 'high', 'urgent'],
      default: 'normal',
    },
    freshnessDeadline: { type: Date },
    estimatedDistanceKm: { type: Number, default: 0 },
    estimatedDurationMin: { type: Number, default: 0 },
    estimatedCost: { type: Number, default: 0 },
    estimatedDeliveryTime: { type: Date },
    currentLocation: {
      lat: { type: Number },
      lng: { type: Number },
      updatedAt: { type: Date },
      source: {
        type: String,
        enum: ['driver_update', 'browser_gps', 'hub_checkin'],
        default: 'driver_update',
      },
    },
  },
  { timestamps: true }
);

const shipmentEventSchema = new mongoose.Schema(
  {
    shipmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shipment', required: true, index: true },
    status: { type: String, required: true },
    locationName: { type: String, default: '' },
    coordinates: {
      lat: { type: Number },
      lng: { type: Number },
    },
    note: { type: String, default: '' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const Shipment = mongoose.model('Shipment', shipmentSchema);
export const ShipmentEvent = mongoose.model('ShipmentEvent', shipmentEventSchema);
