import mongoose from 'mongoose';

const marketDemandSchema = new mongoose.Schema(
  {
    marketName: { type: String, required: true, index: true },
    city: { type: String, required: true, index: true },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    productName: { type: String, required: true, index: true },
    category: { type: String, required: true },
    historicalVolumeKg: { type: Number, required: true },
    averagePricePerKg: { type: Number, required: true },
    season: { type: String, default: 'All' },
    isBaselineReference: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const demandForecastSchema = new mongoose.Schema(
  {
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    productName: { type: String, required: true, index: true },
    category: { type: String, required: true },
    forecastPeriodDays: { type: Number, default: 7 },
    marketForecasts: [
      {
        marketName: String,
        city: String,
        predictedDemandKg: Number,
        currentSupplyKg: Number,
        trend: { type: String, enum: ['rising', 'stable', 'declining'] },
        confidenceScore: Number,
        estimatedPricePerKg: Number,
      },
    ],
    topMarket: { type: String },
    recommendation: { type: String },
    importantFactors: [{ factor: String, impact: String }],
    modelVersion: { type: String, required: true },
    isBaselineEstimate: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const spoilagePredictionSchema = new mongoose.Schema(
  {
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', index: true },
    productName: { type: String, required: true },
    spoilageRiskPercent: { type: Number, required: true, min: 0, max: 100 },
    remainingShelfLifeDays: { type: Number, required: true },
    freshnessCategory: {
      type: String,
      enum: ['Fresh', 'Moderate', 'High Risk', 'Critical'],
      required: true,
    },
    riskFactors: [{ type: String }],
    recommendedAction: { type: String, required: true },
    isEstimateOnly: { type: Boolean, default: true },
    disclaimer: {
      type: String,
      default: 'Software-based risk estimate from user-reported metadata; not a physical sensor reading.',
    },
    modelVersion: { type: String, required: true },
  },
  { timestamps: true }
);

export const MarketDemand = mongoose.model('MarketDemand', marketDemandSchema);
export const DemandForecast = mongoose.model('DemandForecast', demandForecastSchema);
export const SpoilagePrediction = mongoose.model('SpoilagePrediction', spoilagePredictionSchema);
