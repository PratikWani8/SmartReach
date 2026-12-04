import mongoose from 'mongoose';

const vehicleSchema = new mongoose.Schema(
  {
    transporterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    registrationNumber: { type: String, required: true, unique: true, trim: true },
    vehicleType: {
      type: String,
      enum: ['Pickup Truck', 'Mini Van', 'Refrigerated Van', 'Medium Truck', 'Heavy Reefer'],
      required: true,
    },
    capacityKg: { type: Number, required: true, min: 100 },
    refrigerated: { type: Boolean, default: false },
    costPerKm: { type: Number, default: 1.4, min: 0.1 },
    fuelEfficiencyKmPerL: { type: Number, default: 8.5 },
    availabilityStatus: {
      type: String,
      enum: ['available', 'assigned', 'maintenance'],
      default: 'available',
      index: true,
    },
    currentCity: { type: String, default: 'Pune' },
    currentCoordinates: {
      lat: { type: Number, default: 18.5204 },
      lng: { type: Number, default: 73.8567 },
    },
  },
  { timestamps: true }
);

export const Vehicle = mongoose.model('Vehicle', vehicleSchema);
