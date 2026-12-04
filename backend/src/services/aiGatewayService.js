import axios from 'axios';
import { env } from '../config/env.js';
import { DemandForecast, MarketDemand, SpoilagePrediction } from '../models/AIModels.js';
import { Product } from '../models/ProductInventory.js';
import { AppError } from '../utils/apiResponse.js';
import { estimateRoadDistanceKm } from '../utils/geo.js';
import { createNotification } from './notificationService.js';

export const aiClient = axios.create({
  baseURL: env.aiServiceUrl,
  timeout: env.aiServiceTimeoutMs,
});

async function fetchWeatherSummary(lat, lng) {
  try {
    const res = await axios.get(env.weatherApiUrl, {
      params: {
        latitude: lat,
        longitude: lng,
        current: 'temperature_2m,relative_humidity_2m',
      },
      timeout: 3500,
    });
    return {
      ambientTempC: res.data?.current?.temperature_2m ?? 28,
      humidityPercent: res.data?.current?.relative_humidity_2m ?? 62,
      weatherSource: 'open-meteo',
    };
  } catch {
    return { ambientTempC: 28, humidityPercent: 62, weatherSource: 'regional-default' };
  }
}

export async function generateDemandForecast(user, input) {
  const { productName, category, forecastPeriodDays = 7, markets, month, season } = input;

  const marketRef = await MarketDemand.find({
    ...(productName ? { productName: new RegExp(productName, 'i') } : {}),
  }).lean();

  let responseData;
  try {
    const payload = {
      product_name: productName,
      category: category || 'Vegetables',
      forecast_period_days: Number(forecastPeriodDays),
      markets:
        markets && markets.length
          ? markets
          : marketRef.length
            ? [...new Set(marketRef.map((m) => m.city))]
            : ['Mumbai', 'Pune', 'Nagpur', 'Nashik'],
      month: month || new Date().getMonth() + 1,
      season: season || 'Winter',
      historical_records: marketRef.map((m) => ({
        city: m.city,
        market_name: m.marketName,
        historical_volume_kg: m.historicalVolumeKg,
        average_price_per_kg: m.averagePricePerKg,
      })),
    };
    const res = await aiClient.post('/api/demand/forecast', payload);
    responseData = res.data;
  } catch (err) {
    throw new AppError(
      `AI demand service unavailable: ${err.response?.data?.detail || err.message}`,
      503
    );
  }

  const saved = await DemandForecast.create({
    requestedBy: user._id,
    productName,
    category: category || 'Vegetables',
    forecastPeriodDays: Number(forecastPeriodDays),
    marketForecasts: responseData.market_forecasts.map((m) => ({
      marketName: m.market_name,
      city: m.city,
      predictedDemandKg: m.predicted_demand_kg,
      currentSupplyKg: m.current_supply_kg,
      trend: m.trend,
      confidenceScore: m.confidence_score,
      estimatedPricePerKg: m.estimated_price_per_kg,
    })),
    topMarket: responseData.top_market,
    recommendation: responseData.recommendation,
    importantFactors: responseData.important_factors,
    modelVersion: responseData.model_version,
    isBaselineEstimate: Boolean(responseData.is_baseline_estimate),
  });

  return saved;
}

export async function listDemandForecasts(user) {
  const filter = user.role === 'admin' ? {} : { requestedBy: user._id };
  return DemandForecast.find(filter).sort({ createdAt: -1 }).limit(20).lean();
}

export async function generateSpoilagePrediction(user, input) {
  let product = null;
  if (input.productId) {
    product = await Product.findById(input.productId);
    if (!product) throw new AppError('Product not found.', 404);
  }

  const productName = input.productName || product?.name || 'Tomatoes';
  const category = input.category || product?.category || 'Vegetables';
  const harvestDate = new Date(input.harvestDate || product?.harvestDate || Date.now() - 2 * 86400000);
  const shelfLifeDays = Number(input.estimatedShelfLifeDays || product?.estimatedShelfLifeDays || 7);
  const storageCondition = input.storageCondition || product?.storageCondition || 'Cool Dry';
  const transitHours = Number(input.transitDurationHours ?? 6);
  const coords = product?.farmLocation?.coordinates || { lat: 19.9975, lng: 73.7898 };
  const weather = await fetchWeatherSummary(coords.lat, coords.lng);

  let aiRes;
  try {
    const res = await aiClient.post('/api/spoilage/predict', {
      product_name: productName,
      category,
      days_since_harvest: Math.max(0, (Date.now() - harvestDate.getTime()) / 86400000),
      estimated_shelf_life_days: shelfLifeDays,
      storage_condition: storageCondition,
      transit_duration_hours: transitHours,
      ambient_temp_c: input.ambientTempC ?? weather.ambientTempC,
      humidity_percent: input.humidityPercent ?? weather.humidityPercent,
    });
    aiRes = res.data;
  } catch (err) {
    throw new AppError(
      `AI spoilage service unavailable: ${err.response?.data?.detail || err.message}`,
      503
    );
  }

  const saved = await SpoilagePrediction.create({
    requestedBy: user._id,
    productId: product?._id,
    productName,
    spoilageRiskPercent: aiRes.spoilage_risk_percent,
    remainingShelfLifeDays: aiRes.remaining_shelf_life_days,
    freshnessCategory: aiRes.freshness_category,
    riskFactors: aiRes.risk_factors,
    recommendedAction: aiRes.recommended_action,
    isEstimateOnly: true,
    disclaimer: aiRes.disclaimer,
    modelVersion: aiRes.model_version,
  });

  if (['High Risk', 'Critical'].includes(saved.freshnessCategory)) {
    await createNotification({
      userId: product?.farmerId || user._id,
      type: 'high_spoilage_risk',
      title: `${saved.freshnessCategory} spoilage alert: ${productName}`,
      message: `Estimated remaining shelf life: ${saved.remainingShelfLifeDays} days (${saved.spoilageRiskPercent}% risk). ${saved.recommendedAction}`,
      severity: saved.freshnessCategory === 'Critical' ? 'critical' : 'warning',
      link: '/dashboard/farmer/spoilage',
    });
  }

  return saved;
}

export async function listSpoilagePredictions(user) {
  const filter = user.role === 'admin' ? {} : { requestedBy: user._id };
  return SpoilagePrediction.find(filter).sort({ createdAt: -1 }).limit(30).lean();
}

export async function getMarketRecommendations(user, { productId, productName, quantityKg }) {
  let product = null;
  if (productId) {
    product = await Product.findById(productId).lean();
  } else {
    product = await Product.findOne({ farmerId: user._id }).sort({ createdAt: -1 }).lean();
  }

  const targetProduct = productName || product?.name || 'Tomatoes';
  const targetCategory = product?.category || 'Vegetables';
  const qty = Number(quantityKg || 500);
  const originCoords = product?.farmLocation?.coordinates || { lat: 19.9975, lng: 73.7898 };

  const markets = await MarketDemand.find({
    $or: [
      { productName: new RegExp(targetProduct, 'i') },
      { category: targetCategory },
    ],
  }).lean();

  const candidateMarkets = (markets.length ? markets : [
    { marketName: 'Mumbai Vashi APMC', city: 'Mumbai', coordinates: { lat: 19.076, lng: 72.8777 }, historicalVolumeKg: 1400, averagePricePerKg: 34 },
    { marketName: 'Pune Market Yard', city: 'Pune', coordinates: { lat: 18.5204, lng: 73.8567 }, historicalVolumeKg: 950, averagePricePerKg: 30 },
    { marketName: 'Nagpur Kalamna Hub', city: 'Nagpur', coordinates: { lat: 21.1458, lng: 79.0882 }, historicalVolumeKg: 780, averagePricePerKg: 29 },
    { marketName: 'Nashik Regional Mandi', city: 'Nashik', coordinates: { lat: 19.9975, lng: 73.7898 }, historicalVolumeKg: 620, averagePricePerKg: 24 },
  ]).map((m) => {
    const distKm = estimateRoadDistanceKm(
      originCoords.lat,
      originCoords.lng,
      m.coordinates.lat,
      m.coordinates.lng
    );
    return {
      market_name: m.marketName,
      city: m.city,
      distance_km: Math.max(5, distKm),
      estimated_price_per_kg: m.averagePricePerKg,
      predicted_demand_kg: m.historicalVolumeKg,
      estimated_delivery_hours: Math.max(1, Math.round((distKm / 45) * 10) / 10),
    };
  });

  const remainingDays = product
    ? Math.max(0.5, (new Date(product.expectedExpiryDate).getTime() - Date.now()) / 86400000)
    : 5;

  try {
    const res = await aiClient.post('/api/market/recommend', {
      product_name: targetProduct,
      available_quantity_kg: qty,
      remaining_shelf_life_days: remainingDays,
      markets: candidateMarkets,
    });
    return res.data;
  } catch (err) {
    throw new AppError(
      `AI market matching service unavailable: ${err.response?.data?.detail || err.message}`,
      503
    );
  }
}

export async function callRouteOptimization(payload) {
  try {
    const res = await aiClient.post('/api/optimization/route', payload);
    return res.data;
  } catch (err) {
    throw new AppError(
      `Route optimization service unavailable: ${err.response?.data?.detail || err.message}`,
      503
    );
  }
}
