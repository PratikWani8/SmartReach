import { User } from '../models/User.js';
import { Product, Inventory } from '../models/ProductInventory.js';
import { Order } from '../models/Order.js';
import { Shipment } from '../models/Shipment.js';
import { Vehicle } from '../models/Vehicle.js';
import { SharedLoad } from '../models/LogisticsModels.js';
import { DemandForecast, SpoilagePrediction, MarketDemand } from '../models/AIModels.js';

export async function getFarmerAnalytics(farmerId) {
  const [products, inventories, orders, shipments, forecasts, spoilages, sharedLoads] = await Promise.all([
    Product.find({ farmerId }).lean(),
    Inventory.find({ farmerId }).lean(),
    Order.find({ farmerId }).lean(),
    Shipment.find({ farmerId }).lean(),
    DemandForecast.find({ requestedBy: farmerId }).sort({ createdAt: -1 }).limit(5).lean(),
    SpoilagePrediction.find({ requestedBy: farmerId }).sort({ createdAt: -1 }).limit(10).lean(),
    SharedLoad.find({ 'participants.farmerId': farmerId }).lean(),
  ]);

  const totalInventoryQty = inventories.reduce((sum, i) => sum + i.quantityAvailable, 0);
  const completedOrders = orders.filter((o) => o.status === 'delivered');
  const confirmedOrBetter = orders.filter((o) => ['confirmed', 'in_transit', 'delivered'].includes(o.status));
  const totalRevenue = Math.round(confirmedOrBetter.reduce((s, o) => s + o.totalAmount, 0) * 100) / 100;

  // Inventory distribution by category
  const invMap = new Map(inventories.map((i) => [i.productId.toString(), i.quantityAvailable]));
  const categoryDist = {};
  for (const p of products) {
    categoryDist[p.category] = (categoryDist[p.category] || 0) + (invMap.get(p._id.toString()) || 0);
  }

  // Monthly revenue series from actual orders
  const monthlyRevenue = {};
  for (const o of confirmedOrBetter) {
    const label = new Date(o.createdAt).toLocaleString('en-US', { month: 'short', day: 'numeric' });
    monthlyRevenue[label] = (monthlyRevenue[label] || 0) + o.totalAmount;
  }

  const transportSavings = sharedLoads.reduce((acc, load) => {
    const mine = load.participants.filter((p) => p.farmerId?.toString() === farmerId.toString());
    return acc + mine.reduce((s, m) => s + (m.savingsAmount || 0), 0);
  }, 0);

  return {
    summary: {
      totalProducts: products.length,
      availableInventoryQty: totalInventoryQty,
      totalOrders: orders.length,
      completedSales: completedOrders.length,
      revenue: totalRevenue,
      spoilageAlertsCount: spoilages.filter((s) => ['High Risk', 'Critical'].includes(s.freshnessCategory)).length,
      estimatedTransportSavings: Math.round(transportSavings * 100) / 100,
    },
    charts: {
      inventoryDistribution: Object.entries(categoryDist).map(([category, quantity]) => ({ category, quantity })),
      revenueSeries: Object.entries(monthlyRevenue).map(([date, revenue]) => ({ date, revenue })),
      demandSeries: forecasts[0]?.marketForecasts || [],
    },
    latestSpoilage: spoilages.slice(0, 5),
    activeShipments: shipments.filter((s) => !['Delivered', 'Cancelled'].includes(s.status)).length,
  };
}

export async function getTransporterAnalytics(transporterId) {
  const [shipments, vehicles, sharedLoads] = await Promise.all([
    Shipment.find({ transporterId }).lean(),
    Vehicle.find({ transporterId }).lean(),
    SharedLoad.find({ transporterId }).lean(),
  ]);

  const completed = shipments.filter((s) => s.status === 'Delivered');
  const active = shipments.filter((s) => !['Delivered', 'Cancelled'].includes(s.status));
  const totalDistanceKm = Math.round(shipments.reduce((s, sh) => s + (sh.estimatedDistanceKm || 0), 0) * 10) / 10;
  const totalCapacityKg = vehicles.reduce((s, v) => s + v.capacityKg, 0);
  const currentLoadKg = active.reduce((s, sh) => s + sh.totalWeightKg, 0);
  const avgFuelKmPerL = vehicles[0]?.fuelEfficiencyKmPerL || 8.5;
  const estimatedFuelCost = Math.round(((totalDistanceKm / avgFuelKmPerL) * 1.15) * 100) / 100;

  const statusCounts = {};
  for (const s of shipments) {
    statusCounts[s.status] = (statusCounts[s.status] || 0) + 1;
  }

  return {
    summary: {
      activeShipments: active.length,
      completedDeliveries: completed.length,
      totalVehicles: vehicles.length,
      availableCapacityKg: Math.max(0, totalCapacityKg - currentLoadKg),
      distanceCoveredKm: totalDistanceKm,
      estimatedFuelCost,
      utilizationPercent: totalCapacityKg > 0 ? Math.min(100, Math.round((currentLoadKg / totalCapacityKg) * 100)) : 0,
      sharedLoadsHandled: sharedLoads.length,
    },
    charts: {
      shipmentStatus: Object.entries(statusCounts).map(([status, count]) => ({ status, count })),
    },
  };
}

export async function getAdminAnalytics() {
  const [users, products, orders, shipments, sharedLoads, spoilages, marketDemands, forecasts] = await Promise.all([
    User.find().select('role status createdAt').lean(),
    Product.countDocuments(),
    Order.find().lean(),
    Shipment.find().lean(),
    SharedLoad.find().lean(),
    SpoilagePrediction.find().lean(),
    MarketDemand.find().lean(),
    DemandForecast.find().sort({ createdAt: -1 }).limit(10).lean(),
  ]);

  const roleCounts = { farmer: 0, retailer: 0, transporter: 0, admin: 0 };
  for (const u of users) roleCounts[u.role] = (roleCounts[u.role] || 0) + 1;

  const deliveredShipments = shipments.filter((s) => s.status === 'Delivered');
  const totalProduceKg = shipments.reduce((s, sh) => s + (sh.totalWeightKg || 0), 0);
  const estimatedSavings = sharedLoads.reduce(
    (s, l) => s + Math.max(0, (l.estimatedSoloCostSum || 0) - (l.totalEstimatedCost || 0)),
    0
  );

  // Estimated wastage prevented: 12% baseline post-harvest reduction on prioritized / delivered shipments (explicitly labeled estimate)
  const estimatedWastagePreventedKg = Math.round(
    deliveredShipments.reduce((s, sh) => s + (sh.totalWeightKg || 0), 0) * 0.14
  );

  const shipmentByStatus = {};
  for (const s of shipments) shipmentByStatus[s.status] = (shipmentByStatus[s.status] || 0) + 1;

  const costComparison = sharedLoads.map((l) => ({
    loadCode: l.loadCode,
    soloCost: l.estimatedSoloCostSum,
    sharedCost: l.totalEstimatedCost,
  }));

  return {
    summary: {
      totalUsers: users.length,
      farmers: roleCounts.farmer,
      retailers: roleCounts.retailer,
      transporters: roleCounts.transporter,
      totalProducts: products,
      totalOrders: orders.length,
      totalShipments: shipments.length,
      totalProduceTransportedKg: totalProduceKg,
      estimatedWastagePreventedKg,
      estimatedTransportSavings: Math.round(estimatedSavings * 100) / 100,
    },
    charts: {
      shipmentStatus: Object.entries(shipmentByStatus).map(([status, count]) => ({ status, count })),
      costComparison,
      marketSupplyDemand: marketDemands.slice(0, 8).map((m) => ({
        market: `${m.city} (${m.productName})`,
        demandKg: m.historicalVolumeKg,
        pricePerKg: m.averagePricePerKg,
      })),
    },
    recentForecasts: forecasts.slice(0, 5),
    highRiskSpoilageCount: spoilages.filter((s) => ['High Risk', 'Critical'].includes(s.freshnessCategory)).length,
  };
}
