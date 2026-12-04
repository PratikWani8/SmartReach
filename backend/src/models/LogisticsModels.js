import mongoose from 'mongoose';

const routePlanSchema = new mongoose.Schema(
  {
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' },
    shipmentIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Shipment' }],
    stops: [
      {
        stopOrder: Number,
        label: String,
        stopType: { type: String, enum: ['depot', 'pickup', 'delivery'] },
        address: String,
        city: String,
        lat: Number,
        lng: Number,
        demandKg: Number,
        priority: String,
        estimatedArrivalMin: Number,
      },
    ],
    totalDistanceKm: { type: Number, required: true },
    estimatedDurationMin: { type: Number, required: true },
    capacityUtilizationPercent: { type: Number, required: true },
    estimatedCost: { type: Number, required: true },
    distanceSource: { type: String, default: 'OSRM / Haversine Estimate' },
    solverVersion: { type: String, default: 'ortools-vrp-1.0' },
  },
  { timestamps: true }
);

const sharedLoadParticipantSchema = new mongoose.Schema(
  {
    farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    shipmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shipment', required: true },
    productName: { type: String, required: true },
    quantityKg: { type: Number, required: true, min: 1 },
    pickupCity: { type: String, required: true },
    destinationCity: { type: String, required: true },
    allocatedCost: { type: Number, required: true },
    soloEstimatedCost: { type: Number, required: true },
    savingsAmount: { type: Number, required: true },
  },
  { _id: false }
);

const sharedLoadSchema = new mongoose.Schema(
  {
    loadCode: { type: String, required: true, unique: true, index: true },
    corridorName: { type: String, required: true },
    transporterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' },
    maxCapacityKg: { type: Number, required: true, min: 100 },
    currentLoadKg: { type: Number, default: 0 },
    compatibilityCategory: {
      type: String,
      enum: ['Ambient', 'Cool Dry', 'Refrigerated', 'Cold Chain'],
      default: 'Cool Dry',
    },
    departureWindowStart: { type: Date, required: true },
    departureWindowEnd: { type: Date, required: true },
    freshnessCutoff: { type: Date, required: true },
    originCenter: {
      city: String,
      lat: Number,
      lng: Number,
    },
    destinationCenter: {
      city: String,
      lat: Number,
      lng: Number,
    },
    status: {
      type: String,
      enum: ['open', 'matched', 'assigned', 'in_transit', 'completed', 'cancelled'],
      default: 'open',
      index: true,
    },
    totalEstimatedCost: { type: Number, default: 0 },
    estimatedSoloCostSum: { type: Number, default: 0 },
    estimatedSavingsPercent: { type: Number, default: 0 },
    participants: [sharedLoadParticipantSchema],
  },
  { timestamps: true }
);

export const RoutePlan = mongoose.model('RoutePlan', routePlanSchema);
export const SharedLoad = mongoose.model('SharedLoad', sharedLoadSchema);
