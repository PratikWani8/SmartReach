import mongoose from 'mongoose';

const coordinatesSchema = new mongoose.Schema(
  {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  { _id: false }
);

const farmerProfileSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    farmName: { type: String, required: true, trim: true },
    farmLocation: { type: String, required: true, trim: true },
    farmSizeAcres: { type: Number, min: 0 },
    address: { type: String, required: true, trim: true },
    coordinates: {
      type: coordinatesSchema,
      default: { lat: 19.9975, lng: 73.7898 },
    },
    primaryCrops: [{ type: String }],
  },
  { timestamps: true }
);

const retailerProfileSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    businessName: { type: String, required: true, trim: true },
    businessLocation: { type: String, required: true, trim: true },
    businessType: {
      type: String,
      enum: ['Retailer', 'Wholesaler', 'Supermarket', 'Distributor', 'NGO'],
      default: 'Retailer',
    },
    address: { type: String, default: '' },
    coordinates: {
      type: coordinatesSchema,
      default: { lat: 19.076, lng: 72.8777 },
    },
  },
  { timestamps: true }
);

const transporterProfileSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    companyName: { type: String, required: true, trim: true },
    operatingLocations: [{ type: String }],
    licenseNumber: { type: String, default: '' },
    baseCoordinates: {
      type: coordinatesSchema,
      default: { lat: 19.5, lng: 73.5 },
    },
    completedDeliveries: { type: Number, default: 0 },
    totalDistanceKm: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const FarmerProfile = mongoose.model('FarmerProfile', farmerProfileSchema);
export const RetailerProfile = mongoose.model('RetailerProfile', retailerProfileSchema);
export const TransporterProfile = mongoose.model('TransporterProfile', transporterProfileSchema);
