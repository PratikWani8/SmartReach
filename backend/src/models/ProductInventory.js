import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, index: true },
    category: {
      type: String,
      enum: ['Vegetables', 'Fruits', 'Grains', 'Dairy', 'Pulses', 'Herbs', 'Other'],
      required: true,
      index: true,
    },
    description: { type: String, default: '', trim: true },
    unit: {
      type: String,
      enum: ['kg', 'ton', 'crate', 'box', 'liter'],
      default: 'kg',
    },
    pricePerUnit: { type: Number, required: true, min: 0.01 },
    harvestDate: { type: Date, required: true },
    expectedExpiryDate: { type: Date, required: true, index: true },
    estimatedShelfLifeDays: { type: Number, required: true, min: 1 },
    farmLocation: {
      address: { type: String, required: true },
      city: { type: String, required: true, index: true },
      state: { type: String, default: 'Maharashtra' },
      coordinates: {
        lat: { type: Number, required: true },
        lng: { type: Number, required: true },
      },
    },
    storageCondition: {
      type: String,
      enum: ['Ambient', 'Cool Dry', 'Refrigerated', 'Cold Chain'],
      default: 'Cool Dry',
    },
    images: [{ type: String }],
    availabilityStatus: {
      type: String,
      enum: ['available', 'low_stock', 'out_of_stock', 'expired'],
      default: 'available',
      index: true,
    },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', description: 'text', 'farmLocation.city': 'text' });

const inventoryHistorySchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: ['initial', 'restock', 'reserve', 'release', 'fulfill', 'adjustment'],
      required: true,
    },
    delta: { type: Number, required: true },
    quantityAfter: { type: Number, required: true },
    note: { type: String, default: '' },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const inventorySchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, unique: true },
    farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    quantityAvailable: { type: Number, required: true, min: 0 },
    quantityReserved: { type: Number, default: 0, min: 0 },
    lowStockThreshold: { type: Number, default: 50, min: 0 },
    history: [inventoryHistorySchema],
  },
  { timestamps: true }
);

export const Product = mongoose.model('Product', productSchema);
export const Inventory = mongoose.model('Inventory', inventorySchema);
